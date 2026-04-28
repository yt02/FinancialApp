import type { VercelRequest, VercelResponse } from '@vercel/node';

/**
 * Backend Proxy for Gemini API.
 * 
 * This function runs on Vercel's infrastructure. It hides your GEMINI_API_KEY
 * from the client-side bundle. 
 * 
 * To use: 
 * 1. Deploy this to Vercel.
 * 2. Add GEMINI_API_KEY to your Vercel Environment Variables (not the .env file).
 * 3. Update EXPO_PUBLIC_GEMINI_PROXY_URL in your app to point here.
 */
export default async function handler(req: VercelRequest, res: VercelResponse) {
  // 1. Guard: Only allow POST requests
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method Not Allowed. Use POST.' });
  }

  // 2. Resolve the model and API Key
  // Note: model is passed as a query parameter from the client
  const { model } = req.query;
  const apiKey = process.env.GEMINI_API_KEY;

  if (!model) {
    return res.status(400).json({ error: 'Missing "model" query parameter.' });
  }

  if (!apiKey) {
    console.error('[Proxy Error] GEMINI_API_KEY is not set in server environment variables.');
    return res.status(500).json({ error: 'Server configuration error.' });
  }

  // 3. Construct the Google API URL
  const targetUrl = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`;

  try {
    // 4. Forward the request to Google
    const response = await fetch(targetUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-goog-api-key': apiKey,
      },
      body: JSON.stringify(req.body),
    });

    // 5. Stream the response back to the client
    const data = await response.json();
    return res.status(response.status).json(data);
  } catch (error) {
    console.error('[Proxy Error] Network failure:', error);
    return res.status(500).json({ error: 'Failed to reach Gemini API.' });
  }
}
