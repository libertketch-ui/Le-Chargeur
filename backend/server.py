from fastapi import FastAPI, APIRouter, HTTPException, Depends, status
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
from pathlib import Path
from pydantic import BaseModel, Field
from typing import List, Optional
import uuid
from datetime import datetime, timedelta
import jwt
import hashlib
from bson import ObjectId
import qrcode
import io
import base64
from fastapi.encoders import jsonable_encoder

# Custom function to handle ObjectId serialization
def serialize_doc(doc):
    """Convert MongoDB document to JSON serializable format"""
    if doc is None:
        return None
    if isinstance(doc, list):
        return [serialize_doc(item) for item in doc]
    if isinstance(doc, dict):
        result = {}
        for key, value in doc.items():
            if isinstance(value, ObjectId):
                result[key] = str(value)
            elif isinstance(value, dict):
                result[key] = serialize_doc(value)
            elif isinstance(value, list):
                result[key] = serialize_doc(value)
            else:
                result[key] = value
        return result
    return doc

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# MongoDB connection
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

# Create the main app without a prefix
app = FastAPI(title="BusConnect Cameroun API")

# Create a router with the /api prefix
api_router = APIRouter(prefix="/api")

# JWT Configuration
JWT_SECRET = "your-secret-key-here-change-in-production"
JWT_ALGORITHM = "HS256"
security = HTTPBearer()

# Pydantic Models
class UserCreate(BaseModel):
    phone_number: str
    full_name: str
    password: str

class UserLogin(BaseModel):
    phone_number: str
    password: str

class User(BaseModel):
    id: str
    phone_number: str
    full_name: str
    created_at: datetime = Field(default_factory=datetime.utcnow)
    
class TransportCompany(BaseModel):
    id: str
    name: str
    phone: str
    email: str
    logo_url: Optional[str] = None
    
class Route(BaseModel):
    id: str
    company_id: str
    company_name: str
    origin: str
    destination: str
    departure_time: str
    arrival_time: str
    price: float
    available_seats: int
    total_seats: int
    bus_type: str
    amenities: List[str] = []
    
class RouteCreate(BaseModel):
    company_id: str
    origin: str
    destination: str
    departure_time: str
    arrival_time: str
    price: float
    total_seats: int
    bus_type: str
    amenities: List[str] = []

class BookingCreate(BaseModel):
    route_id: str
    passenger_name: str
    passenger_phone: str
    number_of_seats: int = 1
    
class Booking(BaseModel):
    id: str
    user_id: str
    route_id: str
    passenger_name: str
    passenger_phone: str
    number_of_seats: int
    total_price: float
    booking_date: datetime = Field(default_factory=datetime.utcnow)
    status: str = "confirmed"
    qr_code: str
    booking_reference: str

class PaymentCreate(BaseModel):
    booking_id: str
    payment_method: str  # "orange_money", "mtn_money", "card"
    phone_number: Optional[str] = None
    amount: float

# Helper Functions
def create_access_token(data: dict):
    to_encode = data.copy()
    expire = datetime.utcnow() + timedelta(hours=24)
    to_encode.update({"exp": expire})
    encoded_jwt = jwt.encode(to_encode, JWT_SECRET, algorithm=JWT_ALGORITHM)
    return encoded_jwt

def hash_password(password: str) -> str:
    return hashlib.sha256(password.encode()).hexdigest()

def verify_token(credentials: HTTPAuthorizationCredentials = Depends(security)):
    try:
        payload = jwt.decode(credentials.credentials, JWT_SECRET, algorithms=[JWT_ALGORITHM])
        user_id: str = payload.get("sub")
        if user_id is None:
            raise HTTPException(status_code=401, detail="Invalid token")
        return user_id
    except jwt.PyJWTError:
        raise HTTPException(status_code=401, detail="Invalid token")

def generate_qr_code(data: str) -> str:
    qr = qrcode.QRCode(version=1, box_size=10, border=5)
    qr.add_data(data)
    qr.make(fit=True)
    
    img = qr.make_image(fill_color="black", back_color="white")
    buffer = io.BytesIO()
    img.save(buffer, format='PNG')
    img_str = base64.b64encode(buffer.getvalue()).decode()
    return f"data:image/png;base64,{img_str}"

