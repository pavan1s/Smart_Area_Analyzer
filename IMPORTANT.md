# IMPORTANT — Environment Setup & Running SmartVenue

> **Never commit `Backend/.env`** (it is already ignored in `.gitignore`).  
> Copy `Backend/.env.example` to `Backend/.env` and fill in your values below.

---

## 1. Backend Environment Variables (`Backend/.env`)

Create a file at `Backend/.env` with the following keys:

```env
# 1) Database (Optional)
# Leave commented out to use local SQLite (Backend/smart_area.db) automatically.
# For MySQL or PostgreSQL/Supabase, set DATABASE_URL:
# DATABASE_URL=mysql+pymysql://eventuser:eventpass123@localhost/smart_area

# 2) AI Decoration Studio Image Provider
# Recommended: pollinations (automatically uses the built-in 3D isometric renderer if no API balance is available)
IMAGE_PROVIDER=pollinations

# 3) Optional Pollinations API Key & Models (only needed if using paid Pollinations credits)
POLLINATIONS_API_KEY=
POLLINATIONS_IMAGE_MODEL=black-forest-labs/flux.1-schnell
POLLINATIONS_EDIT_MODEL=google/gemini-2.5-flash-image

# 4) Optional Hugging Face Read Token (only needed if downloading local SD-Turbo weights)
HF_TOKEN=
```

---

## 2. Frontend Environment Variables (`Frontend/.env`, Optional)

If your backend is running on a custom URL instead of `http://localhost:5000/api`, create `Frontend/.env`:

```env
VITE_API_URL=http://localhost:5000/api
```

---

## 3. Quick Start

### Backend
```powershell
cd Backend
pip install -r requirements.txt
python app.py
```

### Frontend
```powershell
cd Frontend
npm install
npm run dev
```

### Default Admin Login
- **Email:** `admin@smartvenue.com`
- **Password:** `admin123`
