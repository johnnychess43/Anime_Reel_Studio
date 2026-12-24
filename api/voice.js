// NVIDIA Nemotron Speech (Magpie) text-to-speech. The NVIDIA key stays server-side.
module.exports = async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });
  const declaredLength = Number(req.headers['content-length'] || 0);
  if (declaredLength > 8 * 1024 || Buffer.byteLength(JSON.stringify(req.body ?? {}), 'utf8') > 8 * 1024) {
    return res.status(413).json({ error: 'Request is too large. Keep voice text under 8 KB.' });
  }
  if (req.headers['content-type'] && !String(req.headers['content-type']).toLowerCase().includes('application/json')) {
    return res.status(415).json({ error: 'Content-Type must be application/json.' });
  }
  const origin = req.headers.origin;
  const host = req.headers['x-forwarded-host'] || req.headers.host;
  if (origin && host) {
    try {
      if (new URL(origin).host !== String(host).split(',')[0].trim()) {
        return res.status(403).json({ error: 'Cross-origin requests are not allowed.' });
      }
    } catch {
      return res.status(403).json({ error: 'Invalid request origin.' });
    }
  }
  const key = process.env.NVIDIA_API_KEY;
  if (!key) return res.status(503).json({ error: 'NVIDIA_API_KEY is missing in Vercel Environment Variables.' });
  const text = typeof req.body?.text === 'string' ? req.body.text.trim().slice(0, 1800) : '';
  if (!text) return res.status(400).json({ error: 'Enter the words you want spoken.' });
  try {
    const form = new FormData();
    form.append('text', text);
    form.append('language', 'en-US');
    form.append('voice', 'Magpie-Multilingual.EN-US.Aria');
    form.append('encoding', 'LINEAR_PCM');
    form.append('sample_rate_hz', '44100');
    const upstream = await fetch('https://877104f7-e885-42b9-8de8-f6e4c6303969.invocation.api.nvcf.nvidia.com/v1/audio/synthesize', {
      method: 'POST',
      headers: { Authorization: 'Bearer ' + key },
      signal: AbortSignal.timeout(45000),
      body: form
    });
    if (!upstream.ok) {
      const detail = await upstream.text();
      return res.status(upstream.status === 429 ? 429 : 502).json({ error: ('NVIDIA speech service: ' + detail).slice(0, 300) });
    }
    const audio = Buffer.from(await upstream.arrayBuffer());
    res.setHeader('Content-Type', 'audio/wav');
    res.setHeader('Content-Length', String(audio.length));
    res.setHeader('Cache-Control', 'no-store');
    return res.status(200).send(audio);
  } catch (error) {
    console.error('Anime Reel NVIDIA speech generation error:', error);
    return res.status(502).json({ error: 'Could not reach NVIDIA speech generation. Please try again.' });
  }
};
