import type { VercelRequest, VercelResponse } from '@vercel/node';

/**
 * Backend Proxy for Gemini API.
 * 
 * This version disables the default Vercel body parser to handle large 
 * payloads (like base64 images) more reliably and avoid "Invalid JSON" 
 * errors triggered by the built-in middleware.
 */

export const config = {
  api: {
    bodyParser: false, // Handle the body manually to avoid size limits/parsing issues
  },
};

/**
 * Helper to read the raw body from the request stream.
 */
async function getRawBody(req: VercelRequest): Promise<string> {
  const chunks: any[] = [];
  for await (const chunk of req) {
    chunks.push(chunk);
  }
  return Buffer.concat(chunks).toString('utf8');
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  // 1. Guard: Only allow POST requests
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method Not Allowed. Use POST.' });
  }

  // 2. Resolve the model and API Key
  const { model } = req.query;
  const apiKey = process.env.GEMINI_API_KEY;

  if (!model) {
    return res.status(400).json({ error: 'Missing "model" query parameter.' });
  }

  if (!apiKey) {
    console.error('[Proxy Error] GEMINI_API_KEY is not set in server environment variables.');
    return res.status(500).json({ error: 'Server configuration error.' });
  }

  // 3. Read the raw body
  let rawBody: string;
  try {
    rawBody = await getRawBody(req);
    if (!rawBody) {
      throw new Error('Empty request body');
    }
    // Optional: Validate JSON if needed, but we'll just forward it to Google
    // JSON.parse(rawBody); 
  } catch (error) {
    console.error('[Proxy Error] Failed to read request body:', error);
    return res.status(400).json({ error: 'Invalid or missing request body.' });
  }

  // 4. Construct the Google API URL
  const targetUrl = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`;

  try {
    // 5. Forward the request to Google
    const response = await fetch(targetUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-goog-api-key': apiKey,
      },
      body: rawBody,
    });

    // 6. Return the response back to the client
    const data = await response.json();
    return res.status(response.status).json(data);
  } catch (error) {
    console.error('[Proxy Error] Network failure or upstream error:', error);
    return res.status(500).json({ error: 'Failed to reach Gemini API or invalid response from Google.' });
  }
}

