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
import random
import string
from enum import Enum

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

# User Types
class UserType(str, Enum):
    CLIENT = "client"
    AGENCY = "agency"
    INDIVIDUAL_TRANSPORTER = "individual_transporter"
    OCCASIONAL_TRANSPORTER = "occasional_transporter"

class AccountStatus(str, Enum):
    PENDING_VERIFICATION = "pending_verification"
    PENDING_APPROVAL = "pending_approval"
    ACTIVE = "active"
    REJECTED = "rejected"
    SUSPENDED = "suspended"

# Extended Pydantic Models
class UserCreateExtended(BaseModel):
    user_type: UserType
    full_name: str
    phone_number: str
    email: Optional[str] = None
    password: str
    verification_method: str  # "sms" or "email"
    
    # For transporters
    company_name: Optional[str] = None
    transport_license: Optional[str] = None  # Base64 image
    driving_license: Optional[str] = None    # Base64 image
    vehicle_photos: List[str] = []          # List of base64 images
    vehicle_details: Optional[str] = None

class VerificationCode(BaseModel):
    user_id: str
    verification_code: str

class ResendCode(BaseModel):
    user_id: str
    method: str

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
    user_type: str = "client"
    account_status: str = "active"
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

def generate_verification_code() -> str:
    return ''.join(random.choices(string.digits, k=6))

async def send_sms_code(phone_number: str, code: str) -> bool:
    """Simulate SMS sending - replace with real SMS service"""
    print(f"SMS to {phone_number}: Votre code BusConnect: {code}")
    return True

async def send_email_code(email: str, code: str) -> bool:
    """Simulate email sending - replace with real email service"""  
    print(f"Email to {email}: Votre code de vérification BusConnect: {code}")
    return True

# Enhanced Authentication Routes
@api_router.post("/auth/register-extended")
async def register_user_extended(user_data: UserCreateExtended):
    # Check if user exists
    existing_user = await db.users.find_one({"phone_number": user_data.phone_number})
    if existing_user:
        raise HTTPException(status_code=400, detail="Numéro de téléphone déjà utilisé")
    
    # Create user
    user_id = str(uuid.uuid4())
    hashed_password = hash_password(user_data.password)
    verification_code = generate_verification_code()
    
    # Determine account status and requirements
    account_status = AccountStatus.ACTIVE
    requires_verification = False
    requires_admin_approval = False
    
    if user_data.user_type == UserType.CLIENT:
        # Clients need verification by SMS/email
        account_status = AccountStatus.PENDING_VERIFICATION
        requires_verification = True
    else:
        # Transporters need admin approval
        account_status = AccountStatus.PENDING_APPROVAL  
        requires_admin_approval = True
    
    user_doc = {
        "id": user_id,
        "user_type": user_data.user_type,
        "phone_number": user_data.phone_number,
        "email": user_data.email,
        "full_name": user_data.full_name,
        "password": hashed_password,
        "account_status": account_status,
        "verification_code": verification_code,
        "verification_method": user_data.verification_method,
        "created_at": datetime.utcnow(),
        
        # Transporter specific fields
        "company_name": user_data.company_name,
        "transport_license": user_data.transport_license,
        "driving_license": user_data.driving_license,
        "vehicle_photos": user_data.vehicle_photos,
        "vehicle_details": user_data.vehicle_details,
    }
    
    await db.users.insert_one(user_doc)
    
    # Send verification code for clients
    if requires_verification:
        if user_data.verification_method == "sms":
            await send_sms_code(user_data.phone_number, verification_code)
        else:
            await send_email_code(user_data.email, verification_code)
    
    response_data = {
        "user_id": user_id,
        "requires_verification": requires_verification,
        "requires_admin_approval": requires_admin_approval,
    }
    
    # If no verification needed, return token directly
    if not requires_verification and not requires_admin_approval:
        access_token = create_access_token({"sub": user_id})
        response_data.update({
            "access_token": access_token,
            "token_type": "bearer",
            "user": {
                "id": user_id,
                "phone_number": user_data.phone_number,
                "full_name": user_data.full_name,
                "user_type": user_data.user_type,
                "account_status": account_status
            }
        })
    
    return response_data

@api_router.post("/auth/verify-code")
async def verify_code(verification_data: VerificationCode):
    user = await db.users.find_one({"id": verification_data.user_id})
    if not user:
        raise HTTPException(status_code=404, detail="Utilisateur non trouvé")
    
    if user["verification_code"] != verification_data.verification_code:
        raise HTTPException(status_code=400, detail="Code de vérification invalide")
    
    # Update user status to active
    await db.users.update_one(
        {"id": verification_data.user_id},
        {"$set": {"account_status": AccountStatus.ACTIVE}, "$unset": {"verification_code": ""}}
    )
    
    # Create access token
    access_token = create_access_token({"sub": verification_data.user_id})
    
    return {
        "access_token": access_token,
        "token_type": "bearer",
        "user": {
            "id": user["id"],
            "phone_number": user["phone_number"],
            "full_name": user["full_name"],
            "user_type": user["user_type"],
            "account_status": AccountStatus.ACTIVE
        }
    }

