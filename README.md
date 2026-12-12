# SmartVenue — Smart Area Analyzer & 2D/3D Event Space Planner

**SmartVenue** is a full-stack event space analyzer, layout optimizer, and interactive **2D CAD + 3D Studio** built with **React, Vite, Konva, Three.js (`@react-three/fiber`), Flask, SQLAlchemy, and OpenCV**.

Plan any event hall or open plot—calculate exact guest capacities, arrange collision-free seating and service zones, inspect your venue in interactive 2D & 3D, sync live Indian Rupee (`₹`) budgets and décor checklists, and export client-ready PDF proposals.

---

## Key Features

- **Multi-Strategy Spatial Packing Engine (`/api/auto-layout`)**
  - Evaluates orthogonal, rotated (`90°`), and staggered honeycomb grids across **Round Table**, **Dining**, **Theatre**, **U-Shape**, and **Cocktail** layouts.
  - Enforces real-world service & queue corridors (`3.5 ft` around Food Counter / Photo Booth / Kids Zone, `2.0 ft` around Stage / Entrance, `1.2 ft` along Aisles) and prioritizes symmetric core + rear-hall seating before side-wing overflow.
  - Provides **1-click Apply Auto-Suggestions** with mathematically verified seating alternatives or exact venue expansion sizes.
- **Interactive 2D CAD Blueprint (`react-konva`)**
  - `ResizeObserver` auto-fit scaling with zoom (`0.8×–1.8×`), `5 ft` rulers, `1 ft` snap-to-grid dragging, and live physical collision detection.
  - Detailed vector CAD symbols (radial/side chairs, clearance rings, door swing arcs, stage steps, chafing trays, cross-hatched pillars).
  - Smart `+ Round`, `+ Dining`, `+ Chair`, and `+ Pillar` auto-placement plus live seat-count editing (`2p–12p`).
- **Modular 3D Visualizer (`@react-three/fiber` + `@react-three/drei`)**
  - Dedicated 3D models (`ChairModel`, `TableModels`, `StageModels`, `ZoneModels`, `RoomEnvironment`) scaled at `1 unit = 1 ft`.
  - Theme-aware designs for **Birthday**, **Wedding**, **Housewarming**, and **Corporate** events (Grand Stage, Mandap, Food Counter, Photo Booth, DJ Booth, Pooja Counter, Cake & Gift, Registration Desk, Kids Play Zone, Dance Floor, Entrance).
  - **Isometric**, **Top-Down**, and **Stage View** camera presets with toggleable ceiling drapes.
- **Interconnected Ecosystem (`/api/ecosystem-sync`)**
  - Live synchronization between your active 2D/3D layout and **Space & Seating**, **Budget & Décor** (Indian `₹` `en-IN` formatting, interactive Recharts donut & bar charts), **Saved Events**, and **PDF Proposal Export** (`jspdf` + `jspdf-autotable`).
- **OpenCV Floor Plan Upload (`/api/upload-plan`)**
  - Adaptive thresholding + morphological contour detection with an interactive `px/ft` scale calibration slider.
- **Slug-Routed Multi-Page Workspace & Collapsible Sidebar**
  - Clean URL routing (`/event-planner`, `/studio`, `/space-seating`, `/budget-decor`, `/saved-events`, `/account-settings`) with a universal collapsible sidebar.

---

## Tech Stack

- **Frontend:** React 18, Vite, `konva` / `react-konva`, `three` / `@react-three/fiber` / `@react-three/drei`, `recharts`, `jspdf` / `jspdf-autotable`, `lucide-react`
- **Backend:** Python, Flask, Flask-CORS, SQLAlchemy, OpenCV (`opencv-python`), NumPy, bcrypt
- **Database:** SQLite by default (`Backend/smart_area.db`), configurable via `DATABASE_URL` in `Backend/.env` for MySQL or PostgreSQL (e.g., Supabase)

---

## Getting Started

### 1. Backend Setup
```powershell
cd Backend
pip install -r requirements.txt
python app.py
```
The Flask API runs on `http://localhost:5000`.

> **Optional Database Configuration:** By default, `Backend/database.py` uses local SQLite (`Backend/smart_area.db`). To use MySQL or PostgreSQL/Supabase, create `Backend/.env` with:
> ```env
> DATABASE_URL=mysql+pymysql://user:password@localhost/smart_area
> ```

