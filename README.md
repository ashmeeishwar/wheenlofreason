# Reason Wheel Animation

A deterministic, dependency-free browser animation for producing clean 9:16 wheel footage. The wheel geometry and labels share one rotation state, while the red highlight and pointer remain fixed.

## Run locally

You can open `index.html` directly, or serve the folder with any static server:

```bash
python -m http.server 4173
```

Then open `http://localhost:4173`.

## Controls

- Choose a target sector and press **Spin** to land on it exactly.
- **Next** advances through `scriptedSequence` in `config.js`.
- **Reset** returns to the configured starting angle.
- **Fullscreen** expands the 9:16 stage for recording.
- **Hide UI for capture** removes controls, the cursor, scrollbars, and layout padding.
- Keyboard: `Space` spin/next, `R` reset, `F` fullscreen, `H` hide/show UI.

## Customize

All editable labels and motion settings are centralized in `config.js`:

- `labels`: sector wording and order
- `scriptedSequence`: order used by **Next**
- `durationMs`: spin duration
- `fullRotations`: number of complete turns
- `overshootDegrees`: final mechanical settle
- `wheel`: center, radius, and label placement
- `typography`: label sizing and tracking

The sector count is calculated from `labels.length`; do not manually duplicate it elsewhere.

## Capture

Use a 1080 × 1920 recording canvas. Enter fullscreen, press `H` to hide the interface, start the screen recorder, then press `Space` to trigger the next scripted landing.

## Asset status

The current version is fully functional without external assets and draws the antique card, wheel, pointer, labels, grain, and ornaments in SVG. Client-provided clean background or no-text wheel artwork can be added later without changing the deterministic animation mechanism.
