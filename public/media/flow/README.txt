GOOGLE FLOW MEDIA DROP-IN DIRECTORY
===================================
Path: public/media/flow/

Drop your Google Flow generated video loops (.mp4 / .webm) or high-resolution
keyframe stills (.jpg / .webp / .png) directly into this folder using the exact
Slot ID basenames below.

During `npm run dev`, Vite watches this directory and hot-swaps new Flow assets
live in the browser with zero code changes and zero console 404s. During
`npm run build`, all present assets are automatically bundled for GitHub Pages.

LOCKED 8 SLOT FILENAMES
-----------------------
1. hero-quantum-core.mp4           (optional: .webm / .jpg) -> Hero Stage (#quantum-stage)
2. flagship-companion-space.mp4    (optional: .webm / .jpg) -> Flagship #1: Companion-Space (954 stars)
3. flagship-apex-cluster.mp4       (optional: .webm / .jpg) -> Flagship #2: ApexCluster (331 stars)
4. flagship-law-atlas.mp4          (optional: .webm / .jpg) -> Flagship #3: law-exam-atlas (Live Graph)
5. quantum-vista-sim.mp4           (optional: .webm / .jpg) -> Quantum Lab Tab 1: QuantumVista Studio
6. quantum-pqc-shield.mp4          (optional: .webm / .jpg) -> Quantum Lab Tab 2: QShield PQC
7. agent-lagrange-field.mp4        (optional: .webm / .jpg) -> Multi-Agent Section Backdrop (#agents)
8. method-studio-reel.mp4          (optional: .webm / .jpg) -> Engineering Method Plate (#method)

RECOMMENDED EXPORT SPEC
-----------------------
- Video : MP4 (H.264 High Profile, yuv420p, -movflags +faststart), 16:9
          1920x1080 or 1280x720, 24 or 30 fps, 6-8s seamless loop, muted, <= 6 MB.
- WebM  : Optional VP9 .webm with matching basename for faster streaming (<= 2.5 MB).
- Still : Optional 16:9 .jpg or .webp with matching basename overrides the default poster.
- Scope : Pure personal software, AI, and abstract Cryo-Optics visuals only (zero text/watermarks).

See FLOW_MEDIA_GUIDE.md in the project root for ready-to-paste Google Flow prompts
and instructions for the built-in Flow Media Studio live preview drawer (?flow-preview=1).