@api_router.post("/auth/resend-code")
async def resend_verification_code(resend_data: ResendCode):
    user = await db.users.find_one({"id": resend_data.user_id})
    if not user:
        raise HTTPException(status_code=404, detail="Utilisateur non trouvé")
    
    # Generate new code
    new_code = generate_verification_code()
    await db.users.update_one(
        {"id": resend_data.user_id},
        {"$set": {"verification_code": new_code}}
    )
    
    # Send code
    if resend_data.method == "sms":
        await send_sms_code(user["phone_number"], new_code)
    else:
        await send_email_code(user["email"], new_code)
    
    return {"message": "Code de vérification renvoyé"}

# Original Authentication Routes (for backward compatibility)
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
        "user_type": "client",
        "account_status": "active",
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
    
    # Check account status
    account_status = user.get("account_status", "active")
    if account_status == "pending_verification":
        raise HTTPException(status_code=400, detail="Compte en attente de vérification")
    elif account_status == "pending_approval":
        raise HTTPException(status_code=400, detail="Compte en attente d'approbation")
    elif account_status == "rejected":
        raise HTTPException(status_code=400, detail="Compte rejeté")
    elif account_status == "suspended":
        raise HTTPException(status_code=400, detail="Compte suspendu")
    
    # Create access token
    access_token = create_access_token({"sub": user["id"]})
    
    return {
        "access_token": access_token,
        "token_type": "bearer",
        "user": {
            "id": user["id"],
            "phone_number": user["phone_number"],
            "full_name": user["full_name"],
            "user_type": user.get("user_type", "client"),
            "account_status": account_status
        }
    }

# Admin Routes for managing transporter applications
@api_router.get("/admin/pending-approvals")
async def get_pending_approvals():
    """Get all users pending approval"""
    pending_users = await db.users.find({
        "account_status": AccountStatus.PENDING_APPROVAL
    }).to_list(100)
    
    formatted_users = []
    for user in pending_users:
        user.pop("_id", None)
        user.pop("password", None)  # Don't send passwords
        formatted_users.append(serialize_doc(user))
    
    return formatted_users

@api_router.post("/admin/approve-user/{user_id}")
async def approve_user(user_id: str):
    """Approve a transporter application"""
    result = await db.users.update_one(
        {"id": user_id, "account_status": AccountStatus.PENDING_APPROVAL},
        {"$set": {"account_status": AccountStatus.ACTIVE, "approved_at": datetime.utcnow()}}
    )
    
    if result.modified_count == 0:
        raise HTTPException(status_code=404, detail="Utilisateur non trouvé ou déjà traité")
    
    return {"message": "Utilisateur approuvé avec succès"}

@api_router.post("/admin/reject-user/{user_id}")
async def reject_user(user_id: str, reason: str = "Documents insuffisants"):
    """Reject a transporter application"""
    result = await db.users.update_one(
        {"id": user_id, "account_status": AccountStatus.PENDING_APPROVAL},
        {"$set": {
            "account_status": AccountStatus.REJECTED,
            "rejection_reason": reason,
            "rejected_at": datetime.utcnow()
        }}
    )
    
    if result.modified_count == 0:
        raise HTTPException(status_code=404, detail="Utilisateur non trouvé ou déjà traité")
    
    return {"message": "Utilisateur rejeté"}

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

# Live Tracking Routes
@api_router.get("/track/{booking_reference}")
async def track_live_booking(booking_reference: str):
    # Get booking details
    booking = await db.bookings.find_one({"booking_reference": booking_reference})
    if not booking:
        raise HTTPException(status_code=404, detail="Réservation non trouvée")
    
    # Simulate live tracking data (replace with real GPS/tracking service)
    import random
    
    # Random status for simulation
    statuses = ['on_time', 'delayed', 'boarding', 'departed', 'arrived']
    current_status = random.choice(statuses)
    
    # Mock tracking data
    tracking_data = {
        "booking_reference": booking_reference,
        "route_details": booking.get("route_details", {}),
        "live_status": current_status,
        "current_location": "En route vers " + booking["route_details"]["destination"] if current_status == "departed" else None,
        "estimated_arrival": booking["route_details"]["departure_time"] if current_status == "on_time" else None,
        "delay_minutes": random.randint(5, 30) if current_status == "delayed" else None,
        "next_stops": ["Arrêt Central", "Gare Routière"] if current_status in ["departed", "boarding"] else [],
        "distance_remaining": random.randint(50, 200) if current_status == "departed" else None,
    }
    
    return tracking_data

