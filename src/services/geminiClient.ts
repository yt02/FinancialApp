/**
 * Shared Gemini API client.
 *
 * SECURITY NOTE — API KEY EXPOSURE
 * ─────────────────────────────────────────────────────────────────────────────
 * EXPO_PUBLIC_* variables are embedded in the JavaScript bundle at build time.
 * Anyone who unpacks the APK or inspects the JS bundle can read the key.
 *
 * Interim mitigations (already applied):
 *   1. Runtime guard below — throws a clear error if the key is missing.
 *   2. Restrict the key in Google Cloud Console:
 *      APIs & Services → Credentials → Edit API key → API restrictions
 *      → Restrict to "Generative Language API" only.
 *
 * Long-term fix — Backend proxy:
 *   Replace BASE_URL with a URL to your own serverless function (e.g. an Azure
 *   Function or a Cloud Function). The function holds the real key server-side
 *   and forwards requests to Gemini. To do that, change only BASE_URL here and
 *   update the auth header logic — no other files need to change.
 *   Example proxy URL: https://your-function.azurewebsites.net/api/gemini
 * ─────────────────────────────────────────────────────────────────────────────
 */

const PROXY_URL = process.env.EXPO_PUBLIC_GEMINI_PROXY_URL;
const BASE_URL = PROXY_URL || "https://generativelanguage.googleapis.com/v1beta/models";

export type GeminiResponse = {
  candidates?: Array<{
    content?: {
      parts?: Array<{
        text?: string;
      }>;
    };
  }>;
};

export class GeminiRequestError extends Error {
  status?: number;
  constructor(message: string, status?: number) {
    super(message);
    this.name = "GeminiRequestError";
    this.status = status;
  }
}

/**
 * Returns the Gemini API key from env. Throws an error only if no proxy is used.
 */
export function requireGeminiApiKey(): string | null {
  if (PROXY_URL) return null; // Proxy handles the key

  const key = process.env.EXPO_PUBLIC_GEMINI_API_KEY ?? "";
  if (!key) {
    throw new GeminiRequestError(
      "Missing Gemini API key. Add EXPO_PUBLIC_GEMINI_API_KEY to your .env file and restart Metro."
    );
  }
  return key;
}

export function getGeminiModel(): string {
  return process.env.EXPO_PUBLIC_GEMINI_MODEL ?? "gemini-3.1-flash-lite";
}

/**
 * Calls the Gemini generateContent endpoint.
 * If a proxy is configured, it calls the proxy (appending model as a query param).
 * If not, it calls Google directly using the local API key.
 */
export async function callGeminiApi(
  model: string,
  body: unknown,
  context = "Gemini request"
): Promise<GeminiResponse> {
  const apiKey = requireGeminiApiKey();
  
  // If using a proxy, we pass the model as a query param (Vercel style)
  // If direct, we use the standard Google URL structure
  const url = PROXY_URL 
    ? `${BASE_URL}?model=${model}`
    : `${BASE_URL}/${model}:generateContent`;

  let response: Response | null = null;
  let attempts = 0;
  const maxAttempts = 3;
  const timeoutMs = 60000;

  let serializedBody: string;
  try {
    serializedBody = JSON.stringify(body);
  } catch (error) {
    throw new GeminiRequestError(
      `${context} failed: Could not serialize request body (${(error as Error).message}).`
    );
  }

  const headers: Record<string, string> = {
    "Content-Type": "application/json",
  };

  if (apiKey) {
    headers["X-goog-api-key"] = apiKey;
  }

  while (attempts < maxAttempts) {
    attempts++;
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), timeoutMs);
    try {
      response = await fetch(url, {
        method: "POST",
        headers,
        body: serializedBody,
        signal: controller.signal
      });
    } catch (error) {
      clearTimeout(timeoutId);
      const isAbort = (error as { name?: string })?.name === "AbortError";
      console.error(`[geminiClient] ${context} attempt ${attempts} failed:`, error);
      if (attempts >= maxAttempts) {
        throw new GeminiRequestError(
          isAbort
            ? `${context} timed out after ${Math.round(timeoutMs / 1000)}s. Please check your connection and try again.`
            : `${context} failed: ${(error as Error).message ?? "Network error"}`
        );
      }
      await new Promise((resolve) => setTimeout(resolve, 1500));
      continue;
    }
    clearTimeout(timeoutId);

    if (response.ok) {
      break;
    }

    if (response.status === 503 && attempts < maxAttempts) {
      // Wait for 1.5 seconds before retrying if server is overloaded
      await new Promise((resolve) => setTimeout(resolve, 1500));
      continue;
    }

    break; // Break on other errors or max attempts reached
  }

  if (!response) {
    throw new GeminiRequestError(`${context} failed: Network error or no response`);
  }

  if (!response.ok) {
    let errorText = await response.text().catch(() => "");
    let errorMessage = "Please try again.";
    
    try {
      if (errorText) {
        const parsed = JSON.parse(errorText);
        if (parsed.error && parsed.error.message) {
          errorMessage = parsed.error.message;
        }
      }
    } catch {
      if (errorText) errorMessage = errorText;
    }

    if (response.status === 503) {
      errorMessage = "The AI service is currently experiencing high demand. Please try again in a few moments.";
    }

    throw new GeminiRequestError(
      `${context} failed (${response.status}): ${errorMessage}`,
      response.status
    );
  }

  return (await response.json()) as GeminiResponse;
}

/**
 * Extracts the combined text from all parts in the first candidate.
 * Returns undefined if the response has no usable content.
 */
export function extractGeminiText(response: GeminiResponse): string | undefined {
  const text = response.candidates?.[0]?.content?.parts
    ?.map((part) => part.text ?? "")
    .join("\n")
    .trim();
  return text || undefined;
}

/** Strips markdown code fences that Gemini sometimes wraps around JSON. */
export function stripCodeFences(value: string): string {
  return value.replace(/```json/gi, "").replace(/```/g, "").trim();
}

/** Extracts the first JSON object `{...}` from a string. */
export function extractJsonObject(value: string, errorMessage: string): string {
  const start = value.indexOf("{");
  const end = value.lastIndexOf("}");

  if (start === -1 || end === -1 || end < start) {
    throw new GeminiRequestError(errorMessage);
  }

  return value.slice(start, end + 1);
}
