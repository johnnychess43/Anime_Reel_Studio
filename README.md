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
- Responsive creator interface, scene editor, timeline and WebM export.
- Cinematic fantasy mode inspired by realistic fantasy reels: lifelike character portraits, ornate settings, dramatic framing and magical visual effects.

## Deploy
Import this repository into Vercel. The project uses static `index.html` plus serverless functions in `api/`.


## Moving character video clips (free-first)

- Open the **Wan 2.2 Image-to-Video** demo from the creator interface.
- Generate a short video from the current scene's artwork and a motion prompt.
- Download the resulting MP4, return to Anime Reel Studio, select that scene, and choose **Add moving clip**.
- Repeat for each scene. Imported clips are shown in the canvas preview and included in the final WebM export with generated speech and soundtrack.
- If a scene has a moving clip, its clip is used instead of its still artwork.

Demo: https://huggingface.co/spaces/AST-1320/Wan-2.2-14B-Image-to-Video-Lightning

**Free-tier note:** Hugging Face ZeroGPU has daily quotas and shared queues. The current free-account quota is limited (5 GPU minutes per day according to Hugging Face's documentation), so generate short clips and expect occasional waiting. The demo may change or become unavailable. See https://huggingface.co/docs/hub/en/spaces-api-endpoints.

Imported video files are held in the browser session and are not embedded in the JSON project file. Re-add the clips after reloading a saved project.
