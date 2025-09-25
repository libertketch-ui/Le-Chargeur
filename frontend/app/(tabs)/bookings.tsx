import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  SafeAreaView,
  ScrollView,
  TouchableOpacity,
  RefreshControl,
  Alert,
  Image
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useRouter, useFocusEffect } from 'expo-router';
import { useAuth } from '../../contexts/AuthContext';
import axios from 'axios';
import Constants from 'expo-constants';

const API_URL = Constants.expoConfig?.extra?.apiUrl || process.env.EXPO_PUBLIC_BACKEND_URL;

interface Booking {
  id: string;
  booking_reference: string;
  passenger_name: string;
  passenger_phone: string;
  number_of_seats: number;
  total_price: number;
  booking_date: string;
  status: string;
  qr_code: string;
  route_details: {
    origin: string;
    destination: string;
    departure_time: string;
    company_name: string;
  };
}

export default function BookingsScreen() {
  const { user, token, logout } = useAuth();
  const router = useRouter();
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  const fetchBookings = async (isRefresh = false) => {
    if (!token) {
      router.replace('/auth/login');
      return;
    }

    if (isRefresh) {
      setRefreshing(true);
    } else {
      setLoading(true);
    }

    try {
      const response = await axios.get(`${API_URL}/api/bookings`, {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      setBookings(response.data);
    } catch (error: any) {
      console.error('Fetch bookings error:', error);
      if (error.response?.status === 401) {
        Alert.alert('Session expirée', 'Veuillez vous reconnecter');
        logout();
        router.replace('/auth/login');
      } else {
        Alert.alert('Erreur', 'Impossible de charger vos billets');
      }
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useFocusEffect(
    useCallback(() => {
      fetchBookings();
    }, [token])
  );

  const onRefresh = () => {
    fetchBookings(true);
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('fr-FR', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const showTicketDetails = (booking: Booking) => {
    Alert.alert(
      `Billet ${booking.booking_reference}`,
      `Passager: ${booking.passenger_name}
Téléphone: ${booking.passenger_phone}
Trajet: ${booking.route_details.origin} → ${booking.route_details.destination}
Compagnie: ${booking.route_details.company_name}
Départ: ${booking.route_details.departure_time}
Places: ${booking.number_of_seats}
Total: ${booking.total_price.toLocaleString()} FCFA
Réservé le: ${formatDate(booking.booking_date)}`,
      [
        { text: 'Fermer', style: 'cancel' }
      ]
    );
  };

  if (!user) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.authRequired}>
          <Ionicons name="person-outline" size={80} color="#ccc" />
          <Text style={styles.authTitle}>Connexion requise</Text>
          <Text style={styles.authSubtitle}>
            Vous devez être connecté pour voir vos billets
          </Text>
          <TouchableOpacity 
            style={styles.loginButton}
            onPress={() => router.push('/auth/login')}
          >
            <Text style={styles.loginButtonText}>Se connecter</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView 
        contentContainerStyle={styles.scrollContent}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
      >
        {/* Header */}
        <View style={styles.header}>
          <Text style={styles.headerTitle}>Mes Billets</Text>
          <Text style={styles.headerSubtitle}>
            {bookings.length} billet{bookings.length !== 1 ? 's' : ''}
          </Text>
        </View>

        {loading && bookings.length === 0 ? (
          <View style={styles.loadingContainer}>
            <Text style={styles.loadingText}>Chargement de vos billets...</Text>
          </View>
        ) : bookings.length === 0 ? (
          <View style={styles.emptyState}>
            <Ionicons name="ticket-outline" size={80} color="#ccc" />
            <Text style={styles.emptyTitle}>Aucun billet</Text>
            <Text style={styles.emptySubtitle}>
              Vous n'avez pas encore réservé de billet
            </Text>
            <TouchableOpacity 
              style={styles.searchButton}
              onPress={() => router.push('/(tabs)/search')}
            >
              <Text style={styles.searchButtonText}>Rechercher un trajet</Text>
            </TouchableOpacity>
          </View>
        ) : (
          <View style={styles.bookingsContainer}>
            {bookings.map((booking) => (
              <TouchableOpacity 
                key={booking.id}
                style={styles.bookingCard}
                onPress={() => showTicketDetails(booking)}
              >
                {/* Booking Header */}
                <View style={styles.bookingHeader}>
                  <View style={styles.bookingReference}>
                    <Text style={styles.referenceText}>{booking.booking_reference}</Text>
                    <View style={[
                      styles.statusBadge, 
                      booking.status === 'confirmed' ? styles.confirmedBadge : styles.pendingBadge
                    ]}>
                      <Text style={styles.statusText}>
                        {booking.status === 'confirmed' ? 'Confirmé' : 'En attente'}
                      </Text>
                    </View>
                  </View>
                  <Text style={styles.bookingDate}>{formatDate(booking.booking_date)}</Text>
                </View>

                {/* Route Info */}
                <View style={styles.routeContainer}>
                  <View style={styles.routeInfo}>
                    <Text style={styles.routeText}>
                      {booking.route_details.origin} → {booking.route_details.destination}
                    </Text>
                    <Text style={styles.companyText}>{booking.route_details.company_name}</Text>
                  </View>
                  <Text style={styles.departureTime}>{booking.route_details.departure_time}</Text>
                </View>

                {/* Booking Details */}
                <View style={styles.bookingDetails}>
                  <View style={styles.detailItem}>
                    <Ionicons name="person-outline" size={16} color="#666" />
                    <Text style={styles.detailText}>{booking.passenger_name}</Text>
                  </View>
                  <View style={styles.detailItem}>
                    <Ionicons name="people-outline" size={16} color="#666" />
                    <Text style={styles.detailText}>{booking.number_of_seats} place{booking.number_of_seats > 1 ? 's' : ''}</Text>
                  </View>
                  <View style={styles.detailItem}>
                    <Ionicons name="card-outline" size={16} color="#666" />
                    <Text style={styles.priceText}>{booking.total_price.toLocaleString()} FCFA</Text>
                  </View>
                </View>

                {/* QR Code */}
                {booking.qr_code && (
                  <View style={styles.qrContainer}>
                    <Image source={{ uri: booking.qr_code }} style={styles.qrCode} />
                    <Text style={styles.qrText}>Présentez ce QR code au départ</Text>
                  </View>
                )}
              </TouchableOpacity>
            ))}
          </View>
        )}

        {/* New Search Button */}
        {bookings.length > 0 && (
          <TouchableOpacity 
            style={styles.newSearchButton}
            onPress={() => router.push('/(tabs)/search')}
          >
            <Ionicons name="add-circle-outline" size={20} color="#2E86AB" />
            <Text style={styles.newSearchText}>Réserver un nouveau trajet</Text>
          </TouchableOpacity>
        )}
      </ScrollView>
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
  header: {
    backgroundColor: '#2E86AB',
    paddingVertical: 24,
    paddingHorizontal: 24,
    alignItems: 'center',
  },
  headerTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: 'white',
  },
  headerSubtitle: {
    fontSize: 14,
    color: '#E6F3FF',
    marginTop: 4,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 40,
  },
  loadingText: {
    fontSize: 16,
    color: '#666',
  },
  emptyState: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 60,
    paddingHorizontal: 24,
  },
  emptyTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#333',
    marginTop: 16,
  },
  emptySubtitle: {
    fontSize: 16,
    color: '#666',
    textAlign: 'center',
    marginTop: 8,
  },
  searchButton: {
    backgroundColor: '#2E86AB',
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 12,
    marginTop: 24,
  },
  searchButtonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: '600',
  },
  bookingsContainer: {
    paddingHorizontal: 16,
    marginTop: 16,
  },
  bookingCard: {
    backgroundColor: 'white',
    borderRadius: 16,
    padding: 20,
    marginBottom: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  bookingHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 16,
  },
  bookingReference: {
    flex: 1,
  },
  referenceText: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#2E86AB',
    marginBottom: 4,
  },
  statusBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
    alignSelf: 'flex-start',
  },
  confirmedBadge: {
    backgroundColor: '#d4edda',
  },
  pendingBadge: {
    backgroundColor: '#fff3cd',
  },
  statusText: {
    fontSize: 12,
    fontWeight: '500',
    color: '#155724',
  },
  bookingDate: {
    fontSize: 12,
    color: '#666',
  },
  routeContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  routeInfo: {
    flex: 1,
  },
  routeText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
  },
  companyText: {
    fontSize: 14,
    color: '#666',
    marginTop: 2,
  },
  departureTime: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#2E86AB',
  },
  bookingDetails: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 16,
  },
  detailItem: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  detailText: {
    fontSize: 14,
    color: '#666',
    marginLeft: 4,
  },
  priceText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#2E86AB',
    marginLeft: 4,
  },
  qrContainer: {
    alignItems: 'center',
    paddingTop: 16,
    borderTopWidth: 1,
    borderTopColor: '#eee',
  },
  qrCode: {
    width: 100,
    height: 100,
    marginBottom: 8,
  },
  qrText: {
    fontSize: 12,
    color: '#666',
    textAlign: 'center',
  },
  newSearchButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'white',
    marginHorizontal: 16,
    paddingVertical: 16,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: '#2E86AB',
  },
  newSearchText: {
    color: '#2E86AB',
    fontSize: 16,
    fontWeight: '600',
    marginLeft: 8,
  },
  authRequired: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 24,
  },
  authTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#333',
    marginTop: 16,
  },
  authSubtitle: {
    fontSize: 16,
    color: '#666',
    textAlign: 'center',
    marginTop: 8,
  },
  loginButton: {
    backgroundColor: '#2E86AB',
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 12,
    marginTop: 24,
  },
  loginButtonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: '600',
  },
});