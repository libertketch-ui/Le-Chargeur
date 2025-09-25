import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  SafeAreaView,
  ScrollView,
  TouchableOpacity,
  Alert
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { getDistanceBetweenCities } from '../data/cameroonCities';

interface Route {
  id: string;
  company_name: string;
  origin: string;
  destination: string;
  departure_time: string;
  arrival_time: string;
  price: number;
  available_seats: number;
  total_seats: number;
  bus_type: string;
  amenities: string[];
}

export default function ResultsScreen() {
  const router = useRouter();
  const params = useLocalSearchParams();
  const [routes, setRoutes] = useState<Route[]>([]);
  const [showMap, setShowMap] = useState(false);
  const [distance, setDistance] = useState<number | null>(null);

  useEffect(() => {
    if (params.routes) {
      try {
        const parsedRoutes = JSON.parse(params.routes as string);
        setRoutes(parsedRoutes);
      } catch (error) {
        console.error('Error parsing routes:', error);
        Alert.alert('Erreur', 'Impossible de charger les résultats');
      }
    }

    // Calculate distance between cities
    if (params.origin && params.destination) {
      const calculatedDistance = getDistanceBetweenCities(
        params.origin as string, 
        params.destination as string
      );
      setDistance(calculatedDistance);
    }
  }, [params.routes, params.origin, params.destination]);

  const handleBooking = (route: Route) => {
    router.push({
      pathname: '/booking',
      params: { 
        routeId: route.id,
        routeData: JSON.stringify(route)
      }
    });
  };

  const calculateDuration = (departureTime: string, arrivalTime: string) => {
    const [depHour, depMin] = departureTime.split(':').map(Number);
    const [arrHour, arrMin] = arrivalTime.split(':').map(Number);
    
    let totalMinutes = (arrHour * 60 + arrMin) - (depHour * 60 + depMin);
    if (totalMinutes < 0) totalMinutes += 24 * 60; // Handle next day arrival
    
    const hours = Math.floor(totalMinutes / 60);
    const minutes = totalMinutes % 60;
    
    return `${hours}h${minutes > 0 ? ` ${minutes}min` : ''}`;
  };

  if (routes.length === 0) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.emptyState}>
          <Ionicons name="search-outline" size={80} color="#ccc" />
          <Text style={styles.emptyTitle}>Aucun trajet trouvé</Text>
          <Text style={styles.emptySubtitle}>
            Aucun bus disponible pour {params.origin} → {params.destination}
          </Text>
          <TouchableOpacity 
            style={styles.backButton}
            onPress={() => router.back()}
          >
            <Text style={styles.backButtonText}>Nouvelle recherche</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView contentContainerStyle={styles.scrollContent}>
        {/* Header */}
        <View style={styles.header}>
          <Text style={styles.headerTitle}>
            {params.origin} → {params.destination}
          </Text>
          <View style={styles.headerInfo}>
            <Text style={styles.headerSubtitle}>
              {routes.length} trajet{routes.length > 1 ? 's' : ''} trouvé{routes.length > 1 ? 's' : ''}
            </Text>
            {distance && (
              <View style={styles.distanceContainer}>
                <Ionicons name="navigate-outline" size={14} color="#E6F3FF" />
                <Text style={styles.distanceText}>~{distance} km</Text>
              </View>
            )}
          </View>
        </View>

        {/* Map Toggle */}
        <TouchableOpacity 
          style={styles.mapToggle}
          onPress={() => setShowMap(!showMap)}
        >
          <Ionicons name={showMap ? "map" : "map-outline"} size={20} color="#2E86AB" />
          <Text style={styles.mapToggleText}>
            {showMap ? 'Masquer la carte' : 'Voir sur la carte'}
          </Text>
        </TouchableOpacity>

        {/* Map */}
        {showMap && (
          <View style={styles.mapContainer}>
            <View style={styles.mapPlaceholder}>
              <Ionicons name="map-outline" size={40} color="#2E86AB" />
              <Text style={styles.mapPlaceholderText}>
                {params.origin} → {params.destination}
              </Text>
              {distance && (
                <Text style={styles.mapDistanceText}>
                  Distance: ~{distance} km
                </Text>
              )}
            </View>
          </View>
        )}

        {/* Results */}
        <View style={styles.resultsContainer}>
          {routes.map((route) => (
            <View key={route.id} style={styles.routeCard}>
              {/* Company and Bus Type */}
              <View style={styles.routeHeader}>
                <View style={styles.companyInfo}>
                  <Text style={styles.companyName}>{route.company_name}</Text>
                  <View style={styles.busTypeContainer}>
                    <Ionicons 
                      name={route.bus_type === "VIP" ? "star" : route.bus_type === "Couchettes" ? "bed" : "bus-outline"} 
                      size={16} 
                      color={route.bus_type === "VIP" ? "#FFD700" : route.bus_type === "Couchettes" ? "#9C27B0" : "#666"} 
                    />
                    <Text style={[styles.busType, {
                      color: route.bus_type === "VIP" ? "#FFD700" : route.bus_type === "Couchettes" ? "#9C27B0" : "#666"
                    }]}>
                      {route.bus_type}
                    </Text>
                  </View>
                </View>
                <View style={styles.priceContainer}>
                  <Text style={styles.price}>{route.price.toLocaleString()} FCFA</Text>
                  <Text style={styles.perPerson}>par personne</Text>
                </View>
              </View>

              {/* Time and Duration */}
              <View style={styles.timeContainer}>
                <View style={styles.timeSection}>
                  <Text style={styles.time}>{route.departure_time}</Text>
                  <Text style={styles.city}>{route.origin}</Text>
                </View>
                
                <View style={styles.durationContainer}>
                  <View style={styles.durationLine} />
                  <Text style={styles.duration}>
                    {calculateDuration(route.departure_time, route.arrival_time)}
                  </Text>
                  <Ionicons name="arrow-forward" size={16} color="#2E86AB" />
                </View>
                
                <View style={styles.timeSection}>
                  <Text style={styles.time}>{route.arrival_time}</Text>
                  <Text style={styles.city}>{route.destination}</Text>
                </View>
              </View>

              {/* Seats and Amenities */}
              <View style={styles.detailsContainer}>
                <View style={styles.seatsInfo}>
                  <Ionicons name="people-outline" size={16} color="#666" />
                  <Text style={styles.seatsText}>
                    {route.available_seats} places disponibles
                  </Text>
                </View>
                
                {route.amenities.length > 0 && (
                  <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.amenitiesScroll}>
                    <View style={styles.amenitiesContainer}>
                      {route.amenities.map((amenity, index) => (
                        <View key={index} style={styles.amenityTag}>
                          <Ionicons 
                            name={getAmenityIcon(amenity)} 
                            size={12} 
                            color="#2E86AB" 
                          />
                          <Text style={styles.amenityText}>{amenity}</Text>
                        </View>
                      ))}
                    </View>
                  </ScrollView>
                )}
              </View>

              {/* Book Button */}
              <TouchableOpacity 
                style={[
                  styles.bookButton, 
                  route.available_seats === 0 && styles.disabledButton
                ]}
                onPress={() => handleBooking(route)}
                disabled={route.available_seats === 0}
              >
                <Text style={[
                  styles.bookButtonText,
                  route.available_seats === 0 && styles.disabledButtonText
                ]}>
                  {route.available_seats === 0 ? 'Complet' : 'Réserver'}
                </Text>
              </TouchableOpacity>
            </View>
          ))}
        </View>

        {/* New Search Button */}
        <TouchableOpacity 
          style={styles.newSearchButton}
          onPress={() => router.back()}
        >
          <Ionicons name="search-outline" size={20} color="#2E86AB" />
          <Text style={styles.newSearchText}>Nouvelle recherche</Text>
        </TouchableOpacity>
      </ScrollView>
    </SafeAreaView>
  );
}

