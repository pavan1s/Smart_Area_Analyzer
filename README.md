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
