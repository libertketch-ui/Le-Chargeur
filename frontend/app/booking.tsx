import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  SafeAreaView,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Alert,
  KeyboardAvoidingView,
  Platform
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { useAuth } from '../contexts/AuthContext';
import axios from 'axios';
import Constants from 'expo-constants';

const API_URL = Constants.expoConfig?.extra?.apiUrl || process.env.EXPO_PUBLIC_BACKEND_URL;

interface Route {
  id: string;
  company_name: string;
  origin: string;
  destination: string;
  departure_time: string;
  arrival_time: string;
  price: number;
  available_seats: number;
  bus_type: string;
  amenities: string[];
}

export default function BookingScreen() {
  const router = useRouter();
  const params = useLocalSearchParams();
  const { user, token } = useAuth();
  const [route, setRoute] = useState<Route | null>(null);
  const [passengerName, setPassengerName] = useState('');
  const [passengerPhone, setPassengerPhone] = useState('');
  const [numberOfSeats, setNumberOfSeats] = useState(1);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (params.routeData) {
      try {
        const parsedRoute = JSON.parse(params.routeData as string);
        setRoute(parsedRoute);
        
        // Pre-fill user data if available
        if (user) {
          setPassengerName(user.full_name);
          setPassengerPhone(user.phone_number);
        }
      } catch (error) {
        console.error('Error parsing route data:', error);
        Alert.alert('Erreur', 'Impossible de charger les informations du trajet');
      }
    }
  }, [params.routeData, user]);

  const handleBooking = async () => {
    if (!token || !user) {
      Alert.alert('Erreur', 'Vous devez être connecté pour réserver');
      router.push('/auth/login');
      return;
    }

    if (!passengerName.trim() || !passengerPhone.trim()) {
      Alert.alert('Erreur', 'Veuillez remplir tous les champs');
      return;
    }

    if (!route) {
      Alert.alert('Erreur', 'Informations du trajet manquantes');
      return;
    }

    if (numberOfSeats > route.available_seats) {
      Alert.alert('Erreur', 'Pas assez de places disponibles');
      return;
    }

    setLoading(true);
    try {
      const response = await axios.post(`${API_URL}/api/bookings`, {
        route_id: route.id,
        passenger_name: passengerName.trim(),
        passenger_phone: passengerPhone.trim(),
        number_of_seats: numberOfSeats
      }, {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });

      const booking = response.data;
      
      Alert.alert(
        'Réservation confirmée!',
        `Votre billet a été créé avec succès.\nRéférence: ${booking.booking_reference}`,
        [
          {
            text: 'Voir mes billets',
            onPress: () => router.replace('/(tabs)/bookings')
          }
        ]
      );
    } catch (error: any) {
      console.error('Booking error:', error);
      const message = error.response?.data?.detail || 'Erreur lors de la réservation';
      Alert.alert('Erreur', message);
    } finally {
      setLoading(false);
    }
  };

  const totalPrice = route ? route.price * numberOfSeats : 0;

  if (!route) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.loadingContainer}>
          <Text>Chargement...</Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <KeyboardAvoidingView 
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.container}
      >
        <ScrollView contentContainerStyle={styles.scrollContent}>
          {/* Route Summary */}
          <View style={styles.routeCard}>
            <View style={styles.routeHeader}>
              <Text style={styles.companyName}>{route.company_name}</Text>
              <Text style={styles.busType}>{route.bus_type}</Text>
            </View>
            
            <View style={styles.routeDetails}>
              <View style={styles.routeTime}>
                <Text style={styles.time}>{route.departure_time}</Text>
                <Text style={styles.city}>{route.origin}</Text>
              </View>
              
              <View style={styles.routeArrow}>
                <Ionicons name="arrow-forward" size={24} color="#2E86AB" />
              </View>
              
              <View style={styles.routeTime}>
                <Text style={styles.time}>{route.arrival_time}</Text>
                <Text style={styles.city}>{route.destination}</Text>
              </View>
            </View>

            <View style={styles.routePrice}>
              <Text style={styles.priceText}>{route.price.toLocaleString()} FCFA par personne</Text>
            </View>
          </View>

          {/* Passenger Information */}
          <View style={styles.formCard}>
            <Text style={styles.sectionTitle}>Informations du passager</Text>
            
            <View style={styles.inputContainer}>
              <Ionicons name="person-outline" size={20} color="#666" />
              <TextInput
                style={styles.input}
                placeholder="Nom complet du passager"
                value={passengerName}
                onChangeText={setPassengerName}
                autoCapitalize="words"
              />
            </View>

            <View style={styles.inputContainer}>
              <Ionicons name="call-outline" size={20} color="#666" />
              <TextInput
                style={styles.input}
                placeholder="Numéro de téléphone"
                value={passengerPhone}
                onChangeText={setPassengerPhone}
                keyboardType="phone-pad"
              />
            </View>

            {/* Number of Seats */}
            <View style={styles.seatsSection}>
              <Text style={styles.seatsLabel}>Nombre de places</Text>
              <View style={styles.seatsControls}>
                <TouchableOpacity 
                  style={[styles.seatButton, numberOfSeats <= 1 && styles.disabledSeatButton]}
                  onPress={() => setNumberOfSeats(Math.max(1, numberOfSeats - 1))}
                  disabled={numberOfSeats <= 1}
                >
                  <Ionicons name="remove" size={20} color={numberOfSeats <= 1 ? "#ccc" : "#2E86AB"} />
                </TouchableOpacity>
                
                <Text style={styles.seatsCount}>{numberOfSeats}</Text>
                
                <TouchableOpacity 
                  style={[styles.seatButton, numberOfSeats >= route.available_seats && styles.disabledSeatButton]}
                  onPress={() => setNumberOfSeats(Math.min(route.available_seats, numberOfSeats + 1))}
                  disabled={numberOfSeats >= route.available_seats}
                >
                  <Ionicons name="add" size={20} color={numberOfSeats >= route.available_seats ? "#ccc" : "#2E86AB"} />
                </TouchableOpacity>
              </View>
            </View>
          </View>

          {/* Price Summary */}
          <View style={styles.summaryCard}>
            <Text style={styles.sectionTitle}>Résumé de la réservation</Text>
            
            <View style={styles.summaryRow}>
              <Text style={styles.summaryLabel}>Prix par place</Text>
              <Text style={styles.summaryValue}>{route.price.toLocaleString()} FCFA</Text>
            </View>
            
            <View style={styles.summaryRow}>
              <Text style={styles.summaryLabel}>Nombre de places</Text>
              <Text style={styles.summaryValue}>{numberOfSeats}</Text>
            </View>
            
            <View style={styles.divider} />
            
            <View style={styles.summaryRow}>
              <Text style={styles.totalLabel}>Total à payer</Text>
              <Text style={styles.totalValue}>{totalPrice.toLocaleString()} FCFA</Text>
            </View>
          </View>

          {/* Book Button */}
          <TouchableOpacity 
            style={[styles.bookButton, loading && styles.disabledButton]}
            onPress={handleBooking}
            disabled={loading}
          >
            <Ionicons name="card-outline" size={20} color="white" />
            <Text style={styles.bookButtonText}>
              {loading ? 'Réservation...' : 'Confirmer la réservation'}
            </Text>
          </TouchableOpacity>

          {/* Payment Info */}
          <View style={styles.paymentInfo}>
            <Ionicons name="information-circle-outline" size={20} color="#666" />
            <Text style={styles.paymentText}>
              Le paiement se fera à bord du bus ou au guichet de la compagnie
            </Text>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f8f9fa',
  },
  scrollContent: {
    paddingBottom: 32,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  routeCard: {
    backgroundColor: 'white',
    margin: 16,
    padding: 20,
    borderRadius: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  routeHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  companyName: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
  },
  busType: {
    fontSize: 14,
    color: '#2E86AB',
    backgroundColor: '#E8F4FD',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
  },
  routeDetails: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 16,
  },
  routeTime: {
    alignItems: 'center',
  },
  time: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
  },
  city: {
    fontSize: 14,
    color: '#666',
    marginTop: 4,
  },
  routeArrow: {
    marginHorizontal: 16,
  },
  routePrice: {
    alignItems: 'center',
  },
  priceText: {
    fontSize: 16,
    color: '#2E86AB',
    fontWeight: '600',
  },
  formCard: {
    backgroundColor: 'white',
    marginHorizontal: 16,
    marginBottom: 16,
    padding: 20,
    borderRadius: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 16,
  },
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 12,
    paddingHorizontal: 16,
    marginBottom: 16,
    backgroundColor: '#f9f9f9',
  },
  input: {
    flex: 1,
    paddingVertical: 16,
    paddingLeft: 12,
    fontSize: 16,
  },
  seatsSection: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  seatsLabel: {
    fontSize: 16,
    color: '#333',
    fontWeight: '500',
  },
  seatsControls: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  seatButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#f0f8ff',
    alignItems: 'center',
    justifyContent: 'center',
  },
  disabledSeatButton: {
    backgroundColor: '#f5f5f5',
  },
  seatsCount: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
    marginHorizontal: 20,
    minWidth: 30,
    textAlign: 'center',
  },
  summaryCard: {
    backgroundColor: 'white',
    marginHorizontal: 16,
    marginBottom: 16,
    padding: 20,
    borderRadius: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  summaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 8,
  },
  summaryLabel: {
    fontSize: 16,
    color: '#666',
  },
  summaryValue: {
    fontSize: 16,
    color: '#333',
    fontWeight: '500',
  },
  divider: {
    height: 1,
    backgroundColor: '#eee',
    marginVertical: 12,
  },
  totalLabel: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
  },
  totalValue: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#2E86AB',
  },
  bookButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#2E86AB',
    marginHorizontal: 16,
    paddingVertical: 16,
    borderRadius: 12,
    marginBottom: 16,
  },
  disabledButton: {
    opacity: 0.6,
  },
  bookButtonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: '600',
    marginLeft: 8,
  },
  paymentInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#fff3cd',
    marginHorizontal: 16,
    padding: 12,
    borderRadius: 8,
  },
  paymentText: {
    fontSize: 14,
    color: '#856404',
    marginLeft: 8,
    flex: 1,
  },
});