# Authentication Routes
@api_router.post("/auth/register")
async def register_user(user_data: UserCreate):
    # Check if user exists
    existing_user = await db.users.find_one({"phone_number": user_data.phone_number})
    if existing_user:
        raise HTTPException(status_code=400, detail="Numéro de téléphone déjà utilisé")
    
    # Create user
    user_id = str(uuid.uuid4())
    hashed_password = hash_password(user_data.password)
    
    user_doc = {
        "id": user_id,
        "phone_number": user_data.phone_number,
        "full_name": user_data.full_name,
        "password": hashed_password,
        "created_at": datetime.utcnow()
    }
    
    await db.users.insert_one(user_doc)
    
    # Create access token
    access_token = create_access_token({"sub": user_id})
    
    return {
        "access_token": access_token,
        "token_type": "bearer",
        "user": {
            "id": user_id,
            "phone_number": user_data.phone_number,
            "full_name": user_data.full_name
        }
    }

@api_router.post("/auth/login")
async def login_user(user_data: UserLogin):
    # Find user
    user = await db.users.find_one({"phone_number": user_data.phone_number})
    if not user:
        raise HTTPException(status_code=400, detail="Utilisateur non trouvé")
    
    # Verify password
    hashed_password = hash_password(user_data.password)
    if user["password"] != hashed_password:
        raise HTTPException(status_code=400, detail="Mot de passe incorrect")
    
    # Create access token
    access_token = create_access_token({"sub": user["id"]})
    
    return {
        "access_token": access_token,
        "token_type": "bearer",
        "user": {
            "id": user["id"],
            "phone_number": user["phone_number"],
            "full_name": user["full_name"]
        }
    }

# Routes Management
@api_router.get("/routes/search")
async def search_routes(origin: str, destination: str, date: Optional[str] = None):
    query = {
        "origin": {"$regex": origin, "$options": "i"},
        "destination": {"$regex": destination, "$options": "i"}
    }
    
    routes = await db.routes.find(query).to_list(100)
    
    # Convert ObjectId to string and format response
    formatted_routes = []
    for route in routes:
        route["id"] = str(route["_id"])
        route.pop("_id", None)
        formatted_routes.append(route)
    
    return formatted_routes

@api_router.get("/routes")
async def get_all_routes():
    routes = await db.routes.find().to_list(100)
    formatted_routes = []
    for route in routes:
        route["id"] = str(route["_id"])
        route.pop("_id", None)
        formatted_routes.append(route)
    return formatted_routes

@api_router.post("/routes")
async def create_route(route_data: RouteCreate):
    # Get company info
    company = await db.companies.find_one({"id": route_data.company_id})
    if not company:
        raise HTTPException(status_code=404, detail="Compagnie non trouvée")
    
    route_id = str(uuid.uuid4())
    route_doc = {
        "id": route_id,
        "company_id": route_data.company_id,
        "company_name": company["name"],
        "origin": route_data.origin,
        "destination": route_data.destination,
        "departure_time": route_data.departure_time,
        "arrival_time": route_data.arrival_time,
        "price": route_data.price,
        "available_seats": route_data.total_seats,
        "total_seats": route_data.total_seats,
        "bus_type": route_data.bus_type,
        "amenities": route_data.amenities,
        "created_at": datetime.utcnow()
    }
    
    await db.routes.insert_one(route_doc)
    # Remove _id field and return serialized document
    route_doc.pop("_id", None)
    return serialize_doc(route_doc)

# Booking Management
@api_router.post("/bookings")
async def create_booking(booking_data: BookingCreate, user_id: str = Depends(verify_token)):
    # Get route details - try both id field and _id field for compatibility
    route = await db.routes.find_one({"id": booking_data.route_id})
    if not route:
        # Try searching by _id if ObjectId format
        try:
            route = await db.routes.find_one({"_id": ObjectId(booking_data.route_id)})
        except:
            pass
    if not route:
        raise HTTPException(status_code=404, detail="Trajet non trouvé")
    
    # Check seat availability
    if route["available_seats"] < booking_data.number_of_seats:
        raise HTTPException(status_code=400, detail="Pas assez de places disponibles")
    
    # Create booking
    booking_id = str(uuid.uuid4())
    booking_reference = f"BC{booking_id[:8].upper()}"
    total_price = route["price"] * booking_data.number_of_seats
    
    # Generate QR code
    qr_data = f"BusConnect-{booking_reference}-{booking_data.passenger_name}-{route['origin']}-{route['destination']}"
    qr_code = generate_qr_code(qr_data)
    
    booking_doc = {
        "id": booking_id,
        "user_id": user_id,
        "route_id": booking_data.route_id,
        "passenger_name": booking_data.passenger_name,
        "passenger_phone": booking_data.passenger_phone,
        "number_of_seats": booking_data.number_of_seats,
        "total_price": total_price,
        "booking_date": datetime.utcnow(),
        "status": "confirmed",
        "qr_code": qr_code,
        "booking_reference": booking_reference,
        "route_details": {
            "origin": route["origin"],
            "destination": route["destination"],
            "departure_time": route["departure_time"],
            "company_name": route["company_name"]
        }
    }
    
    await db.bookings.insert_one(booking_doc)
    
    # Update available seats
    await db.routes.update_one(
        {"id": booking_data.route_id},
        {"$inc": {"available_seats": -booking_data.number_of_seats}}
    )
    
    return booking_doc