# Enhanced booking endpoint to include tracking setup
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
        },
        # Enhanced tracking fields
        "live_tracking_enabled": True,
        "tracking_status": "pending",
        "last_updated": datetime.utcnow()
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
        {"id": str(uuid.uuid4()), "name": "Binam Voyages", "phone": "677000003", "email": "binam@voyages.cm"},
        {"id": str(uuid.uuid4()), "name": "Guarantee Express", "phone": "677000004", "email": "contact@guarantee.cm"},
        {"id": str(uuid.uuid4()), "name": "Central Voyages", "phone": "677000005", "email": "info@central.cm"},
        {"id": str(uuid.uuid4()), "name": "Musango Transport", "phone": "677000006", "email": "musango@transport.cm"},
        {"id": str(uuid.uuid4()), "name": "Finexs Cameroun", "phone": "677000007", "email": "finexs@cm.com"},
        {"id": str(uuid.uuid4()), "name": "Bamenda Express", "phone": "677000008", "email": "bamenda@express.cm"}
    ]
    
    for company in companies:
        existing = await db.companies.find_one({"name": company["name"]})
        if not existing:
            company["created_at"] = datetime.utcnow()
            await db.companies.insert_one(company)
    
    # Extended routes covering all major Cameroonian cities
    extended_routes = [
        # Routes Centre - Littoral
        {"company_idx": 0, "origin": "Yaoundé", "destination": "Douala", "departure": "08:00", "arrival": "12:00", "price": 4500, "type": "VIP"},
        {"company_idx": 1, "origin": "Douala", "destination": "Yaoundé", "departure": "14:00", "arrival": "18:00", "price": 4500, "type": "VIP"},
        {"company_idx": 2, "origin": "Yaoundé", "destination": "Édéa", "departure": "09:00", "arrival": "12:00", "price": 3000, "type": "Standard"},
        {"company_idx": 0, "origin": "Douala", "destination": "Nkongsamba", "departure": "07:30", "arrival": "09:30", "price": 2000, "type": "Standard"},
        
        # Routes Centre - Est  
        {"company_idx": 2, "origin": "Yaoundé", "destination": "Bertoua", "departure": "06:30", "arrival": "12:30", "price": 5000, "type": "VIP"},
        {"company_idx": 3, "origin": "Bertoua", "destination": "Yaoundé", "departure": "13:00", "arrival": "19:00", "price": 5000, "type": "VIP"},
        {"company_idx": 1, "origin": "Yaoundé", "destination": "Abong-Mbang", "departure": "08:00", "arrival": "13:00", "price": 4000, "type": "Standard"},
        {"company_idx": 2, "origin": "Bertoua", "destination": "Batouri", "departure": "10:00", "arrival": "13:00", "price": 3000, "type": "Standard"},
        
        # Routes Ouest
        {"company_idx": 1, "origin": "Douala", "destination": "Bafoussam", "departure": "15:00", "arrival": "19:00", "price": 3500, "type": "Standard"},
        {"company_idx": 4, "origin": "Bafoussam", "destination": "Douala", "departure": "06:00", "arrival": "10:00", "price": 3500, "type": "Standard"},
        {"company_idx": 3, "origin": "Yaoundé", "destination": "Bafoussam", "departure": "07:00", "arrival": "12:00", "price": 4000, "type": "VIP"},
        {"company_idx": 0, "origin": "Bafoussam", "destination": "Dschang", "departure": "14:00", "arrival": "15:30", "price": 1500, "type": "Standard"},
        {"company_idx": 2, "origin": "Dschang", "destination": "Mbouda", "departure": "08:00", "arrival": "09:30", "price": 1200, "type": "Standard"},
        {"company_idx": 1, "origin": "Bafoussam", "destination": "Foumban", "departure": "09:00", "arrival": "11:00", "price": 2000, "type": "Standard"},
        
        # Routes Nord-Ouest
        {"company_idx": 7, "origin": "Douala", "destination": "Bamenda", "departure": "06:00", "arrival": "12:00", "price": 4000, "type": "VIP"},
        {"company_idx": 4, "origin": "Bamenda", "destination": "Douala", "departure": "13:00", "arrival": "19:00", "price": 4000, "type": "VIP"},
        {"company_idx": 7, "origin": "Yaoundé", "destination": "Bamenda", "departure": "05:30", "arrival": "12:30", "price": 5500, "type": "VIP"},
        {"company_idx": 3, "origin": "Bamenda", "destination": "Kumbo", "departure": "08:00", "arrival": "10:00", "price": 1800, "type": "Standard"},
        {"company_idx": 7, "origin": "Bamenda", "destination": "Wum", "departure": "11:00", "arrival": "13:30", "price": 2200, "type": "Standard"},
        
        # Routes Nord et Extrême-Nord
        {"company_idx": 4, "origin": "Yaoundé", "destination": "Garoua", "departure": "17:00", "arrival": "07:00", "price": 8500, "type": "Couchettes"},
        {"company_idx": 5, "origin": "Garoua", "destination": "Yaoundé", "departure": "18:00", "arrival": "08:00", "price": 8500, "type": "Couchettes"},
        {"company_idx": 3, "origin": "Garoua", "destination": "Maroua", "departure": "08:00", "arrival": "12:00", "price": 3000, "type": "VIP"},
        {"company_idx": 4, "origin": "Maroua", "destination": "Garoua", "departure": "14:00", "arrival": "18:00", "price": 3000, "type": "VIP"},
        {"company_idx": 5, "origin": "Ngaoundéré", "destination": "Garoua", "departure": "10:00", "arrival": "15:00", "price": 4000, "type": "Standard"},
        {"company_idx": 6, "origin": "Maroua", "destination": "Kousséri", "departure": "07:00", "arrival": "10:00", "price": 2500, "type": "Standard"},
        
        # Routes Sud
        {"company_idx": 1, "origin": "Yaoundé", "destination": "Ebolowa", "departure": "10:00", "arrival": "13:00", "price": 3000, "type": "Standard"},
        {"company_idx": 2, "origin": "Ebolowa", "destination": "Yaoundé", "departure": "06:00", "arrival": "09:00", "price": 3000, "type": "Standard"},
        {"company_idx": 0, "origin": "Douala", "destination": "Kribi", "departure": "08:00", "arrival": "11:00", "price": 3500, "type": "VIP"},
        {"company_idx": 3, "origin": "Kribi", "destination": "Douala", "departure": "15:00", "arrival": "18:00", "price": 3500, "type": "VIP"},
        {"company_idx": 1, "origin": "Ebolowa", "destination": "Sangmélima", "departure": "09:00", "arrival": "11:30", "price": 2000, "type": "Standard"},
        
        # Routes Sud-Ouest
        {"company_idx": 2, "origin": "Douala", "destination": "Buéa", "departure": "07:00", "arrival": "08:30", "price": 2000, "type": "Standard"},
        {"company_idx": 0, "origin": "Buéa", "destination": "Douala", "departure": "17:00", "arrival": "18:30", "price": 2000, "type": "Standard"},
        {"company_idx": 1, "origin": "Douala", "destination": "Limbé", "departure": "08:30", "arrival": "10:00", "price": 2200, "type": "Standard"},
        {"company_idx": 3, "origin": "Douala", "destination": "Kumba", "departure": "12:00", "arrival": "15:00", "price": 2800, "type": "Standard"},
        {"company_idx": 2, "origin": "Kumba", "destination": "Mamfé", "departure": "09:00", "arrival": "12:00", "price": 2500, "type": "Standard"},
        
        # Routes interrégionales supplémentaires
        {"company_idx": 4, "origin": "Bafoussam", "destination": "Bamenda", "departure": "11:00", "arrival": "13:30", "price": 2200, "type": "Standard"},
        {"company_idx": 5, "origin": "Bertoua", "destination": "Ngaoundéré", "departure": "05:00", "arrival": "12:00", "price": 5500, "type": "VIP"},
        {"company_idx": 6, "origin": "Ebolowa", "destination": "Kribi", "departure": "08:00", "arrival": "11:30", "price": 3000, "type": "Standard"},
    ]
    
    # Convert routes with proper data
    sample_routes = []
    for route_data in extended_routes:
        amenities = ["Climatisation"]
        if route_data["type"] == "VIP":
            amenities.extend(["WiFi", "Toilettes", "Collation"])
        elif route_data["type"] == "Couchettes":
            amenities.extend(["Couchettes", "WiFi", "Toilettes", "Repas"])
        
        route = {
            "id": str(uuid.uuid4()),
            "company_id": companies[route_data["company_idx"]]["id"],
            "company_name": companies[route_data["company_idx"]]["name"],
            "origin": route_data["origin"],
            "destination": route_data["destination"],
            "departure_time": route_data["departure"],
            "arrival_time": route_data["arrival"],
            "price": route_data["price"],
            "available_seats": 35 if route_data["type"] == "Standard" else 25,
            "total_seats": 40 if route_data["type"] == "Standard" else 30,
            "bus_type": route_data["type"],
            "amenities": amenities,
            "created_at": datetime.utcnow()
        }
        sample_routes.append(route)
    
    # Insert routes
    for route in sample_routes:
        existing = await db.routes.find_one({
            "origin": route["origin"], 
            "destination": route["destination"], 
            "departure_time": route["departure_time"],
            "company_name": route["company_name"]
        })
        if not existing:
            await db.routes.insert_one(route)
    
    return {
        "message": f"Données d'exemple créées avec succès: {len(companies)} compagnies et {len(sample_routes)} trajets"
    }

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