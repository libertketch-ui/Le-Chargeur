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

interface BaggageOption {
  id: string;
  type: 'carry_on' | 'checked' | 'extra' | 'bicycle' | 'sports';
  name: string;
  description: string;
  price: number;
  included: boolean;
  icon: string;
  weight_limit?: string;
  dimensions?: string;
}

const BAGGAGE_OPTIONS: BaggageOption[] = [
  {
    id: 'carry_on',
    type: 'carry_on',
    name: 'Bagage à main',
    description: 'Petit sac à garder avec vous (gratuit)',
    price: 0,
    included: true,
    icon: 'bag-outline',
    weight_limit: '8 kg max',
    dimensions: '42x32x25 cm'
  },
  {
    id: 'checked',
    type: 'checked',
    name: 'Bagage soute',
    description: 'Valise standard incluse dans le prix',
    price: 0,
    included: true,
    icon: 'briefcase-outline',
    weight_limit: '20 kg max',
    dimensions: '80x60x40 cm'
  },
  {
    id: 'extra_bag',
    type: 'extra',
    name: 'Bagage supplémentaire',
    description: 'Deuxième valise ou sac de voyage',
    price: 2500,
    included: false,
    icon: 'duplicate-outline',
    weight_limit: '20 kg max'
  },
  {
    id: 'bicycle',
    type: 'bicycle',
    name: 'Transport vélo',
    description: 'Espace sécurisé pour votre vélo',
    price: 3000,
    included: false,
    icon: 'bicycle-outline',
    dimensions: 'Vélo standard'
  },
  {
    id: 'sports',
    type: 'sports',
    name: 'Équipement sportif',
    description: 'Planches de surf, skis, matériel sportif',
    price: 4000,
    included: false,
    icon: 'football-outline',
    weight_limit: '25 kg max'
  }
];

