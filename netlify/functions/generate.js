
// Backend: securely proxies notes requests to Google Gemini.
// Set GEMINI_API_KEY in Netlify environment variables.

export default async (req) => {
  if (req.method !== 'POST') {
    return new Response('POST only', { status: 405 });
  }

  try {
    const { prompt } = await req.json();

    const key = process.env.GEMINI_API_KEY;

    if (!key) {
      return Response.json(
        { error: 'GEMINI_API_KEY is not set on Netlify' },
        { status: 500 }
      );
    }

    const model = process.env.GEMINI_MODEL || 'gemini-3.8-flash';

    const r = await fetch(
      'https://generativelanguage.googleapis.com/v1beta/interactions',
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-goog-api-key': key
        },
        body: JSON.stringify({
          model: model,
          input: String(prompt).slice(0, 30000)
        })
      }
    );

    const j = await r.json();

    if (!r.ok) {
      return Response.json(
        { error: j.error?.message || 'Gemini API error' },
        { status: r.status }
      );
    }

    const text =
      j.output_text ||
      (j.steps || [])
        .filter(step => step.type === 'model_output')
        .flatMap(step => step.content || [])
        .filter(item => item.type === 'text')
        .map(item => item.text)
        .join('');

    if (!text) {
      return Response.json(
        { error: 'Gemini returned no text response' },
        { status: 502 }
      );
    }

    return Response.json({ text });

  } catch (error) {
    return Response.json(
      { error: error.message || 'Internal server error' },
      { status: 500 }
    );
  }
};

export const config = { path: '/api/generate' };
