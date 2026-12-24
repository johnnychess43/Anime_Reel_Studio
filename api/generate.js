// Anime Reel Studio: NVIDIA NIM handles story expansion and storyboard generation.
module.exports = async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });
  const declaredLength = Number(req.headers['content-length'] || 0);
  if (declaredLength > 16 * 1024 || Buffer.byteLength(JSON.stringify(req.body ?? {}), 'utf8') > 16 * 1024) {
    return res.status(413).json({ error: 'Request is too large. Keep the story request under 16 KB.' });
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
  const idea = typeof req.body?.idea === 'string' ? req.body.idea.trim() : ''; // No app-imposed character limit; provider context/request limits still apply.
  if (idea.length < 8 || idea.length > 4000) return res.status(400).json({ error: 'Enter a story idea between 8 and 4,000 characters.' });
  const platform = String(req.body?.platform || 'tiktok').slice(0, 30);
  const format = String(req.body?.format || '9:16').slice(0, 10);
  const visualStyle = req.body?.visualStyle === 'cinematic' ? 'cinematic' : 'anime';
  const styleBrief = visualStyle === 'cinematic' ? 'Photorealistic 3D CGI medieval-fantasy film with believable human faces, realistic skin and hair, ornate royal costumes, royal courts, castles, cinematic close-ups, wide establishing shots, dramatic natural lighting, expressive performances and magical visual effects. Do not use anime, cartoon or illustration language. Keep recurring characters visually identical and repeat their appearance details in every relevant scene.' : 'Premium 2D Japanese anime feature film with expressive hand-drawn characters, detailed painted environments and cinematic composition. Keep recurring character designs consistent.';
  const system = 'You are the lead screenwriter and storyboard director for Anime Reel Studio. VISUAL STYLE: ' + styleBrief + ' Expand the user idea into a coherent cinematic story and return exactly 10 chronological storyboard scenes. Keep recurring named characters visually consistent, but do NOT put the protagonist in every frame: some scenes must show environments, locations, objects, crowds, antagonists, supporting characters, wide establishing shots, action, and aftermath. Every scene must have a different visual composition and a concrete change in location, action, camera distance, or subject. Avoid repeating the same portrait or pose. Return only valid JSON, no markdown, in this exact shape: {"scenes":[{"caption":"short on-screen caption, max 110 characters","visual_description":"specific image prompt describing visible subjects, action, setting, time/weather, composition, and camera distance; max 500 characters","shot_type":"establishing|wide|medium|closeup|action|overhead","speech":"one or two natural spoken sentences, 8–22 words, narrator or character dialogue, no stage directions","background":"sakura|neon|night|storm","effect":"petals|sparkles|speed|rain|none","expression":"happy|smug|sad|shock","camera":"zoom|pan|shake|still","duration":6}]}. Use durations from 5 to 8 seconds. At least 3 scenes should be environment-led or object-led rather than a close-up of the protagonist. Make each scene suitable for a distinct anime film keyframe.';
  try {
    // Use NVIDIA's current first-party chat model directly. Its official NIM endpoint
    // is compatible with the OpenAI-style chat completions API.
    const selectedModel = 'nvidia/nemotron-3.5-bolt-e4b';
    const upstream = await fetch('https://integrate.api.nvidia.com/v1/chat/completions', {
      method: 'POST',
      headers: { Authorization: 'Bearer ' + key, 'Content-Type': 'application/json' },
      signal: AbortSignal.timeout(45000),
      body: JSON.stringify({
        model: selectedModel,
        temperature: 0.8,
        chat_template_kwargs: { enable_thinking: false },
        max_tokens: 5000,
        response_format: { type: 'json_object' },
        messages: [
          { role: 'system', content: system },
          { role: 'user', content: 'Original anime idea: ' + idea + '\nTarget platform: ' + platform + ', aspect ratio: ' + format + '. Create the complete 10-scene cinematic storyboard in the selected ' + visualStyle + ' visual style.' }
        ]
      })
    });
    const data = await upstream.json();
    if (!upstream.ok) {
      const detail = data?.detail || data?.error?.message || data?.message || 'NVIDIA story generation failed. Check NVIDIA model access and API quota.';
      return res.status(upstream.status === 429 ? 429 : 502).json({ error: String(detail).slice(0, 300), provider: 'NVIDIA NIM' });
    }
    const content = data?.choices?.[0]?.message?.content;
    if (!content) return res.status(502).json({ error: 'NVIDIA returned an empty storyboard.', provider: 'NVIDIA NIM' });
    const parsed = JSON.parse(content);
    if (!Array.isArray(parsed.scenes) || !parsed.scenes.length) return res.status(502).json({ error: 'NVIDIA response did not contain a scenes list.' });
    const allowed = {
      background: ['sakura','neon','night','storm'],
      effect: ['petals','sparkles','speed','rain','none'],
      expression: ['happy','smug','sad','shock'],
      camera: ['zoom','pan','shake','still']
    };
    const scenes = parsed.scenes.slice(0, 10).map((s, i) => ({
      caption: String(s.caption || 'A cinematic anime moment').slice(0, 110),
      visualDescription: String(s.visual_description || s.visualDescription || s.caption || 'A distinct cinematic anime scene').slice(0, 500),
      shotType: ['establishing','wide','medium','closeup','action','overhead'].includes(s.shot_type) ? s.shot_type : ['establishing','wide','action','closeup','overhead'][i % 5],
      speech: String(s.speech || '').slice(0, 500),
      background: allowed.background.includes(s.background) ? s.background : ['sakura','night','storm','neon'][i % 4],
      effect: allowed.effect.includes(s.effect) ? s.effect : 'none',
      expression: allowed.expression.includes(s.expression) ? s.expression : 'shock',
      camera: allowed.camera.includes(s.camera) ? s.camera : 'zoom',
      duration: Math.min(8, Math.max(5, Number(s.duration) || 6))
    }));
    return res.status(200).json({ scenes, providers: { story: 'NVIDIA NIM (' + selectedModel + ')' } });
  } catch (error) {
    console.error('Anime Reel NVIDIA story generation error:', error);
    return res.status(502).json({ error: String(error.message || 'NVIDIA story generation failed').slice(0, 240), provider: 'NVIDIA NIM' });
  }
};
