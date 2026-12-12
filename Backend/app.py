import json
import cv2
import numpy as np
import base64
import datetime
import bcrypt
import re
from flask import Flask, request, jsonify
from flask_cors import CORS
from sqlalchemy import inspect, text
from database import SessionLocal, engine, Base
from models import (
    EventRule, SeatingProfile, InventoryAsset,
    DecorationItem, SavedEvent, User,
)
from seed_data import seed

app = Flask(__name__)
CORS(app)
from decoration_generation import decoration_api
app.register_blueprint(decoration_api)


def _ensure_schema():
    Base.metadata.create_all(bind=engine)
    inspector = inspect(engine)
    if "users" in inspector.get_table_names():
        u_cols = {c["name"] for c in inspector.get_columns("users")}
        with engine.begin() as conn:
            if "role" not in u_cols:
                conn.execute(text("ALTER TABLE users ADD COLUMN role VARCHAR(20) DEFAULT 'user'"))
    if "saved_events" in inspector.get_table_names():
        cols = {c["name"] for c in inspector.get_columns("saved_events")}
        with engine.begin() as conn:
            if "user_id" not in cols:
                conn.execute(text("ALTER TABLE saved_events ADD COLUMN user_id INTEGER"))
            if "guests" not in cols:
                conn.execute(text("ALTER TABLE saved_events ADD COLUMN guests INTEGER DEFAULT 0"))
            if "layout_json" not in cols:
                conn.execute(text("ALTER TABLE saved_events ADD COLUMN layout_json TEXT DEFAULT ''"))


# Auto-create, migrate, and seed on startup
_ensure_schema()
seed()

# Fixed zone footprints (sqft) — adjustable defaults
DEFAULT_ZONES = {
    "stage": {"percent": 0.12, "label": "Stage / Backdrop"},
    "entrance": {"percent": 0.05, "label": "Entrance Path"},
    "food": {"percent": 0.12, "label": "Food Counters"},
    "decor": {"percent": 0.06, "label": "Décor / Photo Booth"},
    "aisle": {"percent": 0.10, "label": "Aisles / Circulation"},
}

DEFAULT_BUDGET_SPLIT = {
    "decoration": 25,
    "seating": 20,
    "stage": 15,
    "lighting": 10,
    "food": 25,
    "misc": 5,
}

def db():
    return SessionLocal()

def get_json_data():
    data = request.get_json(silent=True)
    if not isinstance(data, dict):
        return {}
    return data

# ═══════════════════════════════════════════════════════════
# REAL DECORATION IMAGES (Open Area Setups)
# ═══════════════════════════════════════════════════════════

STYLE_TEMPLATES = [
    {"id": "royal-floral", "name": "Royal Floral",
     "desc": "Grand open-air floral stage, draped white fabric, and chandeliers.",
     "img": "https://images.unsplash.com/photo-1519225421980-715cb0215aed?q=80&w=1200&auto=format&fit=crop"},
    {"id": "minimalist-white", "name": "Minimalist White",
     "desc": "Clean, modern open hall with elegant white drapery and subtle lighting.",
     "img": "https://images.unsplash.com/photo-1511795409834-ef04bbd61622?q=80&w=1200&auto=format&fit=crop"},
    {"id": "rustic-outdoor", "name": "Rustic Outdoor",
     "desc": "Wooden accents, warm string lights, and a cozy outdoor lawn setup.",
     "img": "https://images.unsplash.com/photo-1464366400600-7168b8af9bc3?q=80&w=1200&auto=format&fit=crop"},
    {"id": "modern-neon", "name": "Modern Neon",
     "desc": "Vibrant LED uplighting and neon signs for a modern open-space party.",
     "img": "https://images.unsplash.com/photo-1514525253161-7a46d19cd819?q=80&w=1200&auto=format&fit=crop"},
    {"id": "traditional-indian", "name": "Traditional Indian",
     "desc": "Rich marigold garlands, vibrant drapes, and traditional mandap setup.",
     "img": "https://images.unsplash.com/photo-1587271334897-5cc8dc6b668e?q=80&w=1200&auto=format&fit=crop"},
    {"id": "bohemian", "name": "Bohemian Dream",
     "desc": "Macrame backdrops, pampas grass, and relaxed outdoor lounge seating.",
     "img": "https://images.unsplash.com/photo-1478146896981-b80fe463b330?q=80&w=1200&auto=format&fit=crop"},
    {"id": "winter-wonderland", "name": "Winter Wonderland",
     "desc": "Frosted branches, icy blue lighting, and white floral arrangements.",
     "img": "https://images.unsplash.com/photo-1512389142860-9c449e58a543?q=80&w=1200&auto=format&fit=crop"},
    {"id": "vintage-glam", "name": "Vintage Glam",
     "desc": "Gold sequins, rich velvet drapes, and crystal chandeliers.",
     "img": "https://images.unsplash.com/photo-1519741497674-611481863552?q=80&w=1200&auto=format&fit=crop"},
    {"id": "tropical-luau", "name": "Tropical Luau",
     "desc": "Palm leaves, tiki torches, and vibrant floral arrangements outdoors.",
     "img": "https://images.unsplash.com/photo-1533105079780-92b9be482077?q=80&w=1200&auto=format&fit=crop"},
    {"id": "gothic-elegance", "name": "Gothic Elegance",
     "desc": "Dark romantic drapes, black candles, and deep red rose accents.",
     "img": "https://images.unsplash.com/photo-1511285560929-80b456fea0bc?q=80&w=1200&auto=format&fit=crop"},
    {"id": "pastel-dream", "name": "Pastel Dream",
     "desc": "Soft pinks, lavender balloon arches, and pastel drapery.",
     "img": "https://images.unsplash.com/photo-1530103862676-de8c9debad1d?q=80&w=1200&auto=format&fit=crop"},
    {"id": "industrial-chic", "name": "Industrial Chic",
     "desc": "Exposed brick, Edison bulbs, and metallic geometric centerpieces.",
     "img": "https://images.unsplash.com/photo-1505366373801-44754d5887e7?q=80&w=1200&auto=format&fit=crop"},
    {"id": "black-gold-luxe", "name": "Black Gold Luxe",
     "desc": "Jet black drapes accented with striking gold geometric details.",
     "img": "https://images.unsplash.com/photo-1469371670807-013ccf25f16a?q=80&w=1200&auto=format&fit=crop"},
    {"id": "garden-party", "name": "Garden Party",
     "desc": "Lush greenery walls, floral installations, and wicker furniture.",
     "img": "https://images.unsplash.com/photo-1520854221256-17451cc331bf?q=80&w=1200&auto=format&fit=crop"},
    {"id": "art-deco", "name": "Art Deco",
     "desc": "Geometric gold patterns, mirrored accents, and bold black and gold.",
     "img": "https://images.unsplash.com/photo-1519167758481-83f550bb49b3?q=80&w=1200&auto=format&fit=crop"},
]
# ═══════════════════════════════════════════════════════════
# API ROUTES
# ═══════════════════════════════════════════════════════════

