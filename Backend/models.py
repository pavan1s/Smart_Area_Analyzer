from sqlalchemy import Column, Integer, String, Float, Text
from database import Base


class EventRule(Base):
    __tablename__ = "event_rules"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(100), unique=True, nullable=False)
    category = Column(String(50), nullable=False)  # Family / Corporate
    min_area = Column(Float, nullable=False)
    base_cost_factor = Column(Float, default=1.0)


class SeatingProfile(Base):
    __tablename__ = "seating_profiles"

    id = Column(Integer, primary_key=True)
    name = Column(String(50), unique=True, nullable=False)
    sqft_per_person = Column(Float, nullable=False)  # footprint per guest
    description = Column(String(255))


class InventoryAsset(Base):
    __tablename__ = "inventory_assets"

    id = Column(Integer, primary_key=True)
    component_name = Column(String(100), nullable=False)
    length = Column(Float, nullable=False)
    width = Column(Float, nullable=False)
    base_rental_cost = Column(Float, nullable=False)


class DecorationItem(Base):
    __tablename__ = "decoration_items"

    id = Column(Integer, primary_key=True)
    theme = Column(String(50), nullable=False)  # Birthday / Wedding / Housewarming
    item_name = Column(String(100), nullable=False)
    cost_per_sqft = Column(Float, default=0.0)


class SavedEvent(Base):
    __tablename__ = "saved_events"
    id = Column(Integer, primary_key=True)
    user_id = Column(Integer, index=True)
    venue_name = Column(String(100), default="Untitled")
    length = Column(Float, nullable=False)
    width = Column(Float, nullable=False)
    theme = Column(String(50), nullable=False)
    seating = Column(String(50), nullable=False)
    budget = Column(Float, nullable=False)
    capacity = Column(Integer, nullable=False)
    guests = Column(Integer, default=0)
    layout_json = Column(Text, default="")
    created_at = Column(String(50))
    
class User(Base):
    __tablename__ = "users"

    id = Column(Integer, primary_key=True)
    email = Column(String(120), unique=True, nullable=False, index=True)
    name = Column(String(80), nullable=False)
    password_hash = Column(String(255), nullable=False)
    role = Column(String(20), default="user")
    created_at = Column(String(50))