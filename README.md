# Anime Reel Studio

Create cinematic anime reels from a story idea with AI-generated storyboards, distinct scene artwork, narration, soundtrack, preview and WebM export.

## Vercel environment variables
- `NVIDIA_API_KEY` — story generation and Magpie speech.
- `NVIDIA_FLUX_KEY` — FLUX image generation (may use `NVIDIA_API_KEY` as fallback).

Add keys in Vercel Project Settings → Environment Variables. Keep secrets server-side; never commit keys or paste them into chat. Redeploy after changing environment variables.

## Features
- NVIDIA Nemotron story generation with ten distinct scenes.
- NVIDIA FLUX.3 Image Klein artwork per scene.
- NVIDIA Magpie text-to-speech.
- Original generated instrumental soundtrack.
- Responsive creator interface, scene editor, timeline and WebM export.

## Deploy
Import this repository into Vercel. The project uses static `index.html` plus serverless functions in `api/`.
