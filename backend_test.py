#!/usr/bin/env python3
"""
BusConnect Cameroun API Testing Suite
Tests all API endpoints as requested in the review.
"""

import requests
import json
import sys
from datetime import datetime

# Configuration
BASE_URL = "https://ticketcam.preview.emergentagent.com/api"
HEADERS = {"Content-Type": "application/json"}

class BusConnectAPITester:
    def __init__(self):
        self.base_url = BASE_URL
        self.headers = HEADERS.copy()
        self.auth_token = None
        self.test_user_data = {
            "phone_number": "677123456",
            "full_name": "Jean Dupont",
            "password": "motdepasse123"
        }
        self.test_results = []
        self.company_id = None
        self.route_id = None
        self.booking_id = None
        
    def log_test(self, test_name, success, details="", response_data=None):
        """Log test results"""
        status = "✅ PASS" if success else "❌ FAIL"
        print(f"{status} {test_name}")
        if details:
            print(f"   Details: {details}")
        if response_data and not success:
            print(f"   Response: {response_data}")
        print()
        
        self.test_results.append({
            "test": test_name,
            "success": success,
            "details": details,
            "timestamp": datetime.now().isoformat()
        })
    
    def test_init_data(self):
        """Test POST /api/init-data"""
        try:
            response = requests.post(f"{self.base_url}/init-data", headers=self.headers)
            
            if response.status_code == 200:
                data = response.json()
                self.log_test("Initialize Sample Data", True, f"Message: {data.get('message', 'Success')}")
                return True
            else:
                self.log_test("Initialize Sample Data", False, f"Status: {response.status_code}", response.text)
                return False
                
        except Exception as e:
            self.log_test("Initialize Sample Data", False, f"Exception: {str(e)}")
            return False
    
    def test_register_user(self):
        """Test POST /api/auth/register"""
        try:
            response = requests.post(
                f"{self.base_url}/auth/register",
                headers=self.headers,
                json=self.test_user_data
            )
            
            if response.status_code == 200:
                data = response.json()
                if "access_token" in data and "user" in data:
                    self.auth_token = data["access_token"]
                    self.headers["Authorization"] = f"Bearer {self.auth_token}"
                    self.log_test("User Registration", True, f"User created: {data['user']['full_name']}")
                    return True
                else:
                    self.log_test("User Registration", False, "Missing access_token or user in response", data)
                    return False
            else:
                # User might already exist, try login instead
                if response.status_code == 400 and "déjà utilisé" in response.text:
                    self.log_test("User Registration", True, "User already exists, will test login")
                    return True
                else:
                    self.log_test("User Registration", False, f"Status: {response.status_code}", response.text)
                    return False
                    
        except Exception as e:
            self.log_test("User Registration", False, f"Exception: {str(e)}")
            return False
    
    def test_login_user(self):
        """Test POST /api/auth/login"""
        try:
            login_data = {
                "phone_number": self.test_user_data["phone_number"],
                "password": self.test_user_data["password"]
            }
            
            response = requests.post(
                f"{self.base_url}/auth/login",
                headers=self.headers,
                json=login_data
            )
            
            if response.status_code == 200:
                data = response.json()
                if "access_token" in data and "user" in data:
                    self.auth_token = data["access_token"]
                    self.headers["Authorization"] = f"Bearer {self.auth_token}"
                    self.log_test("User Login", True, f"Login successful for: {data['user']['full_name']}")
                    return True
                else:
                    self.log_test("User Login", False, "Missing access_token or user in response", data)
                    return False
            else:
                self.log_test("User Login", False, f"Status: {response.status_code}", response.text)
                return False
                
        except Exception as e:
            self.log_test("User Login", False, f"Exception: {str(e)}")
            return False
    
    def test_get_companies(self):
        """Test GET /api/companies"""
        try:
            response = requests.get(f"{self.base_url}/companies", headers=self.headers)
            
            if response.status_code == 200:
                data = response.json()
                if isinstance(data, list) and len(data) > 0:
                    # Store first company ID for route creation
                    self.company_id = data[0]["id"]
                    self.log_test("Get Companies", True, f"Retrieved {len(data)} companies")
                    return True
                else:
                    self.log_test("Get Companies", False, "No companies found or invalid format", data)
                    return False
            else:
                self.log_test("Get Companies", False, f"Status: {response.status_code}", response.text)
                return False
                
        except Exception as e:
            self.log_test("Get Companies", False, f"Exception: {str(e)}")
            return False
    
    def test_create_company(self):
        """Test POST /api/companies"""
        try:
            # API expects query parameters, not JSON body
            params = {
                "name": "Test Transport Company",
                "phone": "677999999",
                "email": "test@transport.cm"
            }
            
            response = requests.post(
                f"{self.base_url}/companies",
                headers=self.headers,
                params=params
            )
            
            if response.status_code == 200:
                data = response.json()
                if "id" in data and "name" in data:
                    self.log_test("Create Company", True, f"Company created: {data['name']}")
                    return True
                else:
                    self.log_test("Create Company", False, "Invalid response format", data)
                    return False
            else:
                self.log_test("Create Company", False, f"Status: {response.status_code}", response.text)
                return False
                
        except Exception as e:
            self.log_test("Create Company", False, f"Exception: {str(e)}")
            return False
    
    def test_get_all_routes(self):
        """Test GET /api/routes"""
        try:
            response = requests.get(f"{self.base_url}/routes", headers=self.headers)
            
            if response.status_code == 200:
                data = response.json()
                if isinstance(data, list):
                    if len(data) > 0:
                        # Store first route ID for booking
                        self.route_id = data[0]["id"]
                    self.log_test("Get All Routes", True, f"Retrieved {len(data)} routes")
                    return True
                else:
                    self.log_test("Get All Routes", False, "Invalid response format", data)
                    return False
            else:
                self.log_test("Get All Routes", False, f"Status: {response.status_code}", response.text)
                return False
                
        except Exception as e:
            self.log_test("Get All Routes", False, f"Exception: {str(e)}")
            return False
    
    def test_search_routes(self):
        """Test GET /api/routes/search?origin=Yaoundé&destination=Douala"""
        try:
            # Use proper French characters
            params = {"origin": "Yaoundé", "destination": "Douala"}
            response = requests.get(f"{self.base_url}/routes/search", headers=self.headers, params=params)
            
            if response.status_code == 200:
                data = response.json()
                if isinstance(data, list):
                    if len(data) > 0:
                        # Store route ID for booking test
                        self.route_id = data[0]["id"]
                        self.log_test("Search Routes Yaoundé→Douala", True, f"Found {len(data)} routes")
                        return True
                    else:
                        self.log_test("Search Routes Yaoundé→Douala", True, "No routes found for this search")
                        return True
                else:
                    self.log_test("Search Routes Yaoundé→Douala", False, "Invalid response format", data)
                    return False
            else:
                self.log_test("Search Routes Yaoundé→Douala", False, f"Status: {response.status_code}", response.text)
                return False
                
        except Exception as e:
            self.log_test("Search Routes Yaoundé→Douala", False, f"Exception: {str(e)}")
            return False
    
    def test_create_route(self):
        """Test POST /api/routes"""
        if not self.company_id:
            self.log_test("Create Route", False, "No company_id available")
            return False
            
        try:
            route_data = {
                "company_id": self.company_id,
                "origin": "Yaoundé",
                "destination": "Bamenda",
                "departure_time": "14:00",
                "arrival_time": "20:00",
                "price": 6000,
                "total_seats": 40,
                "bus_type": "VIP",
                "amenities": ["Climatisation", "WiFi"]
            }
            
            response = requests.post(
                f"{self.base_url}/routes",
                headers=self.headers,
                json=route_data
            )
            
            if response.status_code == 200:
                data = response.json()
                if "id" in data and "origin" in data:
                    self.log_test("Create Route", True, f"Route created: {data['origin']} → {data['destination']}")
                    return True
                else:
                    self.log_test("Create Route", False, "Invalid response format", data)
                    return False
            else:
                self.log_test("Create Route", False, f"Status: {response.status_code}", response.text)
                return False
                
        except Exception as e:
            self.log_test("Create Route", False, f"Exception: {str(e)}")
            return False
    
    def test_create_booking(self):
        """Test POST /api/bookings (requires authentication)"""
        if not self.auth_token:
            self.log_test("Create Booking", False, "No authentication token available")
            return False
            
        # Use the first available route from Yaoundé to Douala
        if not self.route_id:
            # Get a specific route ID that we know exists
            try:
                response = requests.get(f"{self.base_url}/routes", headers=self.headers)
                if response.status_code == 200:
                    routes = response.json()
                    # Find a route with available seats
                    for route in routes:
                        if route["available_seats"] > 0:
                            self.route_id = route["id"]
                            break
                    
                    if not self.route_id:
                        self.log_test("Create Booking", False, "No routes with available seats found")
                        return False
                else:
                    self.log_test("Create Booking", False, "Could not fetch routes")
                    return False
            except Exception as e:
                self.log_test("Create Booking", False, f"Error fetching routes: {str(e)}")
                return False
            
        try:
            booking_data = {
                "route_id": self.route_id,
                "passenger_name": "Marie Kamga",
                "passenger_phone": "677888888",
                "number_of_seats": 2
            }
            
            response = requests.post(
                f"{self.base_url}/bookings",
                headers=self.headers,
                json=booking_data
            )
            
            if response.status_code == 200:
                data = response.json()
                if "id" in data and "qr_code" in data and "booking_reference" in data:
                    self.booking_id = data["id"]
                    self.log_test("Create Booking", True, f"Booking created: {data['booking_reference']} for {data['passenger_name']}")
                    
                    # Verify QR code is generated
                    if data["qr_code"].startswith("data:image/png;base64,"):
                        print("   ✅ QR Code generated successfully")
                    else:
                        print("   ⚠️  QR Code format might be incorrect")
                    
                    return True
                else:
                    self.log_test("Create Booking", False, "Missing required fields in response", data)
                    return False
            else:
                self.log_test("Create Booking", False, f"Status: {response.status_code}", response.text)
                return False
                
        except Exception as e:
            self.log_test("Create Booking", False, f"Exception: {str(e)}")
            return False
    
    def test_verify_seat_decrement(self):
        """Verify that available seats decreased after booking"""
        if not self.route_id:
            self.log_test("Verify Seat Decrement", False, "No route_id available")
            return False
            
        try:
            response = requests.get(f"{self.base_url}/routes", headers=self.headers)
            
            if response.status_code == 200:
                routes = response.json()
                route = next((r for r in routes if r["id"] == self.route_id), None)
                
                if route:
                    available_seats = route["available_seats"]
                    total_seats = route["total_seats"]
                    
                    if available_seats < total_seats:
                        self.log_test("Verify Seat Decrement", True, f"Seats decremented: {available_seats}/{total_seats} available")
                        return True
                    else:
                        self.log_test("Verify Seat Decrement", False, f"Seats not decremented: {available_seats}/{total_seats}")
                        return False
                else:
                    self.log_test("Verify Seat Decrement", False, "Route not found")
                    return False
            else:
                self.log_test("Verify Seat Decrement", False, f"Status: {response.status_code}")
                return False
                
        except Exception as e:
            self.log_test("Verify Seat Decrement", False, f"Exception: {str(e)}")
            return False
    
    def test_get_user_bookings(self):
        """Test GET /api/bookings (requires authentication)"""
        if not self.auth_token:
            self.log_test("Get User Bookings", False, "No authentication token available")
            return False
            
        try:
            response = requests.get(f"{self.base_url}/bookings", headers=self.headers)
            
            if response.status_code == 200:
                data = response.json()
                if isinstance(data, list):
                    self.log_test("Get User Bookings", True, f"Retrieved {len(data)} bookings")
                    
                    # Verify booking details
                    if len(data) > 0:
                        booking = data[0]
                        if "route_details" in booking and "qr_code" in booking:
                            print("   ✅ Booking contains route details and QR code")
                        else:
                            print("   ⚠️  Booking missing some details")
                    
                    return True
                else:
                    self.log_test("Get User Bookings", False, "Invalid response format", data)
                    return False
            else:
                self.log_test("Get User Bookings", False, f"Status: {response.status_code}", response.text)
                return False
                
        except Exception as e:
            self.log_test("Get User Bookings", False, f"Exception: {str(e)}")
            return False
    
    def test_process_payment(self):
        """Test POST /api/payments (requires authentication)"""
        if not self.auth_token:
            self.log_test("Process Payment", False, "No authentication token available")
            return False
            
        if not self.booking_id:
            self.log_test("Process Payment", False, "No booking_id available")
            return False
            
        try:
            payment_data = {
                "booking_id": self.booking_id,
                "payment_method": "orange_money",
                "phone_number": "677123456",
                "amount": 9000.0
            }
            
            response = requests.post(
                f"{self.base_url}/payments",
                headers=self.headers,
                json=payment_data
            )
            
            if response.status_code == 200:
                data = response.json()
                if "payment_id" in data and "status" in data:
                    self.log_test("Process Payment", True, f"Payment processed: {data['status']} - {data.get('message', '')}")
                    return True
                else:
                    self.log_test("Process Payment", False, "Invalid response format", data)
                    return False
            else:
                self.log_test("Process Payment", False, f"Status: {response.status_code}", response.text)
                return False
                
        except Exception as e:
            self.log_test("Process Payment", False, f"Exception: {str(e)}")
            return False
    
    def test_error_scenarios(self):
        """Test various error scenarios"""
        print("🔍 Testing Error Scenarios:")
        
        # Test invalid token
        try:
            invalid_headers = self.headers.copy()
            invalid_headers["Authorization"] = "Bearer invalid_token_here"
            
            response = requests.get(f"{self.base_url}/bookings", headers=invalid_headers)
            if response.status_code == 401:
                self.log_test("Invalid Token Error", True, "Correctly rejected invalid token")
            else:
                self.log_test("Invalid Token Error", False, f"Expected 401, got {response.status_code}")
        except Exception as e:
            self.log_test("Invalid Token Error", False, f"Exception: {str(e)}")
        
        # Test non-existent route booking
        try:
            if self.auth_token:
                booking_data = {
                    "route_id": "non-existent-route-id",
                    "passenger_name": "Test User",
                    "passenger_phone": "677000000",
                    "number_of_seats": 1
                }
                
                response = requests.post(
                    f"{self.base_url}/bookings",
                    headers=self.headers,
                    json=booking_data
                )
                
                if response.status_code == 404:
                    self.log_test("Non-existent Route Error", True, "Correctly rejected non-existent route")
                else:
                    self.log_test("Non-existent Route Error", False, f"Expected 404, got {response.status_code}")
        except Exception as e:
            self.log_test("Non-existent Route Error", False, f"Exception: {str(e)}")
    
    def run_all_tests(self):
        """Run all API tests in sequence"""
        print("🚌 BusConnect Cameroun API Testing Suite")
        print("=" * 50)
        print(f"Testing against: {self.base_url}")
        print()
        
        # Test sequence as requested
        tests = [
            ("1. Initialize Sample Data", self.test_init_data),
            ("2. Register User", self.test_register_user),
            ("3. Login User", self.test_login_user),
            ("4. Get Companies", self.test_get_companies),
            ("5. Create Company", self.test_create_company),
            ("6. Get All Routes", self.test_get_all_routes),
            ("7. Search Routes Yaoundé→Douala", self.test_search_routes),
            ("8. Create Route", self.test_create_route),
            ("9. Create Booking", self.test_create_booking),
            ("10. Verify Seat Decrement", self.test_verify_seat_decrement),
            ("11. Get User Bookings", self.test_get_user_bookings),
            ("12. Process Payment", self.test_process_payment),
            ("13. Error Scenarios", self.test_error_scenarios)
        ]
        
        passed = 0
        total = len(tests)
        
        for test_name, test_func in tests:
            print(f"Running {test_name}...")
            try:
                if test_func():
                    passed += 1
            except Exception as e:
                print(f"❌ FAIL {test_name} - Exception: {str(e)}")
            print("-" * 30)
        
        # Summary
        print("\n📊 TEST SUMMARY")
        print("=" * 50)
        print(f"Total Tests: {total}")
        print(f"Passed: {passed}")
        print(f"Failed: {total - passed}")
        print(f"Success Rate: {(passed/total)*100:.1f}%")
        
        if passed == total:
            print("\n🎉 All tests passed! BusConnect API is working correctly.")
        else:
            print(f"\n⚠️  {total - passed} test(s) failed. Check the details above.")
        
        return passed == total

if __name__ == "__main__":
    tester = BusConnectAPITester()
    success = tester.run_all_tests()
    sys.exit(0 if success else 1)