### 2. Frontend Setup
```powershell
cd Frontend
npm install
npm run dev
```
The Vite dev server runs on `http://localhost:5173` (or `3000`).

### 3. Production Build
```powershell
cd Frontend
npm run build
```

### Decoration image generation

The default provider is now **local CPU SD-Turbo**, with no image API charges.
Set `IMAGE_PROVIDER=local` in `Backend/.env`. Using the same Python environment
as Flask, run this once from the project root:

```powershell
powershell -ExecutionPolicy Bypass -File Backend/setup-local-generator.ps1
```

This installs CPU PyTorch and Diffusers and downloads several GB of model files
into the ignored `Backend/local-models` directory. Restart Flask afterward.
Generation runs at 512 × 512 on the CPU, one image at a time, and can take
several minutes depending on the processor. No GPU or API key is required.
The model is loaded on the first generation and reused afterward.

If model download is rate limited (HTTP 429), the downloader now uses individual
file resolver requests, respects server cooldown headers, and retries twice.
To retry only the model download without reinstalling packages:

```powershell
powershell -ExecutionPolicy Bypass -File Backend/setup-local-generator.ps1 -DownloadOnly
```

For authenticated downloads, create a free read token at
https://huggingface.co/settings/tokens and put `HF_TOKEN=hf_your_token` in
`Backend/.env`. The setup script reads it without printing it. This is for model
downloads, not paid inference. To explicitly download without reading `.env` or
sending a token, run `python Backend/download_local_model.py --anonymous`.
If Hugging Face still returns 429 after the bounded retries, wait for the
reported cooldown before running setup again.

Local SD-Turbo provides approximate image-to-image concepts. It uses either the
uploaded photo or a raster blueprint as its starting image, with a short prompt
adapted to seating, event and color palette. Unlike a modern instruction-editing
model, it cannot interpret a second layout reference or enforce exact zones,
chair counts, source-photo preservation or perspective. The app shows this
limitation. The full geometry checks still run before generation.

For optional hosted photo editing, set `IMAGE_PROVIDER=pollinations` and configure
the credentials below. Local failures never automatically fall back to paid APIs.

Set `POLLINATIONS_API_KEY` in `Backend/.env` (settings are listed in
`Backend/.env.example`), then restart Flask. Get a key from
https://enter.pollinations.ai. The key stays on the backend; no frontend environment
variable is needed. `POLLINATIONS_EDIT_MODEL` selects an image-editing model;
the default is `google/gemini-2.5-flash-image`. The old text-only
`POLLINATIONS_IMAGE_MODEL` setting is no longer used by this feature.

Below the Interactive 2D & 3D Space Visualizer, click Give sample design.
The current event theme is selected automatically. Search 24 text-only ideas per
theme. Descriptions adapt to the current seating and mapped zones. Select an
idea, add optional preferences, review the dynamically built prompt, then generate.
Theatre layouts explicitly require individual chairs and exclude banquet tables.
Object bounds, physical overlaps, blocked aisles and theatre/table mismatches
are checked before contacting the image provider. These checks do not certify
building-code compliance or service clearances.

Optionally upload a JPEG, PNG or WebP venue/ground photo under 8 MB and choose
which blueprint edge corresponds to the far edge in the photo. Photo edits keep
the original camera viewpoint and surroundings; without a photo the output is
isometric. Both modes send a raster reference of the actual 2D objects to
Pollinations `/v1/images/edits` using multipart uploads. The reference photo is
resized and metadata stripped on the backend; it is sent to Pollinations when
generating and is not stored locally or with saved events. Photo-to-map alignment
is approximate, not a calibrated perspective reconstruction.

Download the preview or generate another variation. Changing the
layout, seating, source image or preferences clears outdated previews. Generation
may consume your Pollinations balance. Edit `Backend/decoration_prompts.json` to
customize the predefined concepts. Hosted editing uses the base requirements;
local generation additionally uses `Backend/requirements-local.txt` and CPU PyTorch.
Images are displayed in the browser and can be downloaded; they are not saved
with events. AI previews cannot guarantee exact layout geometry; the 2D plan
remains the placement reference.

Run backend integration checks with `python Backend/test_decoration_generation.py`.
