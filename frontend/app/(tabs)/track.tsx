import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  SafeAreaView,
  ScrollView,
  TouchableOpacity,
  Alert,
  RefreshControl,
  TextInput
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import axios from 'axios';
import { useAuth } from '../../contexts/AuthContext';
import Constants from 'expo-constants';

const API_URL = Constants.expoConfig?.extra?.apiUrl || process.env.EXPO_PUBLIC_BACKEND_URL;

interface LiveTracking {
  booking_reference: string;
  route_details: {
    origin: string;
    destination: string;
    departure_time: string;
    company_name: string;
  };
  live_status: 'on_time' | 'delayed' | 'boarding' | 'departed' | 'arrived';
  current_location?: string;
  estimated_arrival?: string;
  delay_minutes?: number;
  next_stops: string[];
  distance_remaining?: number;
}

export default function TrackScreen() {
  const { user, token } = useAuth();
  const router = useRouter();
  const [trackingCode, setTrackingCode] = useState('');
  const [liveData, setLiveData] = useState<LiveTracking | null>(null);
  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  const trackBus = async (code: string = trackingCode) => {
    if (!code.trim()) {
      Alert.alert('Erreur', 'Veuillez saisir un code de suivi');
      return;
    }

    setLoading(true);
    try {
      const response = await axios.get(`${API_URL}/api/track/${code.trim()}`, {
        headers: token ? { 'Authorization': `Bearer ${token}` } : {}
      });
      setLiveData(response.data);
    } catch (error: any) {
      console.error('Track error:', error);
      const message = error.response?.data?.detail || 'Impossible de suivre ce trajet';
      Alert.alert('Erreur', message);
      setLiveData(null);
    } finally {
      setLoading(false);
    }
  };

  const onRefresh = async () => {
    if (liveData) {
      setRefreshing(true);
      await trackBus(liveData.booking_reference);
      setRefreshing(false);
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'on_time': return '#4CAF50';
      case 'delayed': return '#FF9800';
      case 'boarding': return '#2196F3';
      case 'departed': return '#9C27B0';
      case 'arrived': return '#4CAF50';
      default: return '#666';
    }
  };

  const getStatusText = (status: string) => {
    switch (status) {
      case 'on_time': return 'À l\'heure';
      case 'delayed': return 'Retardé';
      case 'boarding': return 'Embarquement';
      case 'departed': return 'En route';
      case 'arrived': return 'Arrivé';
      default: return status;
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'on_time': return 'checkmark-circle';
      case 'delayed': return 'time';
      case 'boarding': return 'people';
      case 'departed': return 'bus';
      case 'arrived': return 'flag';
      default: return 'information-circle';
    }
  };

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
          <Text style={styles.headerTitle}>Suivi en Temps Réel</Text>
          <Text style={styles.headerSubtitle}>
            Suivez votre bus en direct
          </Text>
        </View>

        {/* Search Section */}
        <View style={styles.searchCard}>
          <Text style={styles.searchTitle}>Suivre un trajet</Text>
          <Text style={styles.searchSubtitle}>
            Saisissez votre référence de réservation (ex: BC12345678)
          </Text>
          
          <View style={styles.inputContainer}>
            <Ionicons name="search-outline" size={20} color="#666" />
            <TextInput
              style={styles.input}
              placeholder="Référence de réservation"
              value={trackingCode}
              onChangeText={setTrackingCode}
              autoCapitalize="characters"
              autoCorrect={false}
            />
          </View>

          <TouchableOpacity 
            style={[styles.trackButton, loading && styles.disabledButton]}
            onPress={() => trackBus()}
            disabled={loading}
          >
            <Ionicons name="locate" size={20} color="white" />
            <Text style={styles.trackButtonText}>
              {loading ? 'Recherche...' : 'Suivre le bus'}
            </Text>
          </TouchableOpacity>
        </View>

        {/* Live Tracking Results */}
        {liveData && (
          <View style={styles.trackingCard}>
            {/* Status Header */}
            <View style={styles.statusHeader}>
              <View style={styles.statusInfo}>
                <View style={[styles.statusBadge, { backgroundColor: getStatusColor(liveData.live_status) }]}>
                  <Ionicons 
                    name={getStatusIcon(liveData.live_status)} 
                    size={16} 
                    color="white" 
                  />
                  <Text style={styles.statusText}>
                    {getStatusText(liveData.live_status)}
                  </Text>
                </View>
                <Text style={styles.bookingRef}>
                  Réservation: {liveData.booking_reference}
                </Text>
              </View>
              <TouchableOpacity onPress={onRefresh} style={styles.refreshButton}>
                <Ionicons name="refresh" size={20} color="#2E86AB" />
              </TouchableOpacity>
            </View>

            {/* Route Info */}
            <View style={styles.routeSection}>
              <Text style={styles.companyName}>{liveData.route_details.company_name}</Text>
              <View style={styles.routeInfo}>
                <View style={styles.locationPoint}>
                  <Ionicons name="radio-button-on" size={16} color="#4CAF50" />
                  <Text style={styles.locationText}>{liveData.route_details.origin}</Text>
                </View>
                <View style={styles.routeLine} />
                <View style={styles.locationPoint}>
                  <Ionicons name="location" size={16} color="#f44336" />
                  <Text style={styles.locationText}>{liveData.route_details.destination}</Text>
                </View>
              </View>
              <Text style={styles.departureTime}>
                Départ prévu: {liveData.route_details.departure_time}
              </Text>
            </View>

            {/* Current Status Details */}
            <View style={styles.statusDetails}>
              {liveData.delay_minutes && liveData.delay_minutes > 0 && (
                <View style={styles.delayAlert}>
                  <Ionicons name="warning" size={16} color="#FF9800" />
                  <Text style={styles.delayText}>
                    Retard de {liveData.delay_minutes} minutes
                  </Text>
                </View>
              )}

              {liveData.current_location && (
                <View style={styles.statusItem}>
                  <Ionicons name="location-outline" size={16} color="#666" />
                  <Text style={styles.statusItemText}>
                    Position actuelle: {liveData.current_location}
                  </Text>
                </View>
              )}

              {liveData.estimated_arrival && (
                <View style={styles.statusItem}>
                  <Ionicons name="time-outline" size={16} color="#666" />
                  <Text style={styles.statusItemText}>
                    Arrivée estimée: {liveData.estimated_arrival}
                  </Text>
                </View>
              )}

              {liveData.distance_remaining && (
                <View style={styles.statusItem}>
                  <Ionicons name="navigate-outline" size={16} color="#666" />
                  <Text style={styles.statusItemText}>
                    Distance restante: {liveData.distance_remaining} km
                  </Text>
                </View>
              )}
            </View>

            {/* Next Stops */}
            {liveData.next_stops.length > 0 && (
              <View style={styles.stopsSection}>
                <Text style={styles.stopsTitle}>Prochains arrêts</Text>
                {liveData.next_stops.map((stop, index) => (
                  <View key={index} style={styles.stopItem}>
                    <View style={styles.stopNumber}>
                      <Text style={styles.stopNumberText}>{index + 1}</Text>
                    </View>
                    <Text style={styles.stopName}>{stop}</Text>
                  </View>
                ))}
              </View>
            )}

            {/* Actions */}
            <View style={styles.actionsSection}>
              <TouchableOpacity style={styles.actionButton}>
                <Ionicons name="notifications-outline" size={16} color="#2E86AB" />
                <Text style={styles.actionText}>Alertes SMS</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.actionButton}>
                <Ionicons name="share-outline" size={16} color="#2E86AB" />
                <Text style={styles.actionText}>Partager</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.actionButton}>
                <Ionicons name="calendar-outline" size={16} color="#2E86AB" />
                <Text style={styles.actionText}>Calendrier</Text>
              </TouchableOpacity>
            </View>
          </View>
        )}

        {/* Quick Access - Recent Bookings */}
        {user && (
          <View style={styles.quickAccessSection}>
            <Text style={styles.quickTitle}>Mes trajets récents</Text>
            <TouchableOpacity 
              style={styles.quickBookings}
              onPress={() => router.push('/(tabs)/bookings')}
            >
              <Ionicons name="ticket-outline" size={24} color="#2E86AB" />
              <Text style={styles.quickText}>Voir mes réservations</Text>
              <Ionicons name="chevron-forward" size={16} color="#666" />
            </TouchableOpacity>
          </View>
        )}

        {/* Help Section */}
        <View style={styles.helpSection}>
          <Text style={styles.helpTitle}>Besoin d'aide ?</Text>
          <TouchableOpacity style={styles.helpItem}>
            <Ionicons name="help-circle-outline" size={20} color="#666" />
            <Text style={styles.helpText}>Comment fonctionne le suivi ?</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.helpItem}>
            <Ionicons name="call-outline" size={20} color="#666" />
            <Text style={styles.helpText}>Contacter le transporteur</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.helpItem}>
            <Ionicons name="chatbubble-outline" size={20} color="#666" />
            <Text style={styles.helpText}>Support client</Text>
          </TouchableOpacity>
        </View>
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
    textAlign: 'center',
  },
  searchCard: {
    backgroundColor: 'white',
    margin: 16,
    padding: 24,
    borderRadius: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  searchTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 4,
  },
  searchSubtitle: {
    fontSize: 14,
    color: '#666',
    marginBottom: 20,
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
  trackButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#2E86AB',
    paddingVertical: 16,
    borderRadius: 12,
  },
  disabledButton: {
    opacity: 0.6,
  },
  trackButtonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: '600',
    marginLeft: 8,
  },
  trackingCard: {
    backgroundColor: 'white',
    marginHorizontal: 16,
    marginBottom: 16,
    borderRadius: 16,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  statusHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 20,
    backgroundColor: '#f8f9fa',
  },
  statusInfo: {
    flex: 1,
  },
  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
    alignSelf: 'flex-start',
  },
  statusText: {
    color: 'white',
    fontSize: 12,
    fontWeight: '600',
    marginLeft: 4,
  },
  bookingRef: {
    fontSize: 14,
    color: '#666',
    marginTop: 8,
  },
  refreshButton: {
    padding: 8,
    borderRadius: 20,
    backgroundColor: 'white',
  },
  routeSection: {
    padding: 20,
  },
  companyName: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#2E86AB',
    marginBottom: 12,
  },
  routeInfo: {
    marginBottom: 12,
  },
  locationPoint: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 4,
  },
  locationText: {
    fontSize: 16,
    color: '#333',
    marginLeft: 8,
  },
  routeLine: {
    width: 2,
    height: 20,
    backgroundColor: '#ddd',
    marginLeft: 7,
    marginVertical: 4,
  },
  departureTime: {
    fontSize: 14,
    color: '#666',
  },
  statusDetails: {
    paddingHorizontal: 20,
    paddingBottom: 20,
  },
  delayAlert: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#fff3cd',
    padding: 12,
    borderRadius: 8,
    marginBottom: 12,
  },
  delayText: {
    color: '#856404',
    fontSize: 14,
    fontWeight: '500',
    marginLeft: 8,
  },
  statusItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 8,
  },
  statusItemText: {
    fontSize: 14,
    color: '#666',
    marginLeft: 8,
  },
  stopsSection: {
    paddingHorizontal: 20,
    paddingBottom: 20,
    borderTopWidth: 1,
    borderTopColor: '#eee',
  },
  stopsTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
    marginBottom: 12,
    marginTop: 20,
  },
  stopItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 8,
  },
  stopNumber: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: '#2E86AB',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  stopNumberText: {
    color: 'white',
    fontSize: 12,
    fontWeight: 'bold',
  },
  stopName: {
    fontSize: 14,
    color: '#333',
  },
  actionsSection: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    paddingVertical: 16,
    borderTopWidth: 1,
    borderTopColor: '#eee',
  },
  actionButton: {
    alignItems: 'center',
    padding: 8,
  },
  actionText: {
    fontSize: 12,
    color: '#2E86AB',
    marginTop: 4,
  },
  quickAccessSection: {
    paddingHorizontal: 16,
    marginBottom: 16,
  },
  quickTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#2E86AB',
    marginBottom: 12,
  },
  quickBookings: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'white',
    padding: 16,
    borderRadius: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 2,
  },
  quickText: {
    flex: 1,
    fontSize: 16,
    color: '#333',
    marginLeft: 12,
  },
  helpSection: {
    backgroundColor: 'white',
    marginHorizontal: 16,
    paddingVertical: 20,
    paddingHorizontal: 16,
    borderRadius: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 2,
  },
  helpTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 16,
  },
  helpItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
  },
  helpText: {
    fontSize: 14,
    color: '#666',
    marginLeft: 12,
  },
});