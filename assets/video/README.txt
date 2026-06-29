HERO VIDEO — drop-in instructions
==================================

The hero <video> elements expect these files (the page already references them):

  USER hero:
  assets/video/hero.mp4          ← required
  assets/video/hero.webm         ← optional (smaller/better; falls back to mp4)
  assets/img/hero-poster.jpg     ← optional (first frame)

  DEVELOPER hero (shown when the "Developers" toggle is active):
  assets/video/dev-hero.mp4      ← optional
  assets/video/dev-hero.webm     ← optional
  assets/img/dev-hero-poster.jpg ← optional

Without these files the page falls back to the animated grainy-gradient background.

STEP 1 — add the clip
  Download the chosen Higgsfield render and save it as:
      assets/video/hero.mp4

That's the only required step. A brand-gradient fallback background shows until
the video loads, so the hero looks intentional even without these files.

STEP 2 (optional) — make it lighter + add WebM + poster
Run locally if you have ffmpeg installed:

  # compress mp4 (1080p, silent, web-optimised)
  ffmpeg -i hero_src.mp4 -an -vf "scale=-2:1080" -c:v libx264 -crf 23 \
    -preset slow -movflags +faststart hero.mp4

  # webm (VP9) — ~30-50% smaller at same quality
  ffmpeg -i hero_src.mp4 -an -vf "scale=-2:1080" -c:v libvpx-vp9 -b:v 0 -crf 33 hero.webm

  # poster frame (first frame)
  ffmpeg -i hero_src.mp4 -vframes 1 -q:v 3 ../img/hero-poster.jpg

  # OPTIONAL: seamless loop via ping-pong (forward then reverse)
  ffmpeg -i hero.mp4 -filter_complex \
    "[0]reverse[r];[0][r]concat=n=2:v=1:a=0,setpts=0.5*PTS" -an hero_loop.mp4

Target weight: a few MB. Keep it muted (background video).
