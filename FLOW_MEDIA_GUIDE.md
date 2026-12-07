# Google Flow Media Integration Guide (`johnson-personal-site`)

This site ships with a **Zero-404 Google Flow Cinema Architecture** calibrated for **Photonic Daylight & Architectural Optical Quartz** (`#F4F7FC` / `#EBF0F8` / `#FFFFFF`): every key visual stage renders a crisp studio still or seamless looping cinema frame out of the box, applying a **Daylight Photonic Prism Veil** on full-bleed ambient backdrops while preserving natural full-fidelity color inside `#FFFFFF` optical crystal cinema frames and the **Cinema Expand Lightbox**.

---

## 1. Two Ways to Load Your Google Flow Videos & Images

### Mode A: Instant Browser Audition (No File Copy Needed)
1. Start the site (`npm run dev` or open the deployed build) and append **`?flow-preview=1`** to the URL, or click the **Flow Media Studio** utility link in the page footer.
2. Drag and drop any local `.mp4`, `.webm`, `.jpg`, `.webp`, or `.png` exported from Google Flow directly onto any of the 8 slots in the drawer.
3. Inspect framing, contrast, motion pacing, hover/expand lightbox playback, and `prefers-reduced-motion` behavior live in the page via in-memory `URL.createObjectURL`.

### Mode B: Permanent Drop-In (Auto Hot-Detection & GitHub Pages Build)
1. Rename your approved Google Flow export to the exact **Slot ID** filename in the table below.
2. Copy it into `public/media/flow/` (for example, `public/media/flow/flagship-companion-space.mp4`).
3. **In `npm run dev`**: Vite watches `public/media/flow/` and refreshes `virtual:flow-media-inventory` live — the new video fades in seamlessly with zero code edits.
4. **For GitHub Pages**: Run `npm run build` and `npm test`. Only files actually present in `public/media/flow/` are registered into the bundle using relative `./media/flow/...` paths (100% safe for subpath deployments, zero missing-asset 404s).

---

## 2. Locked 8-Slot Mapping Table

| Slot ID | Drop-In Filename (`public/media/flow/`) | Site Section & Project | Starting Keyframe Still (Upload to Flow I2V) | Ratio & Loop |
| :--- | :--- | :--- | :--- | :---: |
| `hero-quantum-core` | `hero-quantum-core.mp4` | Hero Stage (`#quantum-stage`) | `public/media/quantum-cryo-core.jpg` | `16:9` · `8s` |
| `flagship-companion-space` | `flagship-companion-space.mp4` | **Flagship #1**: `Companion-Space` (954 ★) | `public/media/stills/flagship-companion-space.jpg` | `16:9` · `6-8s` |
| `flagship-apex-cluster` | `flagship-apex-cluster.mp4` | **Flagship #2**: `ApexCluster` (331 ★) | `public/media/stills/flagship-apex-cluster.jpg` | `16:9` · `6-8s` |
| `flagship-law-atlas` | `flagship-law-atlas.mp4` | **Flagship #3**: `law-exam-atlas` (Live Graph) | `public/media/knowledge-holo-stage.jpg` | `16:9` · `6s` |
| `quantum-vista-sim` | `quantum-vista-sim.mp4` | `#quantum` Tab 1 (`QuantumVista Studio`, In R&D) | `public/media/quantum-cryo-core.jpg` | `16:9` · `6-8s` |
| `quantum-pqc-shield` | `quantum-pqc-shield.mp4` | `#quantum` Tab 2 (`QShield PQC`, In R&D) | `public/media/stills/quantum-pqc-shield.jpg` | `16:9` · `6-8s` |
| `agent-lagrange-field` | `agent-lagrange-field.mp4` | `#agents` Topology Backdrop | `public/media/agent-cluster-lattice.jpg` | `16:9` · `8s` |
| `method-studio-reel` | `method-studio-reel.mp4` | `#method` Engineering Studio Plate | `public/media/stills/method-studio-craft.jpg` | `16:10` / `16:9` · `8s` |

> **Tip**: You can also drop a matching `<slotId>.webm` (VP9, preferred by Chromium/Firefox when present) and/or an overriding `<slotId>.jpg` / `.webp` keyframe still alongside `<slotId>.mp4`.

---

## 3. Recommended Google Flow Export & Compression Settings

