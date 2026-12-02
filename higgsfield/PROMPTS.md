# Higgsfield hero video — Pippin Drysdale

The scroll site scrubs through this video frame by frame, like the reference reel:
one vessel, one continuous shot, from clay on the wheel to the finished piece.
Captions on the site are timed to these beats (see `data-in` / `data-out` in index.html):

| Scroll | Beat in video | Site caption |
|---|---|---|
| 0–30% | Hands throwing white porcelain on the wheel | Thrown in porcelain. |
| 42–66% | Incising lines, then glowing in the kiln | Fired in Fremantle. |
| 74–100% | Finished red incised vessel with two stones | One of one. Drawn from the land. |

## Settings (make two videos: desktop and mobile)

- Model: **Seedance 2.5**
- Mode: **omni_reference**
- Duration: **10 s**
- Resolution: **1080p**
- Audio: **off** (`generate_audio` false; the site is silent)
- Aspect ratio: **16:9** for desktop, **9:16** for mobile
- Image references: upload all four `ref-*.jpg` files from this folder
  - `ref-1-single-vessel.jpg`: the finished piece the video must end on
  - `ref-2-incised-lines.jpg`: the incised line texture
  - `ref-3-studio-group.jpg`, `ref-4-tanami-red-group.jpg`: palette and lighting

## Prompt (same for both; for mobile, change "wide" to "tall vertical")

One continuous, unbroken shot, no cuts, camera locked off at the vessel's height with a very slow push-in, the vessel always centred in a wide frame.
Close on an artist's hands throwing a tall, fine porcelain bowl with a narrow pointed foot on a potter's wheel in a calm Fremantle studio, soft daylight, wet white porcelain slip on the hands.
The wheel slows and stops. The raw white porcelain vessel stands alone; a fine needle tool cuts hundreds of thin horizontal lines around its wall, like contour lines on a map.
The light shifts to deep orange: the vessel glows red-hot inside a kiln.
The glow cools and resolves into the finished piece from reference image 1: a porcelain vessel graded from charcoal at the foot through coral and orange to deep red at the rim, covered in fine incised lines, glossy red interior, beside two smooth red-and-grey porcelain stones, on a seamless soft grey studio backdrop, museum product lighting. Hold on this final composition for the last two seconds.
Photoreal, shallow depth of field, gentle motion, no text, no logos, no people's faces.

Negative / avoid: text, captions, watermark, cuts, scene changes, camera shake, extra vessels appearing, distorted rim.

## After generating

Send me the two MP4s (or tell me they're done and I'll look them up with the
Higgsfield connector). I'll export them to `frames/desktop` and `frames/mobile`,
set `COUNT` in main.js, and re-time the captions to where each beat actually lands.

## Generated

Made through the Higgsfield API (`bytedance/seedance-2.5/reference-to-video`) with `image_urls` = the four ref photos, `aspect_ratio` 16:9 and 9:16, `resolution` 1080p, `duration` 10, `generate_audio` false.
