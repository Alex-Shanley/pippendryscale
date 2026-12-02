# Pippin Drysdale scroll site

Run: `python3 -m http.server` then open http://localhost:8000

## Status
- Hero frames are the Higgsfield Seedance 2.5 video (10 s, 1080p, 151 frames per set at 15 fps), generated from the prompt and reference photos in `higgsfield/`. `make_placeholder_frames.py` rebuilds the older interim photo-zoom frames if needed.
- Tested in headless Chromium at 1440×900 and 390×844, with and without GSAP. If GSAP fails to load, the page falls back to a static hero with plain series colours. The loader also gives up after 8 s.
- Nav switches to dark text over sections marked `data-nav="dark"`. Add that attribute to any series whose sampled colour turns out light.
- Photos come from alexshanley.com/pippin-drysdale (embedded in that page). Series colours and swatches were sampled from them.
- Work titles are still `[Work title]` on the source page too: fill in when known.

## Swap video/frames
```
ffmpeg -i desktop.mp4 -vf "fps=15,scale=1920:-2" -c:v libwebp -quality 75 frames/desktop/f_%04d.webp
ffmpeg -i mobile.mp4  -vf "fps=15,scale=1080:-2" -c:v libwebp -quality 75 frames/mobile/f_%04d.webp
```
Set `COUNT` at the top of `main.js` to the frame count (120–150 ideal; a 10 s clip at 15 fps gives 150). Keep each set under ~15 MB.

## WordPress (free Elementor)
1. Upload `frames/` and `images/` to Media (or `/wp-content/uploads/pippin/`).
2. Add one HTML widget; paste body of `index.html`, wrapping CSS in `<style>` and JS in `<script>`.
3. Replace relative paths (`frames/…`, `images/…`) with the uploads URL; set `BASE` at the top of `main.js`.
4. Hide the theme header/footer on that page; nav is already built in.