export default function BookingScreen() {
  const router = useRouter();
  const params = useLocalSearchParams();
  const { user, token } = useAuth();
  const [route, setRoute] = useState<Route | null>(null);
  const [passengerName, setPassengerName] = useState('');
  const [passengerPhone, setPassengerPhone] = useState('');
  const [numberOfSeats, setNumberOfSeats] = useState(1);
  const [selectedBaggage, setSelectedBaggage] = useState<string[]>(['carry_on', 'checked']);
  const [selectedSeat, setSelectedSeat] = useState<number | null>(null);
  const [promoCode, setPromoCode] = useState('');
  const [promoDiscount, setPromoDiscount] = useState(0);
  const [carbonOffset, setCarbonOffset] = useState(false);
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

  const toggleBaggage = (baggageId: string) => {
    const baggage = BAGGAGE_OPTIONS.find(b => b.id === baggageId);
    if (!baggage || baggage.included) return; // Can't remove included items

    setSelectedBaggage(prev => 
      prev.includes(baggageId) 
        ? prev.filter(id => id !== baggageId)
        : [...prev, baggageId]
    );
  };

  const calculateBaggagePrice = () => {
    return selectedBaggage.reduce((total, baggageId) => {
      const baggage = BAGGAGE_OPTIONS.find(b => b.id === baggageId);
      return total + (baggage?.price || 0);
    }, 0);
  };

  const applyPromoCode = () => {
    // Simple promo code logic
    const promoCodes: { [key: string]: number } = {
      'BIENVENUE20': 0.20,
      'WEEKEND15': 0.15,
      'ETUDIANT10': 0.10,
      'FIDELITE': 1000, // Fixed amount
    };

    const discount = promoCodes[promoCode.toUpperCase()];
    if (discount) {
      if (discount < 1) {
        // Percentage discount
        setPromoDiscount(totalPrice * discount);
      } else {
        // Fixed amount discount
        setPromoDiscount(Math.min(discount, totalPrice));
      }
      Alert.alert('Code appliqué !', `Réduction de ${discount < 1 ? (discount * 100) + '%' : discount + ' FCFA'} appliquée`);
    } else {
      Alert.alert('Code invalide', 'Ce code promo n\'existe pas ou a expiré');
      setPromoDiscount(0);
    }
  };

  const basePrice = route ? route.price * numberOfSeats : 0;
  const baggagePrice = calculateBaggagePrice();
  const carbonOffsetPrice = carbonOffset ? 500 : 0; // 500 FCFA for carbon offset
  const subtotal = basePrice + baggagePrice + carbonOffsetPrice;
  const totalPrice = subtotal - promoDiscount;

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
        number_of_seats: numberOfSeats,
        selected_baggage: selectedBaggage,
        selected_seat: selectedSeat,
        promo_code: promoCode,
        carbon_offset: carbonOffset,
        total_price: totalPrice
      }, {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });

      const booking = response.data;
      
      Alert.alert(
        'Réservation confirmée!',
        `Votre billet a été créé avec succès.\nRéférence: ${booking.booking_reference}\nTotal payé: ${totalPrice.toLocaleString()} FCFA`,
        [
          {
            text: 'Voir mon billet',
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

            <View style={styles.routeAmenities}>
              {route.amenities.slice(0, 3).map((amenity, index) => (
                <View key={index} style={styles.amenityItem}>
                  <Ionicons name="checkmark-circle" size={12} color="#4CAF50" />
                  <Text style={styles.amenityText}>{amenity}</Text>
                </View>
              ))}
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

          {/* Baggage Selection */}
          <View style={styles.formCard}>
            <Text style={styles.sectionTitle}>Gestion des bagages</Text>
            <Text style={styles.baggageNote}>
              Chaque billet inclut 1 bagage à main et 1 bagage soute gratuits
            </Text>
            
            {BAGGAGE_OPTIONS.map((baggage) => (
              <TouchableOpacity
                key={baggage.id}
                style={[
                  styles.baggageItem,
                  selectedBaggage.includes(baggage.id) && styles.selectedBaggage,
                  baggage.included && styles.includedBaggage
                ]}
                onPress={() => toggleBaggage(baggage.id)}
                disabled={baggage.included}
              >
                <View style={styles.baggageLeft}>
                  <Ionicons 
                    name={baggage.icon as any} 
                    size={24} 
                    color={selectedBaggage.includes(baggage.id) ? "#2E86AB" : "#666"} 
                  />
                  <View style={styles.baggageInfo}>
                    <Text style={styles.baggageName}>{baggage.name}</Text>
                    <Text style={styles.baggageDesc}>{baggage.description}</Text>
                    {baggage.weight_limit && (
                      <Text style={styles.baggageDetails}>
                        {baggage.weight_limit} {baggage.dimensions ? `• ${baggage.dimensions}` : ''}
                      </Text>
                    )}
                  </View>
                </View>
                <View style={styles.baggageRight}>
                  <Text style={styles.baggagePrice}>
                    {baggage.price === 0 ? 'Gratuit' : `${baggage.price.toLocaleString()} FCFA`}
                  </Text>
                  {baggage.included ? (
                    <Ionicons name="checkmark-circle" size={20} color="#4CAF50" />
                  ) : (
                    <View style={[
                      styles.checkbox,
                      selectedBaggage.includes(baggage.id) && styles.checkedBox
                    ]}>
                      {selectedBaggage.includes(baggage.id) && (
                        <Ionicons name="checkmark" size={16} color="white" />
                      )}
                    </View>
                  )}
                </View>
              </TouchableOpacity>
            ))}
          </View>

          {/* Promo Code */}
          <View style={styles.formCard}>
            <Text style={styles.sectionTitle}>Code promo</Text>
            <View style={styles.promoSection}>
              <View style={styles.inputContainer}>
                <Ionicons name="pricetag-outline" size={20} color="#666" />
                <TextInput
                  style={styles.input}
                  placeholder="Entrez votre code"
                  value={promoCode}
                  onChangeText={setPromoCode}
                  autoCapitalize="characters"
                />
              </View>
              <TouchableOpacity style={styles.applyButton} onPress={applyPromoCode}>
                <Text style={styles.applyButtonText}>Appliquer</Text>
              </TouchableOpacity>
            </View>
            {promoDiscount > 0 && (
              <View style={styles.discountApplied}>
                <Ionicons name="checkmark-circle" size={16} color="#4CAF50" />
                <Text style={styles.discountText}>
                  Réduction de {promoDiscount.toLocaleString()} FCFA appliquée
                </Text>
              </View>
            )}
          </View>

          {/* Carbon Offset */}
          <View style={styles.formCard}>
            <TouchableOpacity 
              style={styles.carbonSection}
              onPress={() => setCarbonOffset(!carbonOffset)}
            >
              <View style={styles.carbonLeft}>
                <Ionicons name="leaf" size={24} color="#4CAF50" />
                <View style={styles.carbonInfo}>
                  <Text style={styles.carbonTitle}>Compensation carbone</Text>
                  <Text style={styles.carbonDesc}>
                    Neutralisez votre empreinte carbone (+500 FCFA)
                  </Text>
                </View>
              </View>
              <View style={[styles.checkbox, carbonOffset && styles.checkedBox]}>
                {carbonOffset && <Ionicons name="checkmark" size={16} color="white" />}
              </View>
            </TouchableOpacity>
          </View>

          {/* Price Summary */}
          <View style={styles.summaryCard}>
            <Text style={styles.sectionTitle}>Résumé de la commande</Text>
            
            <View style={styles.summaryRow}>
              <Text style={styles.summaryLabel}>Billet × {numberOfSeats}</Text>
              <Text style={styles.summaryValue}>{basePrice.toLocaleString()} FCFA</Text>
            </View>
            
            {baggagePrice > 0 && (
              <View style={styles.summaryRow}>
                <Text style={styles.summaryLabel}>Bagages supplémentaires</Text>
                <Text style={styles.summaryValue}>{baggagePrice.toLocaleString()} FCFA</Text>
              </View>
            )}

            {carbonOffset && (
              <View style={styles.summaryRow}>
                <Text style={styles.summaryLabel}>Compensation carbone</Text>
                <Text style={styles.summaryValue}>{carbonOffsetPrice.toLocaleString()} FCFA</Text>
              </View>
            )}

            {promoDiscount > 0 && (
              <View style={styles.summaryRow}>
                <Text style={[styles.summaryLabel, styles.discountLabel]}>
                  Réduction ({promoCode})
                </Text>
                <Text style={[styles.summaryValue, styles.discountValue]}>
                  -{promoDiscount.toLocaleString()} FCFA
                </Text>
              </View>
            )}
            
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
              Le paiement se fera à bord du bus ou au guichet de la compagnie. 
              Votre billet sera valide immédiatement après confirmation.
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
  routeAmenities: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  amenityItem: {
    flexDirection: 'row',
    alignItems: 'center',
    marginRight: 12,
    marginBottom: 4,
  },
  amenityText: {
    fontSize: 12,
    color: '#666',
    marginLeft: 4,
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
  baggageNote: {
    fontSize: 14,
    color: '#666',
    marginBottom: 16,
    backgroundColor: '#e8f4fd',
    padding: 12,
    borderRadius: 8,
  },
  baggageItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderWidth: 1,
    borderColor: '#eee',
    borderRadius: 12,
    marginBottom: 8,
    backgroundColor: '#f9f9f9',
  },
  selectedBaggage: {
    borderColor: '#2E86AB',
    backgroundColor: '#f0f8ff',
  },
  includedBaggage: {
    backgroundColor: '#f0fff0',
    borderColor: '#4CAF50',
  },
  baggageLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  baggageInfo: {
    marginLeft: 12,
    flex: 1,
  },
  baggageName: {
    fontSize: 14,
    fontWeight: '600',
    color: '#333',
  },
  baggageDesc: {
    fontSize: 12,
    color: '#666',
    marginTop: 2,
  },
  baggageDetails: {
    fontSize: 11,
    color: '#999',
    marginTop: 2,
  },
  baggageRight: {
    alignItems: 'center',
  },
  baggagePrice: {
    fontSize: 12,
    color: '#2E86AB',
    fontWeight: '600',
    marginBottom: 4,
  },
  checkbox: {
    width: 20,
    height: 20,
    borderWidth: 2,
    borderColor: '#ddd',
    borderRadius: 4,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkedBox: {
    backgroundColor: '#2E86AB',
    borderColor: '#2E86AB',
  },
  promoSection: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  applyButton: {
    backgroundColor: '#2E86AB',
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 8,
    marginLeft: 8,
  },
  applyButtonText: {
    color: 'white',
    fontSize: 14,
    fontWeight: '600',
  },
  discountApplied: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#d4edda',
    padding: 12,
    borderRadius: 8,
    marginTop: 8,
  },
  discountText: {
    color: '#155724',
    fontSize: 14,
    marginLeft: 8,
  },
  carbonSection: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  carbonLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  carbonInfo: {
    marginLeft: 12,
  },
  carbonTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
  },
  carbonDesc: {
    fontSize: 12,
    color: '#666',
    marginTop: 2,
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
  discountLabel: {
    color: '#4CAF50',
  },
  discountValue: {
    color: '#4CAF50',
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
    alignItems: 'flex-start',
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
    lineHeight: 18,
  },
});