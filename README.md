# Pippin Drysdale scroll site

Run: `python3 -m http.server` then open http://localhost:8000

## Status
- Hero frames are the Higgsfield Seedance 2.5 video (10 s, 1080p, 151 frames per set at 15 fps), generated from the prompt and reference photos in `higgsfield/`. `make_placeholder_frames.py` rebuilds the older interim photo-zoom frames if needed.
- Tested in headless Chromium at 1440×900 and 390×844, with and without GSAP. If GSAP fails to load, the page falls back to a static hero with plain series colours. The loader also gives up after 8 s.
- Nav: transparent over the hero, then a blurred bar tinted to the section under it. Each section says what it is with `data-nav="light"|"dark"` and an optional `data-tint` colour; white text is only used on a tint that reaches 4.5:1, otherwise the bar switches to ink text. Below 768px the links move into a full-screen menu (Esc closes it).
- Images are `<img loading="lazy">` with their real width/height, on a warm placeholder, and fade in once loaded.
- Photos come from alexshanley.com/pippin-drysdale (embedded in that page). Series colours and swatches were sampled from them.
- Work titles are still `[Work title]` on the source page too: fill in when known.

## 3D series vessel (`series3d.js`)
- One fixed WebGL canvas draws a porcelain vessel into each series' `.piece` slot. It morphs between five lathe profiles as you scroll (positions and normals precomputed per series and blended), with procedural 2048×1024 canvas textures and bump maps blended in the shader, and the `#series` background lerping through the series colours in step.
- three.js r170 comes from jsDelivr via the import map in `index.html`, fetched only when `#series` is about a screen away.
- Fallbacks: `prefers-reduced-motion`, no WebGL, no import-map support, or a failed CDN load all keep the original photo pieces and the GSAP colour wash.
- Add `?perf` to the URL to log average frame time to the console every 120 frames.
- The same canvas and vessel also drive the **Studio practice** scene (`.practice`, pinned for three screens): a lump of clay is thrown up into the Tanami form, hairlines are cut from the foot up, then the glaze floods up the wall. The steps text follows the same progress. Without the 3D module it falls back to the three static steps.

## Retrospective scene
- With motion allowed (`html.retro-pin`), `#retrospective` pins for ~2 screens: the portrait grows from its frame to full screen, the copy turns white as the image covers it, and the counters climb with scroll (never back down). Reduced motion keeps the static two-column layout.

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