@api_router.get("/bookings")
async def get_user_bookings(user_id: str = Depends(verify_token)):
    bookings = await db.bookings.find({"user_id": user_id}).to_list(100)
    formatted_bookings = []
    for booking in bookings:
        booking.pop("_id", None)
        formatted_bookings.append(booking)
    return formatted_bookings

# Payment Routes (Mock for MVP)
@api_router.post("/payments")
async def process_payment(payment_data: PaymentCreate, user_id: str = Depends(verify_token)):
    # Mock payment processing
    payment_id = str(uuid.uuid4())
    
    # Update booking payment status
    await db.bookings.update_one(
        {"id": payment_data.booking_id, "user_id": user_id},
        {"$set": {"payment_status": "paid", "payment_id": payment_id, "payment_method": payment_data.payment_method}}
    )
    
    return {
        "payment_id": payment_id,
        "status": "success",
        "message": f"Paiement de {payment_data.amount} FCFA effectué avec succès via {payment_data.payment_method}"
    }

# Company Routes
@api_router.get("/companies")
async def get_companies():
    companies = await db.companies.find().to_list(100)
    formatted_companies = []
    for company in companies:
        company.pop("_id", None)
        formatted_companies.append(company)
    return formatted_companies

@api_router.post("/companies")
async def create_company(name: str, phone: str, email: str):
    company_id = str(uuid.uuid4())
    company_doc = {
        "id": company_id,
        "name": name,
        "phone": phone,
        "email": email,
        "created_at": datetime.utcnow()
    }
    
    await db.companies.insert_one(company_doc)
    # Remove _id field and return serialized document
    company_doc.pop("_id", None)
    return serialize_doc(company_doc)

# Initialize sample data
@api_router.post("/init-data")
async def initialize_sample_data():
    # Create sample companies
    companies = [
        {"id": str(uuid.uuid4()), "name": "Express Voyages", "phone": "677000001", "email": "contact@express.cm"},
        {"id": str(uuid.uuid4()), "name": "Touristique Express", "phone": "677000002", "email": "info@touristique.cm"},
        {"id": str(uuid.uuid4()), "name": "Binam Voyages", "phone": "677000003", "email": "binam@voyages.cm"}
    ]
    
    for company in companies:
        existing = await db.companies.find_one({"name": company["name"]})
        if not existing:
            company["created_at"] = datetime.utcnow()
            await db.companies.insert_one(company)
    
    # Create sample routes
    sample_routes = [
        {
            "id": str(uuid.uuid4()),
            "company_id": companies[0]["id"],
            "company_name": companies[0]["name"],
            "origin": "Yaoundé",
            "destination": "Douala", 
            "departure_time": "08:00",
            "arrival_time": "12:00",
            "price": 4500,
            "available_seats": 45,
            "total_seats": 50,
            "bus_type": "VIP",
            "amenities": ["Climatisation", "WiFi", "Toilettes"]
        },
        {
            "id": str(uuid.uuid4()),
            "company_id": companies[1]["id"],
            "company_name": companies[1]["name"],
            "origin": "Douala",
            "destination": "Bafoussam",
            "departure_time": "15:00",
            "arrival_time": "19:00",
            "price": 3500,
            "available_seats": 30,
            "total_seats": 35,
            "bus_type": "Standard",
            "amenities": ["Climatisation"]
        },
        {
            "id": str(uuid.uuid4()),
            "company_id": companies[2]["id"],
            "company_name": companies[2]["name"],
            "origin": "Yaoundé",
            "destination": "Bertoua",
            "departure_time": "06:30",
            "arrival_time": "12:30",
            "price": 5000,
            "available_seats": 25,
            "total_seats": 30,
            "bus_type": "VIP",
            "amenities": ["Climatisation", "WiFi", "Collation"]
        }
    ]
    
    for route in sample_routes:
        existing = await db.routes.find_one({"origin": route["origin"], "destination": route["destination"], "departure_time": route["departure_time"]})
        if not existing:
            route["created_at"] = datetime.utcnow()
            await db.routes.insert_one(route)
    
    return {"message": "Données d'exemple créées avec succès"}

# Include the router in the main app
app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()