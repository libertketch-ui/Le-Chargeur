import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  SafeAreaView,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Alert
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import axios from 'axios';
import Constants from 'expo-constants';
import { CITY_NAMES, CITIES_BY_REGION, getDistanceBetweenCities } from '../../data/cameroonCities';

const API_URL = Constants.expoConfig?.extra?.apiUrl || process.env.EXPO_PUBLIC_BACKEND_URL;

const POPULAR_ROUTES = [
  { origin: 'Yaoundé', destination: 'Douala', price: 4500, description: 'Trajet le plus demandé' },
  { origin: 'Douala', destination: 'Bafoussam', price: 3500, description: 'Départs fréquents' },
  { origin: 'Yaoundé', destination: 'Bertoua', price: 5000, description: 'Bus VIP disponibles' },
  { origin: 'Garoua', destination: 'Maroua', price: 2500, description: 'Route du Nord' },
  { origin: 'Bamenda', destination: 'Bafoussam', price: 2000, description: 'Région de l\'Ouest' },
  { origin: 'Ebolowa', destination: 'Kribi', price: 3000, description: 'Vers la côte' },
];

export default function SearchScreen() {
  const [origin, setOrigin] = useState('');
  const [destination, setDestination] = useState('');
  const [showOriginSuggestions, setShowOriginSuggestions] = useState(false);
  const [showDestinationSuggestions, setShowDestinationSuggestions] = useState(false);
  const [loading, setLoading] = useState(false);
  const [showMap, setShowMap] = useState(false);
  const router = useRouter();

  const handleSearch = async () => {
    if (!origin.trim() || !destination.trim()) {
      Alert.alert('Erreur', 'Veuillez sélectionner une ville de départ et d\'arrivée');
      return;
    }

    if (origin.toLowerCase() === destination.toLowerCase()) {
      Alert.alert('Erreur', 'La ville de départ et d\'arrivée doivent être différentes');
      return;
    }

    // Vérifier que les villes existent dans notre base
    if (!CITY_NAMES.includes(origin) || !CITY_NAMES.includes(destination)) {
      Alert.alert('Erreur', 'Une ou plusieurs villes sélectionnées ne sont pas disponibles');
      return;
    }

    setLoading(true);
    try {
      const response = await axios.get(`${API_URL}/api/routes/search`, {
        params: { origin: origin.trim(), destination: destination.trim() }
      });

      // Navigate to results with the search data
      router.push({
        pathname: '/results',
        params: { 
          origin: origin.trim(), 
          destination: destination.trim(), 
          routes: JSON.stringify(response.data) 
        }
      });
    } catch (error) {
      console.error('Search error:', error);
      Alert.alert('Erreur', 'Erreur lors de la recherche. Veuillez réessayer.');
    } finally {
      setLoading(false);
    }
  };

  const selectCity = (city: string, type: 'origin' | 'destination') => {
    if (type === 'origin') {
      setOrigin(city);
      setShowOriginSuggestions(false);
    } else {
      setDestination(city);
      setShowDestinationSuggestions(false);
    }
    
    // Afficher la carte si les deux villes sont sélectionnées
    if ((type === 'origin' && destination) || (type === 'destination' && origin)) {
      setShowMap(true);
    }
  };

  const swapCities = () => {
    const temp = origin;
    setOrigin(destination);
    setDestination(temp);
  };

  const getFilteredCities = (input: string) => {
    return CITY_NAMES.filter(city => 
      city.toLowerCase().includes(input.toLowerCase())
    ).slice(0, 8); // Limiter à 8 suggestions
  };

  const selectPopularRoute = (route: typeof POPULAR_ROUTES[0]) => {
    setOrigin(route.origin);
    setDestination(route.destination);
    setShowMap(true);
  };

  const distance = origin && destination ? getDistanceBetweenCities(origin, destination) : null;

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView contentContainerStyle={styles.scrollContent}>
        {/* Header */}
        <View style={styles.header}>
          <Text style={styles.headerTitle}>Rechercher un trajet</Text>
          <Text style={styles.headerSubtitle}>
            Plus de {CITY_NAMES.length} villes à travers le Cameroun
          </Text>
        </View>

        {/* Search Form */}
        <View style={styles.searchCard}>
          {/* Origin Input */}
          <View style={styles.inputSection}>
            <View style={styles.inputContainer}>
              <Ionicons name="radio-button-on" size={20} color="#4CAF50" />
              <TextInput
                style={styles.input}
                placeholder="Ville de départ"
                value={origin}
                onChangeText={(text) => {
                  setOrigin(text);
                  setShowOriginSuggestions(text.length > 0);
                }}
                onFocus={() => setShowOriginSuggestions(origin.length > 0)}
                onBlur={() => setTimeout(() => setShowOriginSuggestions(false), 200)}
              />
            </View>
            
            {showOriginSuggestions && (
              <View style={styles.suggestionsContainer}>
                <ScrollView style={styles.suggestionsList} keyboardShouldPersistTaps="handled">
                  {getFilteredCities(origin).map((city, index) => (
                    <TouchableOpacity 
                      key={index} 
                      style={styles.suggestionItem}
                      onPress={() => selectCity(city, 'origin')}
                    >
                      <Text style={styles.suggestionText}>{city}</Text>
                      <Text style={styles.suggestionRegion}>
                        {CITIES_BY_REGION[Object.keys(CITIES_BY_REGION).find(region => 
                          CITIES_BY_REGION[region].some(c => c.name === city)
                        ) || '']?.[0]?.region}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </ScrollView>
              </View>
            )}
          </View>

          {/* Swap Button */}
          <View style={styles.swapContainer}>
            <TouchableOpacity style={styles.swapButton} onPress={swapCities}>
              <Ionicons name="swap-vertical" size={24} color="#2E86AB" />
            </TouchableOpacity>
          </View>

          {/* Destination Input */}
          <View style={styles.inputSection}>
            <View style={styles.inputContainer}>
              <Ionicons name="location" size={20} color="#f44336" />
              <TextInput
                style={styles.input}
                placeholder="Ville d'arrivée"
                value={destination}
                onChangeText={(text) => {
                  setDestination(text);
                  setShowDestinationSuggestions(text.length > 0);
                }}
                onFocus={() => setShowDestinationSuggestions(destination.length > 0)}
                onBlur={() => setTimeout(() => setShowDestinationSuggestions(false), 200)}
              />
            </View>
            
            {showDestinationSuggestions && (
              <View style={styles.suggestionsContainer}>
                <ScrollView style={styles.suggestionsList} keyboardShouldPersistTaps="handled">
                  {getFilteredCities(destination).map((city, index) => (
                    <TouchableOpacity 
                      key={index} 
                      style={styles.suggestionItem}
                      onPress={() => selectCity(city, 'destination')}
                    >
                      <Text style={styles.suggestionText}>{city}</Text>
                      <Text style={styles.suggestionRegion}>
                        {CITIES_BY_REGION[Object.keys(CITIES_BY_REGION).find(region => 
                          CITIES_BY_REGION[region].some(c => c.name === city)
                        ) || '']?.[0]?.region}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </ScrollView>
              </View>
            )}
          </View>

          {/* Distance Info */}
          {distance && (
            <View style={styles.distanceContainer}>
              <Ionicons name="navigate-outline" size={16} color="#2E86AB" />
              <Text style={styles.distanceText}>Distance: ~{distance} km</Text>
            </View>
          )}

          {/* Search Button */}
          <TouchableOpacity 
            style={[styles.searchButton, loading && styles.disabledButton]}
            onPress={handleSearch}
            disabled={loading}
          >
            <Ionicons name="search" size={20} color="white" />
            <Text style={styles.searchButtonText}>
              {loading ? 'Recherche...' : 'Rechercher'}
            </Text>
          </TouchableOpacity>
        </View>

        {/* Map */}
        {showMap && origin && destination && distance && (
          <View style={styles.mapContainer}>
            <View style={styles.mapHeader}>
              <Text style={styles.mapTitle}>Aperçu du trajet</Text>
              <TouchableOpacity onPress={() => setShowMap(false)}>
                <Ionicons name="close-circle-outline" size={24} color="#666" />
              </TouchableOpacity>
            </View>
            <View style={styles.mapPlaceholder}>
              <Ionicons name="map-outline" size={40} color="#2E86AB" />
              <Text style={styles.mapPlaceholderText}>
                {origin} → {destination}
              </Text>
              <Text style={styles.mapDistanceText}>
                Distance: ~{distance} km
              </Text>
            </View>
          </View>
        )}

        {/* Popular Routes */}
        <View style={styles.popularSection}>
          <Text style={styles.sectionTitle}>Trajets populaires</Text>
          
          {POPULAR_ROUTES.map((route, index) => (
            <TouchableOpacity 
              key={index}
              style={styles.popularRoute}
              onPress={() => selectPopularRoute(route)}
            >
              <View style={styles.routeInfo}>
                <Text style={styles.routeText}>
                  {route.origin} → {route.destination}
                </Text>
                <Text style={styles.routeDesc}>{route.description}</Text>
                <Text style={styles.routeDistance}>
                  ~{getDistanceBetweenCities(route.origin, route.destination)} km
                </Text>
              </View>
              <Text style={styles.routePrice}>{route.price.toLocaleString()} FCFA</Text>
            </TouchableOpacity>
          ))}
        </View>

        {/* Cities by Region */}
        <View style={styles.regionsSection}>
          <Text style={styles.sectionTitle}>Villes par région</Text>
          
          <ScrollView horizontal showsHorizontalScrollIndicator={false}>
            {Object.entries(CITIES_BY_REGION).map(([region, cities]) => (
              <TouchableOpacity key={region} style={styles.regionCard}>
                <Text style={styles.regionName}>{region}</Text>
                <Text style={styles.regionCount}>{cities.length} villes</Text>
              </TouchableOpacity>
            ))}
          </ScrollView>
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
  inputSection: {
    marginBottom: 16,
    position: 'relative',
  },
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 12,
    paddingHorizontal: 16,
    backgroundColor: '#f9f9f9',
  },
  input: {
    flex: 1,
    paddingVertical: 16,
    paddingLeft: 12,
    fontSize: 16,
  },
  suggestionsContainer: {
    backgroundColor: 'white',
    borderWidth: 1,
    borderColor: '#ddd',
    borderTopWidth: 0,
    borderBottomLeftRadius: 12,
    borderBottomRightRadius: 12,
    position: 'absolute',
    top: 52,
    left: 0,
    right: 0,
    zIndex: 1000,
    elevation: 5,
    maxHeight: 200,
  },
  suggestionsList: {
    maxHeight: 200,
  },
  suggestionItem: {
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#eee',
  },
  suggestionText: {
    fontSize: 16,
    color: '#333',
    fontWeight: '500',
  },
  suggestionRegion: {
    fontSize: 12,
    color: '#666',
    marginTop: 2,
  },
  swapContainer: {
    alignItems: 'center',
    marginVertical: 8,
  },
  swapButton: {
    backgroundColor: '#f0f8ff',
    padding: 8,
    borderRadius: 20,
  },
  distanceContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#E8F4FD',
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 8,
    marginBottom: 16,
  },
  distanceText: {
    fontSize: 14,
    color: '#2E86AB',
    fontWeight: '500',
    marginLeft: 4,
  },
  searchButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#2E86AB',
    paddingVertical: 16,
    borderRadius: 12,
    marginTop: 8,
  },
  disabledButton: {
    opacity: 0.6,
  },
  searchButtonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: '600',
    marginLeft: 8,
  },
  mapContainer: {
    backgroundColor: 'white',
    marginHorizontal: 16,
    marginBottom: 16,
    borderRadius: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
    overflow: 'hidden',
  },
  mapHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#eee',
  },
  mapTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
  },
  popularSection: {
    paddingHorizontal: 16,
    marginBottom: 16,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#2E86AB',
    marginBottom: 16,
  },
  popularRoute: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: 'white',
    padding: 16,
    borderRadius: 12,
    marginBottom: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 2,
  },
  routeInfo: {
    flex: 1,
  },
  routeText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
  },
  routeDesc: {
    fontSize: 14,
    color: '#666',
    marginTop: 2,
  },
  routeDistance: {
    fontSize: 12,
    color: '#2E86AB',
    marginTop: 2,
  },
  routePrice: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#2E86AB',
  },
  regionsSection: {
    paddingHorizontal: 16,
  },
  regionCard: {
    backgroundColor: 'white',
    padding: 16,
    borderRadius: 12,
    marginRight: 12,
    alignItems: 'center',
    minWidth: 100,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 2,
  },
  regionName: {
    fontSize: 14,
    fontWeight: '600',
    color: '#333',
    textAlign: 'center',
  },
  regionCount: {
    fontSize: 12,
    color: '#666',
    marginTop: 4,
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