@app.route("/api/health", methods=["GET"])
def health():
    return jsonify({"status": "ok"})

@app.route("/api/events", methods=["GET"])
def list_events():
    d = db()
    rows = d.query(EventRule).all()
    result = [{"id": e.id, "name": e.name, "category": e.category, "min_area": e.min_area, "base_cost_factor": e.base_cost_factor} for e in rows]
    d.close()
    return jsonify(result)

@app.route("/api/classify", methods=["POST"])
def classify():
    data = get_json_data()
    length = float(data.get("length", 0))
    width = float(data.get("width", 0))
    area = length * width
    d = db()
    events = d.query(EventRule).all()
    compatible = []
    for e in events:
        compatible.append({"name": e.name, "category": e.category, "min_area": e.min_area, "compatible": area >= e.min_area, "shortfall": max(0, e.min_area - area)})
    d.close()
    return jsonify({"total_area": area, "events": compatible})

@app.route("/api/zones", methods=["POST"])
def zones():
    data = get_json_data()
    length = float(data.get("length", 0))
    width = float(data.get("width", 0))
    total = length * width
    breakdown = {}
    used = 0
    for key, meta in DEFAULT_ZONES.items():
        val = total * meta["percent"]
        breakdown[key] = {"label": meta["label"], "area": round(val, 2), "percent": meta["percent"] * 100}
        used += val
    usable = total - used
    return jsonify({"total_area": round(total, 2), "zones": breakdown, "usable_area": round(usable, 2), "usable_percent": round((usable / total) * 100, 2) if total else 0})