- **Color Palette Harmony**: Photonic Alabaster (`#F4F7FC`), Cool Optical Quartz (`#EBF0F8`), Elevated Crystal (`#FFFFFF`), Coherent Sapphire (`#0066B8` / `#0284C7`), and Optical Bronze-Amber (`#9E5800` / `#C8740A`).
- **Daylight Veil & Crystal Framing**: Full-bleed ambient stages (`hero-backdrop` / `ambient-strip`) automatically apply a calibrated Daylight Photonic Prism Veil so existing high-contrast studio loops stay >90% bright alabaster, while 16:9 cinema cards and the **Cinema Expand Lightbox** play media in natural full-fidelity color inside `#FFFFFF` optical crystal frames.
- **Visual Hygiene**: Pure abstract optical/studio visuals only — **zero baked-in text, letters, numbers, HUD frames, logos, or watermarks**.
- **Seamless Loop Pacing**: Keep the main architectural subject anchored while animating cyclic light beams, concentric ripples, slow orbital arcs, or laminar mist over 6-8 seconds.
- **Web-Ready MP4 Encoding** (optional FFmpeg pass for crisp fast-start playback under 5 MB):
  ```powershell
  ffmpeg -i raw-flow-export.mp4 -an -c:v libx264 -profile:v high -pix_fmt yuv420p -crf 21 -movflags +faststart -vf "scale=1280:-2" public/media/flow/flagship-companion-space.mp4
  ```
- **Optional VP9 WebM Companion** (often 40-55% smaller):
  ```powershell
  ffmpeg -i raw-flow-export.mp4 -an -c:v libvpx-vp9 -crf 30 -b:v 0 -vf "scale=1280:-2" public/media/flow/flagship-companion-space.webm
  ```

---

## 4. Quick-Start Google Flow Video Prompts (Photonic Daylight Edition)

Upload the matching starting still from Section 2 (or generate fresh daylight plates) into Google Flow **Frames-to-Video / Image-to-Video** so the first frame matches the website poster with zero jump on fade-in:

1. **`hero-quantum-core`**: *Locked architectural camera with an ultra-subtle 2% breathing push-in inside a sunlit `#F4F7FC` Photonic Alabaster optical gallery. The brushed-bronze quantum resonator remains poised above a frosted white quartz bench while concentric sapphire-blue laser interferometry ripples expand rhythmically and gossamer daylight mist drifts past the rings. Seamless 8-second loop, zero text, zero jitter.*
2. **`flagship-companion-space`**: *Smooth 4-degree orbital studio camera arc on a 50mm anamorphic lens. The suspended translucent optical-crystal parametric wave ribbon morphs harmoniously in coherent sapphire and warm bronze-amber light above a matte white quartz desk, pulsing delicate concentric acoustic caustics across pure alabaster negative space. Seamless 6-8 second loop, zero text.*
3. **`flagship-apex-cluster`**: *Slow elevated 6-degree glide around a hexagonal ring of six bronze-mounted fused-silica prism monoliths on an architectural white quartz plinth. Razor-thin sapphire and warm amber coherent beams travel continuously inward from all six prisms into the central crystal vault, casting soft prismatic caustics across the sunlit bench. Seamless loop, zero text.*
4. **`flagship-law-atlas`**: *Gentle forward micro-crane drift over a frosted alabaster glass workbench. Luminous sapphire light pulses flow smoothly along fine optical filaments connecting hundreds of warm bronze constellation vertices, illuminating structured branching pathways with crisp daylight reflections. Seamless 6-second loop, zero text.*
5. **`quantum-vista-sim`**: *Locked macro 85mm studio shot in bright architectural daylight. Coherent sapphire and warm bronze interference wavefronts breathe and sharpen smoothly across optical crystal resonator rings, shifting from noisy shimmer into razor-sharp constructive phase fringes against clean `#F4F7FC` alabaster space. Seamless loop, zero text.*
6. **`quantum-pqc-shield`**: *Ultra-slow 12-degree symmetrical axial rotation around a suspended crystalline Module-LWE quartz lattice in sunlit gallery light. A clean sapphire verification light wave sweeps periodically through the lattice vertices while outer beveled crystal and brushed-bronze rings deflect a fleeting amber ripple at the boundary. Seamless loop, zero text.*
7. **`agent-lagrange-field`**: *Static locked camera for steady backdrop readability. Fine sapphire and warm bronze optical beams travel rhythmically between a circular ring of bronze-mounted glass prisms on a luminous cool-quartz table, pulsing softly at the central Lagrange equilibrium focal point while surrounding alabaster space stays airy and calm. Seamless 8-second loop, zero text.*
8. **`method-studio-reel`**: *Calm locked architectural wide shot. A single razor-thin coherent sapphire light beam passes through a monumental fused-silica prism on a honed white quartz workbench, causing warm amber and cerulean caustic refractions across the pale stone to breathe gently in soft gallery daylight. Seamless 8-second loop, zero text.*

> All 8 seamless 8-second `Omni 1.2 Flash` 720p loop videos and their 8 pixel-locked `1376x768` starting stills are installed in `public/media/flow/` and bundled automatically by `vite.config.ts` (`virtual:flow-media-inventory`).
