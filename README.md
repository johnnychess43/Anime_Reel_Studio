# Anime Reel Studio

Create cinematic story reels from a story idea with AI-generated storyboards, distinct scene artwork, narration, soundtrack, preview and WebM export.

## Vercel environment variables
- `NVIDIA_API_KEY` — story generation and Magpie speech.
- `NVIDIA_FLUX_KEY` — FLUX image generation (may use `NVIDIA_API_KEY` as fallback).

Add keys in Vercel Project Settings → Environment Variables. Keep secrets server-side; never commit keys or paste them into chat. Redeploy after changing environment variables.

## Features
- NVIDIA Nemotron story generation with ten distinct scenes.
- NVIDIA FLUX.3 Image Klein artwork per scene, in either classic 2D anime or realistic 3D cinematic fantasy style.
- NVIDIA Magpie text-to-speech.
- Original generated instrumental soundtrack.
- Responsive creator interface, scene editor, timeline and WebM export.\n- Cinematic fantasy mode inspired by realistic fantasy reels: lifelike character portraits, ornate settings, dramatic framing and magical visual effects.

## Deploy
Import this repository into Vercel. The project uses static `index.html` plus serverless functions in `api/`.