@app.route("/api/seating", methods=["POST"])
def seating():
    data = get_json_data()
    length = float(data.get("length", 0))
    width = float(data.get("width", 0))
    total = length * width
    used_pct = sum(m["percent"] for m in DEFAULT_ZONES.values())
    usable = total * (1 - used_pct)
    d = db()
    profiles = d.query(SeatingProfile).all()
    result = []
    for p in profiles:
        capacity = int(usable // p.sqft_per_person) if p.sqft_per_person else 0
        result.append({"name": p.name, "description": p.description, "sqft_per_person": p.sqft_per_person, "capacity": capacity})
    d.close()
    return jsonify({"usable_area": round(usable, 2), "layouts": result})

@app.route("/api/decoration", methods=["POST"])
def decoration():
    data = get_json_data()
    theme = data.get("theme", "Birthday")
    length = float(data.get("length", 0))
    width = float(data.get("width", 0))
    guests = int(data.get("guests", 0))
    blocks = data.get("blocks") or []
    area = length * width

    # Count real placed elements from the 2D/3D layout
    table_count = sum(1 for b in blocks if b.get("type") == "furniture" and (b.get("seats", 0) >= 2))
    stage_count = sum(1 for b in blocks if b.get("type") == "stage")
    aisle_count = sum(1 for b in blocks if b.get("type") == "aisle")
    zone_names = [b.get("name", "") for b in blocks if b.get("type") == "zone"]

    d = db()
    items = d.query(DecorationItem).filter(DecorationItem.theme == theme).all()
    d.close()

    result = []
    total_cost = 0.0

    for it in items:
        if "Backdrop" in it.item_name or "Arch" in it.item_name:
            qty = max(1, stage_count)
        elif "Runner" in it.item_name:
            qty = max(1, aisle_count)
        elif "Table" in it.item_name or "Centerpiece" in it.item_name:
            qty = table_count if table_count > 0 else max(1, guests // 8)
        elif "Pooja" in it.item_name:
            qty = 1 if "Pooja Area" in zone_names else 1
        else:
            qty = max(1, len(zone_names))

        if it.cost_per_sqft > 0:
            item_total = it.cost_per_sqft * area
        else:
            item_total = qty * 1200

        total_cost += item_total
        result.append({
            "item": it.item_name,
            "quantity": qty,
            "unit": "pcs" if qty > 1 else "set",
            "cost": round(item_total, 2),
        })

    # Add dynamic zone-specific décor items from the actual 2D/3D plan
    if "Food" in zone_names:
        c = 1800.0
        total_cost += c
        result.append({"item": "Buffet Counter Draping & Floral", "quantity": 1, "unit": "set", "cost": c})
    if "Photo" in zone_names:
        c = 2500.0
        total_cost += c
        result.append({"item": "Photo Booth Backdrop & Neon Sign", "quantity": 1, "unit": "set", "cost": c})
    if "Cake / Gift" in zone_names:
        c = 1500.0
        total_cost += c
        result.append({"item": "Cake Pedestal & Gift Table Styling", "quantity": 1, "unit": "set", "cost": c})

    return jsonify({
        "theme": theme,
        "items": result,
        "estimated_cost": round(total_cost, 2),
        "area": round(area, 2),
        "guests": guests,
        "tables_counted": table_count,
    })
@app.route("/api/budget", methods=["POST"])
def budget():
    data = get_json_data()
    total = float(data.get("total_budget", 0))
    split = data.get("split") or DEFAULT_BUDGET_SPLIT
    s = sum(split.values())
    if s == 0:
        return jsonify({"error": "Sum of percentages cannot be zero"}), 400
    breakdown = {}
    allocated = 0
    for k, v in split.items():
        amt = total * (v / s)
        breakdown[k] = {"percent": round(v, 2), "amount": round(amt, 2)}
        allocated += amt
    return jsonify({"total_budget": total, "breakdown": breakdown, "allocated": round(allocated, 2), "remaining": round(total - allocated, 2)})

@app.route("/api/assets", methods=["GET"])
def assets():
    d = db()
    rows = d.query(InventoryAsset).all()
    result = [{"id": a.id, "name": a.component_name, "length": a.length, "width": a.width, "cost": a.base_rental_cost} for a in rows]
    d.close()
    return jsonify(result)

@app.route("/api/report", methods=["POST"])
def report():
    data = get_json_data()
    length = float(data.get("length", 0))
    width = float(data.get("width", 0))
    theme = data.get("theme", "Birthday")
    budget_total = float(data.get("total_budget", 50000))
    seating = data.get("seating", "Theatre")
    total_area = length * width
    used_pct = sum(m["percent"] for m in DEFAULT_ZONES.values())
    usable = total_area * (1 - used_pct)
    d = db()
    profiles = d.query(SeatingProfile).all()
    profile = next((p for p in profiles if p.name == seating), profiles[0])
    capacity = int(usable // profile.sqft_per_person)
    decos = d.query(DecorationItem).filter(DecorationItem.theme == theme).all()
    deco_items = [{"item": x.item_name, "cost": round(x.cost_per_sqft * total_area, 2)} for x in decos]
    deco_cost = sum(i["cost"] for i in deco_items)
    d.close()
    budget_breakdown = {k: round(budget_total * v / 100, 2) for k, v in DEFAULT_BUDGET_SPLIT.items()}
    return jsonify({"total_area": round(total_area, 2), "usable_area": round(usable, 2), "seating_style": seating, "estimated_capacity": capacity, "theme": theme, "decoration": deco_items, "decoration_cost": round(deco_cost, 2), "budget": budget_breakdown, "zones": DEFAULT_ZONES})

# ═══════════════════════════════════════════════════════════
# AUTHENTICATION
# ═══════════════════════════════════════════════════════════
def _hash_password(password: str) -> str:
    return bcrypt.hashpw(password.encode(), bcrypt.gensalt()).decode()

def _check_password(password: str, hashed: str) -> bool:
    try:
        return bcrypt.checkpw(password.encode(), hashed.encode())
    except Exception:
        return False

@app.route("/api/signup", methods=["POST"])
def signup():
    data = get_json_data()
    email = (data.get("email") or "").strip().lower()
    name = (data.get("name") or "").strip()
    password = data.get("password") or ""
    if not re.match(r"^[^@\s]+@[^@\s]+\.[^@\s]+$", email):
        return jsonify({"error": "Invalid email format"}), 400
    if len(password) < 6:
        return jsonify({"error": "Password must be at least 6 characters"}), 400
    if not name:
        return jsonify({"error": "Name is required"}), 400
    d = db()
    if d.query(User).filter(User.email == email).first():
        d.close()
        return jsonify({"error": "Email already registered"}), 409
    user = User(email=email, name=name, password_hash=_hash_password(password), created_at=datetime.datetime.now().strftime("%Y-%m-%d %H:%M:%S"))
    d.add(user)
    d.commit()
    uid = user.id
    d.close()
    return jsonify({"user": {"id": uid, "email": email, "name": name}, "message": "Account created"})


# ═══════════════════════════════════════════════════════════
# SAVED EVENTS (USER SPECIFIC)
# ═══════════════════════════════════════════════════════════
@app.route("/api/save-event", methods=["POST"])
def save_event():
    data = get_json_data()
    user_id = data.get("user_id")
    if not user_id:
        return jsonify({"error": "Login required"}), 401

    length = float(data["length"])
    width = float(data["width"])
    theme = data.get("theme", "Birthday")
    seating = data.get("seating", "Theatre")
    budget = float(data.get("budget", 50000))
    guests = int(data.get("guests", 0))
    venue_name = data.get("venue_name", "Untitled")
    layout_blocks = data.get("layout")
    layout_json = json.dumps(layout_blocks) if layout_blocks is not None else ""

    total = length * width
    used_pct = sum(m["percent"] for m in DEFAULT_ZONES.values())
    usable = total * (1 - used_pct)

    d = db()
    profile = d.query(SeatingProfile).filter(SeatingProfile.name == seating).first()
    capacity = int(usable // profile.sqft_per_person) if profile else 0

    event = SavedEvent(
        user_id=int(user_id),
        venue_name=venue_name,
        length=length, width=width,
        theme=theme, seating=seating,
        budget=budget, capacity=capacity,
        guests=guests,
        layout_json=layout_json,
        created_at=datetime.datetime.now().strftime("%Y-%m-%d %H:%M:%S"),
    )
    d.add(event)
    d.commit()
    event_id = event.id
    d.close()
    return jsonify({"id": event_id, "message": "Saved successfully"})

@app.route("/api/saved-events", methods=["GET"])
def list_saved():
    user_id = request.args.get("user_id", type=int)
    if not user_id:
        return jsonify({"error": "user_id required"}), 400

    d = db()
    rows = d.query(SavedEvent).filter(SavedEvent.user_id == user_id) \
           .order_by(SavedEvent.id.desc()).all()
    out = []
    for r in rows:
        parsed_layout = None
        if getattr(r, "layout_json", ""):
            try:
                parsed_layout = json.loads(r.layout_json)
            except Exception:
                parsed_layout = None
        out.append({
            "id": r.id, "venue_name": r.venue_name,
            "length": r.length, "width": r.width,
            "theme": r.theme, "seating": r.seating,
            "budget": r.budget, "capacity": r.capacity,
            "guests": getattr(r, "guests", 0) or 0,
            "layout": parsed_layout,
            "created_at": r.created_at,
        })
    d.close()
    return jsonify(out)

@app.route("/api/saved-events/<int:eid>", methods=["DELETE"])
def delete_saved(eid):
    d = db()
    row = d.get(SavedEvent, eid)
    if row:
        d.delete(row)
        d.commit()
    d.close()
    return jsonify({"deleted": eid})

# ═══════════════════════════════════════════════════════════
# OPENCV UPLOAD
# ═══════════════════════════════════════════════════════════
@app.route("/api/upload-plan", methods=["POST"])
def upload_plan():
    if "file" not in request.files:
        return jsonify({"error": "No file uploaded"}), 400
    file = request.files["file"]
    scale = max(0.5, float(request.form.get("scale", 10)))
    img_bytes = np.frombuffer(file.read(), np.uint8)
    img = cv2.imdecode(img_bytes, cv2.IMREAD_COLOR)
    if img is None:
        return jsonify({"error": "Could not decode image"}), 400

    gray = cv2.cvtColor(img, cv2.COLOR_BGR2GRAY)
    blurred = cv2.GaussianBlur(gray, (5, 5), 0)
    # Adaptive threshold handles uneven lighting & sketches better than a single cutoff
    thresh = cv2.adaptiveThreshold(
        blurred, 255, cv2.ADAPTIVE_THRESH_GAUSSIAN_C, cv2.THRESH_BINARY_INV, 15, 4
    )
    kernel = cv2.getStructuringElement(cv2.MORPH_RECT, (5, 5))
    closed = cv2.morphologyEx(thresh, cv2.MORPH_CLOSE, kernel)

    contours, _ = cv2.findContours(closed, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)
    if not contours:
        return jsonify({"error": "No room boundaries detected"}), 400

    largest = max(contours, key=cv2.contourArea)
    peri = cv2.arcLength(largest, True)
    approx = cv2.approxPolyDP(largest, 0.02 * peri, True)
    x, y, w, h = cv2.boundingRect(approx)
    length_ft = round(max(10.0, h / scale), 2)
    width_ft = round(max(10.0, w / scale), 2)

    overlay = img.copy()
    cv2.drawContours(overlay, [approx], -1, (0, 255, 0), 3)
    cv2.rectangle(overlay, (x, y), (x + w, y + h), (56, 189, 248), 2)
    cv2.putText(
        overlay,
        f"{width_ft:.1f}ft x {length_ft:.1f}ft",
        (x + 8, max(25, y + 25)),
        cv2.FONT_HERSHEY_SIMPLEX,
        0.7,
        (0, 220, 120),
        2,
    )
    _, buf = cv2.imencode(".png", overlay)
    b64 = base64.b64encode(buf.tobytes()).decode("utf-8")
    return jsonify({
        "detected_length": length_ft,
        "detected_width": width_ft,
        "pixels": {"w": int(w), "h": int(h)},
        "scale_px_per_ft": scale,
        "preview": f"data:image/png;base64,{b64}",
        "contours_detected": len(contours),
    })


# ═══════════════════════════════════════════════════════════
# SPATIAL PACKING ENGINE (AUTO-LAYOUT) & DECORATION STYLES
# ═══════════════════════════════════════════════════════════
def _rects_overlap(a, b, pad=0.25):
    return not (
        a["x"] + a["w"] + pad <= b["x"]
        or b["x"] + b["w"] + pad <= a["x"]
        or a["y"] + a["h"] + pad <= b["y"]
        or b["y"] + b["h"] + pad <= a["y"]
    )


def _in_bounds(rect, W, L, margin=0.5):
    return (
        rect["x"] >= margin
        and rect["y"] >= margin
        and rect["x"] + rect["w"] <= W - margin
        and rect["y"] + rect["h"] <= L - margin
    )


def _zone_pad(z):
    name = z.get("name", "")
    ztype = z.get("type", "")
    if name in ("Food", "Photo", "Kids Zone"):
        return 3.5  # Dedicated guest queue & service corridor
    if ztype == "stage" or name == "Entrance":
        return 2.0
    if ztype == "aisle":
        return 1.2
    return 1.8


def _can_place(candidate, placed_zones, obstacles, W, L):
    if not _in_bounds(candidate, W, L, margin=1.0):
        return False
    for z in placed_zones:
        if _rects_overlap(candidate, z, pad=_zone_pad(z)):
            return False
    for obs in obstacles:
        if _rects_overlap(candidate, obs, pad=1.2):
            return False
    return True


def _prioritize_slots(slots, reserved, W):
    """Order slots like a real event planner:
    1) Clean symmetric core columns (inside Food/Photo inner corridor) front-to-back, aisle-outward.
    2) Clean full-width rear rows behind Food/Photo.
    3) Outer side-wing slots only when core + rear are full.
    """
    side_zones = [z for z in reserved if z.get("name") in ("Food", "Photo", "Kids Zone")]
    left_limit = max([z["x"] + z["w"] + 3.5 for z in side_zones if z["x"] < W / 2], default=1.0)
    right_limit = min([z["x"] - 3.5 for z in side_zones if z["x"] >= W / 2], default=W - 1.0)
    rear_y = max([z["y"] + z["h"] + 2.0 for z in side_zones], default=0.0)
    center_x = W / 2.0

    def sort_key(s):
        cx = s["x"] + s["w"] / 2.0
        in_core = (s["x"] >= left_limit - 0.1) and (s["x"] + s["w"] <= right_limit + 0.1)
        in_rear = s["y"] >= rear_y
        if in_core:
            tier = 0
        elif in_rear:
            tier = 1
        else:
            tier = 2
        # Within each tier, fill row-by-row from front to back, and symmetrically from aisle outward
        return (tier, round(s["y"], 1), round(abs(cx - center_x), 1))

    return sorted(slots, key=sort_key)


def _generate_grid_slots(aw, ah, gap_x, gap_y, start_y, end_y, W, L, reserved, obstacles, stagger=False, rotation=0):
    slots = []
    y_cursor = start_y
    row_idx = 0
    while y_cursor + ah <= end_y:
        x_offset = ((aw + gap_x) / 2.0) if (stagger and row_idx % 2 == 1) else 0.0
        x_cursor = 1.2 + x_offset
        while x_cursor + aw <= W - 1.2:
            cand = {"x": round(x_cursor, 2), "y": round(y_cursor, 2), "w": aw, "h": ah, "rotation": rotation}
            if _can_place(cand, reserved, obstacles, W, L):
                slots.append(cand)
                x_cursor += aw + gap_x
            else:
                x_cursor += 1.0
        y_cursor += ah + gap_y
        row_idx += 1
    return _prioritize_slots(slots, reserved, W)


def _solve_seating_slots(seating_style, start_y, entry_y, W, L, selected, reserved, obstacles):
    if seating_style == "Round Table":
        aw, ah, gap, chairs = 5.0, 5.0, 3.6, 8
        ortho = _generate_grid_slots(aw, ah, gap, gap, start_y, entry_y - 1.0, W, L, reserved, obstacles, stagger=False)
        honey = _generate_grid_slots(aw, ah, gap, gap * 0.92, start_y, entry_y - 1.0, W, L, reserved, obstacles, stagger=True)
        slots = honey if len(honey) > len(ortho) else ortho
        strategy = "Staggered Honeycomb" if len(honey) > len(ortho) else "Symmetric Grid"
        return slots, chairs, "Round Table", strategy, 68.0

    if seating_style == "Dining":
        aw, ah, gap_x, gap_y, chairs = 6.0, 2.5, 2.5, 3.8, 6
        s0 = _generate_grid_slots(aw, ah, gap_x, gap_y, start_y, entry_y - 1.0, W, L, reserved, obstacles, rotation=0)
        s90 = _generate_grid_slots(ah, aw, gap_y, gap_x, start_y, entry_y - 1.0, W, L, reserved, obstacles, rotation=90)
        slots = s90 if len(s90) > len(s0) else s0
        strategy = "Rotated 90° Grid" if len(s90) > len(s0) else "Standard Banquet Grid"
        return slots, chairs, "Dining Table", strategy, 42.0

    if seating_style == "Cocktail":
        aw, ah, gap, chairs = 3.0, 3.0, 2.8, 4
        ortho = _generate_grid_slots(aw, ah, gap, gap, start_y, entry_y - 1.0, W, L, reserved, obstacles, stagger=False)
        honey = _generate_grid_slots(aw, ah, gap, gap * 0.9, start_y, entry_y - 1.0, W, L, reserved, obstacles, stagger=True)
        slots = honey if len(honey) > len(ortho) else ortho
        strategy = "Staggered Lounge" if len(honey) > len(ortho) else "Lounge Grid"
        return slots, chairs, "Cocktail Table", strategy, 25.0

    if seating_style == "U-Shape":
        aw, ah, gap, chairs = 6.0, 2.5, 1.5, 3
        slots = []
        left_x = 1.5 + (6.5 if "Photo Booth" in selected else 0)
        right_x = W - 1.5 - (4.5 if "Food Counter" in selected else 0) - ah
        y_cursor = start_y
        while y_cursor + aw <= entry_y - ah - 2.0:
            c_left = {"x": round(left_x, 2), "y": round(y_cursor, 2), "w": ah, "h": aw, "rotation": 90}
            if _can_place(c_left, reserved, obstacles, W, L):
                slots.append(c_left)
            c_right = {"x": round(right_x, 2), "y": round(y_cursor, 2), "w": ah, "h": aw, "rotation": 90}
            if _can_place(c_right, reserved, obstacles, W, L):
                slots.append(c_right)
            y_cursor += aw + gap
        base_y = min(entry_y - ah - 1.5, y_cursor)
        x_cursor = left_x + ah + 1.0
        while x_cursor + aw <= right_x - 1.0:
            c_base = {"x": round(x_cursor, 2), "y": round(base_y, 2), "w": aw, "h": ah, "rotation": 0}
            if _can_place(c_base, reserved, obstacles, W, L):
                slots.append(c_base)
            x_cursor += aw + gap
        return slots, chairs, "U-Shape Table", "Perimeter U-Layout", 30.0

    # Theatre (realistic 1.6x1.6 ft banquet chair with 0.4 ft side gap & 1.4 ft row legroom)
    aw, ah, gap_x, gap_y, chairs = 1.6, 1.6, 0.4, 1.4, 1
    slots = _generate_grid_slots(aw, ah, gap_x, gap_y, start_y, entry_y - 1.0, W, L, reserved, obstacles, rotation=0)
    return slots, chairs, "Chair", "High-Density Rows", 6.0


@app.route("/api/auto-layout", methods=["POST"])
def auto_layout():
    data = get_json_data()
    L = max(10.0, float(data.get("length", 40)))
    W = max(10.0, float(data.get("width", 30)))
    guests = max(0, int(data.get("guests", 0)))
    selected = data.get("assets", [])
    seating_style = data.get("seating", "Theatre")
    obstacles = data.get("obstacles", [])

    # Fetch asset dimensions and rental costs from DB
    d = db()
    asset_map = {
        a.component_name: {"w": a.width, "l": a.length, "cost": a.base_rental_cost}
        for a in d.query(InventoryAsset).all()
    }
    d.close()

    blocks = []
    reserved = []  # zones that seating cannot overlap
    uid_counter = 1

    def next_id(prefix):
        nonlocal uid_counter
        val = f"{prefix}-{uid_counter}"
        uid_counter += 1
        return val

    # ─── 0. OBSTACLES / PILLARS ───
    for idx, obs in enumerate(obstacles):
        ob = {
            "id": next_id("obs"),
            "name": obs.get("name", f"Pillar #{idx + 1}"),
            "x": float(obs.get("x", 0)),
            "y": float(obs.get("y", 0)),
            "w": float(obs.get("w", 2)),
            "h": float(obs.get("h", 2)),
            "rotation": 0,
            "seats": 0,
            "cost": 0,
            "color": "#64748b",
            "type": "obstacle",
        }
        blocks.append(ob)

    # ─── 1. GRAND STAGE / MANDAP (Top Center) ───
    stage_h = 0.0
    if "Stage Deck" in selected or "Mandap / Altar" in selected:
        is_mandap = "Mandap / Altar" in selected and "Stage Deck" not in selected
        stage_w = min(W - 2.0, max(12.0, round(W * 0.50, 1)))
        stage_h = min(10.0, max(6.0, round(L * 0.18, 1)))
        stage_block = {
            "id": next_id("stage"),
            "name": "Mandap / Altar" if is_mandap else "Grand Stage",
            "x": round((W - stage_w) / 2, 2),
            "y": 0.5,
            "w": stage_w,
            "h": stage_h,
            "rotation": 0,
            "seats": 0,
            "cost": asset_map.get("Stage Deck", {}).get("cost", 800),
            "color": "#a78bfa",
            "type": "stage",
        }
        blocks.append(stage_block)
        reserved.append(stage_block)

    # Corner Auxiliary Zones near front (DJ Booth top-left, Cake/Pooja top-right)
    if "DJ Booth" in selected and W >= 22:
        dj_block = {
            "id": next_id("zone"), "name": "DJ Booth",
            "x": 0.5, "y": 0.5, "w": 5.0, "h": 4.0,
            "rotation": 0, "seats": 0, "cost": 500, "color": "#6366f1", "type": "zone",
        }
        if _can_place(dj_block, reserved, obstacles, W, L):
            blocks.append(dj_block)
            reserved.append(dj_block)

    if ("Cake / Gift Table" in selected or "Pooja Area" in selected) and W >= 22:
        label = "Pooja Area" if "Pooja Area" in selected else "Cake / Gift"
        top_r = {
            "id": next_id("zone"), "name": label,
            "x": round(W - 5.5, 2), "y": 0.5, "w": 5.0, "h": 3.5,
            "rotation": 0, "seats": 0, "cost": 300, "color": "#f59e0b", "type": "zone",
        }
        if _can_place(top_r, reserved, obstacles, W, L):
            blocks.append(top_r)
            reserved.append(top_r)

    start_y = (stage_h + 2.5) if stage_h > 0 else 1.5

    # ─── 2. DANCE FLOOR (Optional, right in front of Stage) ───
    if "Dance Floor" in selected and L >= 24:
        df_w = min(14.0, round(W * 0.35, 1))
        df_h = min(10.0, round(L * 0.20, 1))
        df_block = {
            "id": next_id("zone"),
            "name": "Dance Floor",
            "x": round((W - df_w) / 2, 2),
            "y": round(start_y, 2),
            "w": df_w,
            "h": df_h,
            "rotation": 0,
            "seats": 0,
            "cost": asset_map.get("Dance Floor", {}).get("cost", 900),
            "color": "#c084fc",
            "type": "zone",
        }
        blocks.append(df_block)
        reserved.append(df_block)
        start_y += df_h + 1.5

    # ─── 3. ENTRANCE / EXIT (Bottom Center) + REGISTRATION DESK ───
    entry_w = min(10.0, max(5.0, round(W * 0.20, 1)))
    entry_h = min(5.0, max(3.5, round(L * 0.08, 1)))
    entry_y = L - entry_h - 0.5
    entry_block = {
        "id": next_id("zone"),
        "name": "Entrance",
        "x": round((W - entry_w) / 2, 2),
        "y": round(entry_y, 2),
        "w": entry_w,
        "h": entry_h,
        "rotation": 0,
        "seats": 0,
        "cost": 0,
        "color": "#38bdf8",
        "type": "zone",
    }
    blocks.append(entry_block)
    reserved.append(entry_block)

    if "Registration Desk" in selected and W >= 24:
        reg_block = {
            "id": next_id("zone"), "name": "Registration",
            "x": 0.5, "y": round(L - 3.5, 2), "w": 6.0, "h": 3.0,
            "rotation": 0, "seats": 0, "cost": 250, "color": "#14b8a6", "type": "zone",
        }
        if _can_place(reg_block, reserved, obstacles, W, L):
            blocks.append(reg_block)
            reserved.append(reg_block)

    avail_h = max(0.0, entry_y - start_y - 1.5)

    # ─── 4. FOOD COUNTER & PHOTO BOOTH & KIDS ZONE (Edge-snapped) ───
    if "Food Counter" in selected and avail_h >= 6:
        fc_w = min(4.0, max(2.5, W * 0.12))
        fc_h = min(14.0, max(6.0, avail_h * 0.55))
        fc_block = {
            "id": next_id("zone"),
            "name": "Food",
            "x": round(W - fc_w - 0.5, 2),
            "y": round(start_y + (avail_h - fc_h) / 2, 2),
            "w": round(fc_w, 2),
            "h": round(fc_h, 2),
            "rotation": 0,
            "seats": 0,
            "cost": asset_map.get("Food Counter", {}).get("cost", 600),
            "color": "#fb923c",
            "type": "zone",
        }
        blocks.append(fc_block)
        reserved.append(fc_block)

    if "Photo Booth" in selected and avail_h >= 5:
        pb_w = min(6.0, max(3.5, W * 0.14))
        pb_h = min(6.0, avail_h * 0.45)
        pb_block = {
            "id": next_id("zone"),
            "name": "Photo",
            "x": 0.5,
            "y": round(start_y + (avail_h - pb_h) / 2, 2),
            "w": round(pb_w, 2),
            "h": round(pb_h, 2),
            "rotation": 0,
            "seats": 0,
            "cost": asset_map.get("Photo Booth", {}).get("cost", 400),
            "color": "#f472b6",
            "type": "zone",
        }
        blocks.append(pb_block)
        reserved.append(pb_block)

    if "Kids Play Zone" in selected and avail_h >= 12:
        kz_block = {
            "id": next_id("zone"), "name": "Kids Zone",
            "x": 0.5, "y": round(start_y, 2), "w": 7.0, "h": 6.0,
            "rotation": 0, "seats": 0, "cost": 450, "color": "#22d3ee", "type": "zone",
        }
        if _can_place(kz_block, reserved, obstacles, W, L):
            blocks.append(kz_block)
            reserved.append(kz_block)

    # ─── 5. CENTRAL AISLE (Except U-Shape which uses center presentation space) ───
    aisle_w = 0.0
    if seating_style != "U-Shape" and avail_h >= 4:
        aisle_w = min(6.0, max(3.5, round(W * 0.10, 1)))
        aisle_block = {
            "id": next_id("aisle"),
            "name": "Aisle",
            "x": round((W - aisle_w) / 2, 2),
            "y": round(start_y, 2),
            "w": aisle_w,
            "h": round(avail_h + 1.0, 2),
            "rotation": 0,
            "seats": 0,
            "cost": 0,
            "color": "#facc15",
            "type": "aisle",
        }
        blocks.append(aisle_block)
        reserved.append(aisle_block)

    # ─── 6. MULTI-STRATEGY SEATING PACKING SOLVER ───
    cost_lookup = {
        "Round Table": asset_map.get("Round Table", {}).get("cost", 150) + 8 * 15,
        "Dining": asset_map.get("Rectangular Table", {}).get("cost", 100) + 6 * 15,
        "Cocktail": asset_map.get("Cocktail Table", {}).get("cost", 80),
        "U-Shape": asset_map.get("Rectangular Table", {}).get("cost", 100) + 3 * 15,
        "Theatre": asset_map.get("Chair", {}).get("cost", 15),
    }
    unit_cost = cost_lookup.get(seating_style, 15)

    candidate_slots, chairs_per_unit, unit_label, strategy_used, func_sqft_per_unit = _solve_seating_slots(
        seating_style, start_y, entry_y, W, L, selected, reserved, obstacles
    )

    placed_units = 0
    chairs_total = 0
    max_cap = len(candidate_slots) * chairs_per_unit
    units_needed = -(-guests // chairs_per_unit) if guests > 0 else 0

    for i, slot in enumerate(candidate_slots[:units_needed]):
        placed_units += 1
        chairs_total += chairs_per_unit
        blocks.append({
            "id": next_id("seat"),
            "name": f"{unit_label} #{i + 1}",
            "x": slot["x"],
            "y": slot["y"],
            "w": slot["w"],
            "h": slot["h"],
            "rotation": slot["rotation"],
            "seats": chairs_per_unit,
            "cost": unit_cost,
            "color": "#38bdf8" if seating_style == "Round Table" else "#4ade80",
            "type": "furniture",
        })

    # Compute functional utilization (includes chair pull-out & service zones)
    zone_area = sum(b["w"] * b["h"] for b in blocks if b["type"] in ("stage", "zone", "obstacle"))
    functional_seating_area = placed_units * func_sqft_per_unit
    total_area = L * W
    functional_used = min(total_area, zone_area + functional_seating_area)
    utilization_pct = round((functional_used / total_area) * 100, 1) if total_area > 0 else 0.0
    total_rental_cost = sum(b.get("cost", 0) for b in blocks)

    # Comfort Score
    load_ratio = (guests / max_cap) if max_cap > 0 else 2.0
    if max_cap == 0 or guests > max_cap:
        comfort_level = "Overflow"
    elif load_ratio <= 0.75:
        comfort_level = "Optimal"
    elif load_ratio <= 0.92:
        comfort_level = "Cozy"
    else:
        comfort_level = "Tight"

    # Verified actionable recommendations if current style overflows
    recommendations = []
    recommendation_actions = []
    if guests > max_cap:
        for alt in ["Round Table", "Dining", "Cocktail", "Theatre"]:
            if alt == seating_style:
                continue
            alt_slots, alt_chairs, _, _, _ = _solve_seating_slots(
                alt, start_y, entry_y, W, L, selected, reserved, obstacles
            )
            alt_cap = len(alt_slots) * alt_chairs
            if alt_cap >= guests:
                label = f"Switch to {alt} (fits {alt_cap} guests)"
                recommendations.append(label)
                recommendation_actions.append({
                    "id": f"seating-{alt}",
                    "label": label,
                    "type": "seating",
                    "seating": alt,
                    "capacity": alt_cap,
                })

        # Also compute exact minimum venue expansion for the user's preferred seating style
        scale_guess = (guests / max(1, max_cap)) ** 0.5
        test_L = max(L + 4, round(L * scale_guess))
        test_W = max(W + 4, round(W * scale_guess))
        verified_cap = 0
        for _ in range(15):
            # Estimate stage/entry bounds at expanded size
            t_stage_h = min(10.0, max(6.0, round(test_L * 0.18, 1))) if ("Stage Deck" in selected or "Mandap / Altar" in selected) else 0.0
            t_start_y = (t_stage_h + 2.5) if t_stage_h > 0 else 1.5
            if "Dance Floor" in selected and test_L >= 24:
                t_start_y += min(10.0, round(test_L * 0.20, 1)) + 1.5
            t_entry_y = test_L - min(5.0, max(3.5, round(test_L * 0.08, 1))) - 0.5
            t_slots, t_chairs, _, _, _ = _solve_seating_slots(
                seating_style, t_start_y, t_entry_y, test_W, test_L, selected, [], []
            )
            verified_cap = len(t_slots) * t_chairs
            if verified_cap >= guests:
                break
            test_L += 4
            test_W += 3

        exp_label = f"Expand venue to {int(test_W)}×{int(test_L)} ft (fits {verified_cap} in {seating_style})"
        recommendations.append(exp_label)
        recommendation_actions.append({
            "id": "expand-venue",
            "label": exp_label,
            "type": "venue",
            "length": int(test_L),
            "width": int(test_W),
            "capacity": verified_cap,
        })

    layout = {
        "total_area": round(total_area, 2),
        "guests_requested": guests,
        "seating_style": seating_style,
        "strategy_used": strategy_used,
        "comfort_level": comfort_level,
        "recommendations": recommendations,
        "recommendation_actions": recommendation_actions,
        "blocks": blocks,
        "seating_grid": {
            "placed_units": placed_units,
            "chairs_total": chairs_total,
            "capacity": max_cap,
            "fits": guests <= max_cap,
            "overflow": max(0, guests - max_cap),
            "utilization_pct": utilization_pct,
        },
        "manifest": {
            "unit_label": unit_label,
            "units_placed": placed_units,
            "seats_per_unit": chairs_per_unit,
            "total_seats": chairs_total,
            "max_capacity": max_cap,
            "total_rental_cost": round(total_rental_cost, 2),
            "free_area_sqft": round(max(0.0, total_area - functional_used), 2),
        },
    }
    return jsonify(layout)


@app.route("/api/ecosystem-sync", methods=["POST"])
def ecosystem_sync():
    """Interconnects the live 2D/3D layout blocks with zones, seating, and dynamic budget."""
    data = get_json_data()
    L = max(10.0, float(data.get("length", 45)))
    W = max(10.0, float(data.get("width", 35)))
    total_area = L * W
    theme = data.get("theme", "Birthday")
    guests = max(0, int(data.get("guests", 0)))
    planned_budget = max(0.0, float(data.get("budget", 50000)))
    blocks = data.get("blocks") or []

    # 1. Actual area & cost breakdown from live 2D/3D blocks
    stage_area = sum(b["w"] * b["h"] for b in blocks if b.get("type") == "stage")
    aisle_area = sum(b["w"] * b["h"] for b in blocks if b.get("type") == "aisle")
    zone_area = sum(b["w"] * b["h"] for b in blocks if b.get("type") == "zone")
    seating_area = sum(b["w"] * b["h"] for b in blocks if b.get("type") == "furniture")
    obstacle_area = sum(b["w"] * b["h"] for b in blocks if b.get("type") == "obstacle")
    used_area = stage_area + aisle_area + zone_area + seating_area + obstacle_area
    free_area = max(0.0, total_area - used_area)

    seating_cost = sum(b.get("cost", 0) for b in blocks if b.get("type") == "furniture")
    stage_cost = sum(b.get("cost", 0) for b in blocks if b.get("type") == "stage")
    zone_cost = sum(b.get("cost", 0) for b in blocks if b.get("type") == "zone")
    total_seats = sum(b.get("seats", 0) for b in blocks)

    # 2. Decoration estimate from DB
    d = db()
    decos = d.query(DecorationItem).filter(DecorationItem.theme == theme).all()
    d.close()
    decor_cost = 0.0
    for it in decos:
        if it.cost_per_sqft > 0:
            decor_cost += it.cost_per_sqft * total_area
        else:
            qty = 1 if ("Backdrop" in it.item_name or "Arch" in it.item_name) else max(1, guests // 8)
            decor_cost += qty * 1500

    # 3. Dynamic Budget Split grounded in the designed 2D/3D plan
    food_est = max(guests * 250.0, zone_cost * 1.5)
    lighting_est = round(total_area * 2.5, 2)
    committed_total = seating_cost + stage_cost + decor_cost + food_est + lighting_est
    misc_est = round(max(0.0, planned_budget - committed_total), 2)

    base = max(1.0, planned_budget if planned_budget > 0 else committed_total)
    suggested_split = {
        "seating": round((seating_cost / base) * 100, 1),
        "stage": round((stage_cost / base) * 100, 1),
        "decoration": round((decor_cost / base) * 100, 1),
        "food": round((food_est / base) * 100, 1),
        "lighting": round((lighting_est / base) * 100, 1),
        "misc": round((misc_est / base) * 100, 1),
    }

    return jsonify({
        "total_area": round(total_area, 2),
        "total_seats": total_seats,
        "zones": {
            "stage": {"label": "Stage / Focal", "area": round(stage_area, 1), "percent": round((stage_area / total_area) * 100, 1)},
            "zones": {"label": "Service & Activity Zones", "area": round(zone_area, 1), "percent": round((zone_area / total_area) * 100, 1)},
            "aisle": {"label": "Aisles & Circulation", "area": round(aisle_area, 1), "percent": round((aisle_area / total_area) * 100, 1)},
            "seating": {"label": "Seating Footprint", "area": round(seating_area, 1), "percent": round((seating_area / total_area) * 100, 1)},
            "free": {"label": "Open / Walkway Space", "area": round(free_area, 1), "percent": round((free_area / total_area) * 100, 1)},
        },
        "budget_sync": {
            "planned_budget": round(planned_budget, 2),
            "committed_total": round(committed_total, 2),
            "within_budget": committed_total <= planned_budget,
            "variance": round(planned_budget - committed_total, 2),
            "amounts": {
                "seating": round(seating_cost, 2),
                "stage": round(stage_cost, 2),
                "decoration": round(decor_cost, 2),
                "food": round(food_est, 2),
                "lighting": round(lighting_est, 2),
                "misc": round(misc_est, 2),
            },
            "suggested_split": suggested_split,
        },
    })


def _svg_blueprint_uri(name: str, L: float, W: float, theme: str) -> str:
    accent = {"Wedding": "#f472b6", "Birthday": "#38bdf8", "Housewarming": "#fbbf24"}.get(theme, "#a78bfa")
    svg = (
        f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 140">'
        f'<rect width="240" height="140" fill="#0b1424" rx="8"/>'
        f'<rect x="14" y="14" width="212" height="112" fill="none" stroke="{accent}" stroke-width="2" stroke-dasharray="4 2"/>'
        f'<rect x="70" y="20" width="100" height="18" fill="{accent}" opacity="0.7" rx="3"/>'
        f'<circle cx="70" cy="68" r="12" fill="#38bdf8" opacity="0.65"/>'
        f'<circle cx="120" cy="68" r="12" fill="#38bdf8" opacity="0.65"/>'
        f'<circle cx="170" cy="68" r="12" fill="#38bdf8" opacity="0.65"/>'
        f'<circle cx="70" cy="100" r="12" fill="#38bdf8" opacity="0.65"/>'
        f'<circle cx="120" cy="100" r="12" fill="#38bdf8" opacity="0.65"/>'
        f'<circle cx="170" cy="100" r="12" fill="#38bdf8" opacity="0.65"/>'
        f'<text x="120" y="135" fill="#94a3b8" font-size="9" font-family="sans-serif" text-anchor="middle">'
        f'{W:.0f}ft x {L:.0f}ft - {name}</text></svg>'
    )
    return "data:image/svg+xml;utf8," + svg.replace("#", "%23")


@app.route("/api/decoration-styles", methods=["POST"])
def decoration_styles():
    data = get_json_data()
    L = float(data.get("length", 40))
    W = float(data.get("width", 30))
    theme = data.get("theme", "Birthday")
    guests = int(data.get("guests", 100))
    offset = int(data.get("offset", 0))
    limit = int(data.get("limit", 5))

    results = []
    for i in range(limit):
        idx = offset + i
        template = STYLE_TEMPLATES[idx % len(STYLE_TEMPLATES)]
        variant = idx // len(STYLE_TEMPLATES)

        display_name = template["name"]
        if variant > 0:
            display_name += f" (Style {variant + 1})"

        results.append({
            "id": f"{template['id']}-v{variant}",
            "name": display_name,
            "description": template["desc"],
            "image": template["img"],
            "blueprint": _svg_blueprint_uri(display_name, L, W, theme),
            "dimensions": {"length": L, "width": W, "guests": guests},
        })

    total_available = len(STYLE_TEMPLATES) * 4
    return jsonify({
        "styles": results,
        "theme": theme,
        "offset": offset,
        "limit": limit,
        "has_more": offset + limit < total_available,
        "next_offset": offset + limit,
    })


@app.route("/api/login", methods=["POST"])
def login():
    data = get_json_data()
    email = (data.get("email") or "").strip().lower()
    password = data.get("password") or ""

    if not re.match(r"^[^@\s]+@[^@\s]+\.[^@\s]+$", email):
        return jsonify({"error": "Please enter a valid email address."}), 400
    if not password:
        return jsonify({"error": "Password is required."}), 400

    d = db()
    user = d.query(User).filter(User.email == email).first()
    if not user:
        d.close()
        return jsonify({"error": "No account found with this email. Please sign up first."}), 401
    if not _check_password(password, user.password_hash):
        d.close()
        return jsonify({"error": "Incorrect password. Please try again."}), 401

    events = d.query(SavedEvent).filter(SavedEvent.user_id == user.id) \
             .order_by(SavedEvent.id.desc()).all()
    events_out = [{
        "id": e.id, "venue_name": e.venue_name,
        "length": e.length, "width": e.width,
        "theme": e.theme, "seating": e.seating,
        "budget": e.budget, "capacity": e.capacity,
        "guests": getattr(e, "guests", 0) or 0,
        "created_at": e.created_at,
    } for e in events]

    out = {
        "user": {
            "id": user.id,
            "email": user.email,
            "name": user.name,
            "role": getattr(user, "role", "user") or "user",
        },
        "saved_events": events_out,
    }
    d.close()
    return jsonify(out)


if __name__ == "__main__":
    app.run(debug=True, port=5000)