// Helper function to get amenity icons
function getAmenityIcon(amenity: string): any {
  switch (amenity.toLowerCase()) {
    case 'climatisation':
      return 'snow-outline';
    case 'wifi':
      return 'wifi-outline';
    case 'toilettes':
      return 'medical-outline';
    case 'collation':
    case 'repas':
      return 'restaurant-outline';
    case 'couchettes':
      return 'bed-outline';
    default:
      return 'checkmark-circle-outline';
  }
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
    fontSize: 20,
    fontWeight: 'bold',
    color: 'white',
  },
  headerInfo: {
    alignItems: 'center',
    marginTop: 8,
  },
  headerSubtitle: {
    fontSize: 14,
    color: '#E6F3FF',
  },
  distanceContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 4,
  },
  distanceText: {
    fontSize: 12,
    color: '#E6F3FF',
    marginLeft: 4,
  },
  mapToggle: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'white',
    marginHorizontal: 16,
    marginTop: 16,
    paddingVertical: 12,
    borderRadius: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 2,
  },
  mapToggleText: {
    color: '#2E86AB',
    fontSize: 14,
    fontWeight: '500',
    marginLeft: 8,
  },
  mapContainer: {
    marginHorizontal: 16,
    marginTop: 16,
    borderRadius: 16,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  resultsContainer: {
    paddingHorizontal: 16,
    marginTop: 16,
  },
  routeCard: {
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
  routeHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 16,
  },
  companyInfo: {
    flex: 1,
  },
  companyName: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
  },
  busTypeContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 4,
  },
  busType: {
    fontSize: 14,
    marginLeft: 4,
    fontWeight: '500',
  },
  priceContainer: {
    alignItems: 'flex-end',
  },
  price: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#2E86AB',
  },
  perPerson: {
    fontSize: 12,
    color: '#666',
    marginTop: 2,
  },
  timeContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 16,
  },
  timeSection: {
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
  durationContainer: {
    flex: 1,
    alignItems: 'center',
    position: 'relative',
  },
  durationLine: {
    height: 2,
    backgroundColor: '#ddd',
    width: '80%',
    position: 'absolute',
    top: '50%',
  },
  duration: {
    backgroundColor: 'white',
    paddingHorizontal: 8,
    fontSize: 12,
    color: '#2E86AB',
    fontWeight: '500',
  },
  detailsContainer: {
    marginBottom: 16,
  },
  seatsInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  seatsText: {
    fontSize: 14,
    color: '#666',
    marginLeft: 4,
  },
  amenitiesScroll: {
    marginTop: 4,
  },
  amenitiesContainer: {
    flexDirection: 'row',
  },
  amenityTag: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#E8F4FD',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
    marginRight: 8,
  },
  amenityText: {
    fontSize: 12,
    color: '#2E86AB',
    fontWeight: '500',
    marginLeft: 4,
  },
  bookButton: {
    backgroundColor: '#2E86AB',
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: 'center',
  },
  disabledButton: {
    backgroundColor: '#ccc',
  },
  bookButtonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: '600',
  },
  disabledButtonText: {
    color: '#666',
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
  emptyState: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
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
  backButton: {
    backgroundColor: '#2E86AB',
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 12,
    marginTop: 24,
  },
  backButtonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: '600',
  },
  mapPlaceholder: {
    alignItems: 'center',
    justifyContent: 'center',
    padding: 32,
    backgroundColor: '#f8f9fa',
  },
  mapPlaceholderText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#2E86AB',
    marginTop: 12,
    textAlign: 'center',
  },
  mapDistanceText: {
    fontSize: 14,
    color: '#666',
    marginTop: 8,
    textAlign: 'center',
  },
});