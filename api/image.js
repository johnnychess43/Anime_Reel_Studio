// Generates a scene-specific anime keyframe with NVIDIA FLUX. The API key stays server-side.
module.exports = async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });
  const declaredLength = Number(req.headers['content-length'] || 0);
  if (declaredLength > 16 * 1024 || Buffer.byteLength(JSON.stringify(req.body ?? {}), 'utf8') > 16 * 1024) {
    return res.status(413).json({ error: 'Request is too large. Keep scene details under 16 KB.' });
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
  const key = process.env.NVIDIA_FLUX_KEY || process.env.NVIDIA_API_KEY;
  if (!key) return res.status(503).json({ error: 'NVIDIA_FLUX_KEY (or NVIDIA_API_KEY fallback) is missing in Vercel Environment Variables. Add it and redeploy.' });

  const caption = typeof req.body?.caption === 'string' ? req.body.caption.trim().slice(0, 500) : '';
  const visual = typeof req.body?.visualDescription === 'string' ? req.body.visualDescription.trim().slice(0, 700) : '';
  const idea = typeof req.body?.idea === 'string' ? req.body.idea.trim().slice(0, 500) : '';
  const shot = String(req.body?.shotType || 'wide').slice(0, 30);
  const sceneNumber = Math.max(1, Math.min(20, Number(req.body?.sceneNumber) || 1));
  const totalScenes = Math.max(1, Math.min(20, Number(req.body?.totalScenes) || 10));
  const format = String(req.body?.format || '9:16');
  const visualStyle = req.body?.visualStyle === 'cinematic' ? 'cinematic' : 'anime';

  if (!caption) return res.status(400).json({ error: 'This scene has no caption yet.' });

  // Use dimensions from NVIDIA's published supported-resolution list.
  const dimensions = format === '16:9' ? [1248, 832]
    : format === '1:1' ? [1024, 1024]
    : format === '4:5' ? [880, 1184]
    : [832, 1248];

  const styleDirection = visualStyle === 'cinematic' ? 'Photorealistic premium 3D CGI medieval fantasy film still, realistic human faces and skin texture, detailed hair, ornate royal costumes and armor, believable anatomy, dramatic natural lighting, shallow depth of field, cinematic close-up cinematography, realistic materials, subtle film grain, epic palace and castle production design. NOT anime, NOT cartoon, NOT 2D illustration.' : 'High-end 2D hand-drawn Japanese anime feature-film illustration, expressive character design, crisp line art, detailed painted environments, rich cinematic color grading.';
  const prompt = 'Create ONE polished original cinematic story keyframe for scene ' + sceneNumber + ' of ' + totalScenes + '. ' + styleDirection + ' STORY CONTEXT: ' + idea + '. SCENE CAPTION: ' + caption + '. EXACT VISUAL DIRECTION: ' + (visual || caption) + '. SHOT TYPE: ' + shot + '. IMPORTANT: depict the exact scene direction, not a generic character portrait. Preserve recurring characters consistently across scenes: same face, apparent age, hairstyle, hair color, costume, accessories and body proportions. Vary framing naturally with environmental establishing shots, wide shots, architecture, crowds, supporting characters, antagonists, dramatic close-ups and action shots when appropriate. Do not force the hero into every image. If the scene describes a location or object without a character, make that the main subject. Each scene must have a distinct composition. No subtitles, no text, no logos, no watermark.';

  // If the first prompt is filtered, retry once with a simpler, non-graphic
  // description that keeps the scene's setting and composition.
  const safeText = (value) => String(value || '')
    .replace(/\\b(kill(?:ed|ing)?|murder(?:ed|ing)?|gore|blood(?:y)?|dismember(?:ed|ment)?|torture(?:d)?|suicid(?:e|al))\\b/gi, 'dramatic')
    .replace(/\\b(nude|nudity|explicit|sexual)\\b/gi, 'fully clothed')
    .slice(0, 500);

  const makePrompt = (fallback = false) => fallback
    ? 'Create one original, non-graphic cinematic story frame. ' + styleDirection + ' Scene ' + sceneNumber + ' of ' + totalScenes + '. Show ' + safeText(caption) + '. Setting and visual details: ' + safeText(visual || caption) + '. Overall context: ' + safeText(idea) + '. Use a cinematic ' + shot + ' composition, consistent recurring character appearance, detailed environment and atmospheric lighting. Depict tension or action in a stylized, non-graphic way. No injury detail, no nudity, no sexual content, no text, no logos, no watermark.'
    : prompt;

  const requestImage = async (imagePrompt, endpoint = 'https://ai.api.nvidia.com/v1/genai/black-forest-labs/flux-3-image-klein') => {
    const upstream = await fetch(endpoint, {
      method: 'POST',
      headers: {
        Authorization: 'Bearer ' + key,
        'Content-Type': 'application/json',
        Accept: 'application/json'
      },
      signal: AbortSignal.timeout(70000),
      body: JSON.stringify(endpoint.includes('flux.2-klein-4b')
        ? {
            // FLUX.2 Klein has a shorter prompt limit and a maximum of 4 steps.
            prompt: String(imagePrompt).slice(0, 800),
            width: dimensions[0],
            height: dimensions[1],
            steps: 4,
            samples: 1
          }
        : {
            prompt: imagePrompt,
            width: dimensions[0],
            height: dimensions[1],
            steps: 16,
            samples: 1
          })
    });
    const raw = await upstream.text();
    let data;
    try { data = JSON.parse(raw); } catch { data = null; }
    return { upstream, raw, data };
  };

  try {
    let result = await requestImage(makePrompt(false));
    let artifact = result.data?.artifacts?.[0];

    if (result.upstream.ok && !artifact?.base64 && artifact?.finishReason === 'CONTENT_FILTERED') {
      console.warn('NVIDIA FLUX 3 filtered the original scene prompt; retrying with a simpler non-graphic prompt.');
      result = await requestImage(makePrompt(true));
      artifact = result.data?.artifacts?.[0];
    }

    // If user-provided story text is still filtered, make a final neutral
    // keyframe attempt that contains no story text or character descriptions.
    // This preserves a usable visual instead of repeatedly resubmitting
    // potentially sensitive wording to the provider.
    const neutralScenes = [
      'a beautiful fantasy city at sunset, wide establishing shot',
      'a quiet sakura garden beneath a starry sky, atmospheric landscape',
      'a mysterious old library filled with warm glowing lanterns',
      'a sweeping mountain valley with a distant castle and drifting clouds',
      'a vibrant futuristic city street at twilight, cinematic wide shot',
      'an ancient forest with a softly glowing river, magical atmosphere',
      'a peaceful seaside village at sunrise, detailed environment',
      'a grand palace courtyard beneath falling cherry blossoms',
      'a moonlit bridge above a calm river, elegant cinematic composition',
      'a floating island above a sea of clouds, epic fantasy landscape'
    ];
    const neutralPrompt = 'Create one beautiful, family-friendly original cinematic story frame. ' +
      (visualStyle === 'cinematic' ? 'Photorealistic premium 3D CGI fantasy film still, realistic human characters and materials, ornate architecture, dramatic natural lighting, shallow depth of field. ' : 'High-quality hand-drawn 2D anime illustration, detailed environment, polished line art, atmospheric lighting, rich cinematic colors. ') +
      neutralScenes[(sceneNumber - 1) % neutralScenes.length] +
      '. Wide cinematic composition. No violence, no injury, no nudity, no sexual content, no text, no logos, no watermark.';

    if (result.upstream.ok && !artifact?.base64 && artifact?.finishReason === 'CONTENT_FILTERED') {
      console.warn('NVIDIA FLUX filtered story-specific prompts; retrying with neutral scene artwork.');
      result = await requestImage(neutralPrompt);
      artifact = result.data?.artifacts?.[0];
    }

    // Final provider fallback: try the separate FLUX.2 Klein endpoint using
    // the same neutral prompt, within its 800-character / 4-step limits.
    if (result.upstream.ok && !artifact?.base64 && artifact?.finishReason === 'CONTENT_FILTERED') {
      console.warn('NVIDIA FLUX 3 filtered the neutral prompt; trying FLUX.2 Klein.');
      result = await requestImage(
        neutralPrompt,
        'https://ai.api.nvidia.com/v1/genai/black-forest-labs/flux.2-klein-4b'
      );
      artifact = result.data?.artifacts?.[0];
    }

    const { upstream, raw, data } = result;

    if (!upstream.ok) {
      const detail = Array.isArray(data?.detail)
        ? data.detail.map(item => item?.msg).filter(Boolean).join('; ')
        : data?.detail || data?.message || data?.error;
      console.error('NVIDIA FLUX request rejected:', upstream.status, detail || raw.slice(0, 500));
      return res.status(upstream.status === 429 ? 429 : 502).json({
        error: ('NVIDIA API HTTP ' + upstream.status + ': ' + (detail || 'Check NVIDIA model access, API key, and quota.')).toString().slice(0, 300)
      });
    }

    const base64 = artifact?.base64;
    if (!base64) {
      const finishReason = artifact?.finishReason || data?.finishReason || 'not provided';
      const responseFields = data && typeof data === 'object' ? Object.keys(data).join(', ') : 'non-JSON response';
      console.error('NVIDIA FLUX returned no image after one safe retry:', JSON.stringify({
        finishReason,
        responseFields,
        artifactFields: artifact && typeof artifact === 'object' ? Object.keys(artifact) : []
      }));
      return res.status(502).json({
        error: ('NVIDIA could not generate this scene, even with a neutral fallback. Finish reason: ' + finishReason + '. Try editing the scene description to remove potentially sensitive details.').slice(0, 300)
      });
    }

    if (artifact?.finishReason && artifact.finishReason !== 'SUCCESS') {
      return res.status(502).json({
        error: ('NVIDIA image generation did not complete: ' + artifact.finishReason).slice(0, 300)
      });
    }

    return res.status(200).json({
      image: 'data:image/jpeg;base64,' + base64,
      provider: 'NVIDIA FLUX.3 Image Klein',
      sceneNumber
    });
  } catch (error) {
    console.error('NVIDIA image generation error:', error);
    return res.status(502).json({ error: 'Could not reach NVIDIA image generation. Please try again.' });
  }
};
