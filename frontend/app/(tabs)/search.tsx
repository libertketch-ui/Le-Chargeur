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

const API_URL = Constants.expoConfig?.extra?.apiUrl || process.env.EXPO_PUBLIC_BACKEND_URL;

const POPULAR_CITIES = [
  'Yaoundé', 'Douala', 'Bafoussam', 'Bertoua', 'Garoua', 'Maroua', 
  'Ngaoundéré', 'Bamenda', 'Buea', 'Limbé', 'Kribi', 'Ebolowa'
];

export default function SearchScreen() {
  const [origin, setOrigin] = useState('');
  const [destination, setDestination] = useState('');
  const [showOriginSuggestions, setShowOriginSuggestions] = useState(false);
  const [showDestinationSuggestions, setShowDestinationSuggestions] = useState(false);
  const [loading, setLoading] = useState(false);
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
  };

  const swapCities = () => {
    const temp = origin;
    setOrigin(destination);
    setDestination(temp);
  };

  const getFilteredCities = (input: string) => {
    return POPULAR_CITIES.filter(city => 
      city.toLowerCase().includes(input.toLowerCase())
    );
  };

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView contentContainerStyle={styles.scrollContent}>
        {/* Header */}
        <View style={styles.header}>
          <Text style={styles.headerTitle}>Rechercher un trajet</Text>
          <Text style={styles.headerSubtitle}>Trouvez le bus parfait pour votre voyage</Text>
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
                {getFilteredCities(origin).map((city, index) => (
                  <TouchableOpacity 
                    key={index} 
                    style={styles.suggestionItem}
                    onPress={() => selectCity(city, 'origin')}
                  >
                    <Text style={styles.suggestionText}>{city}</Text>
                  </TouchableOpacity>
                ))}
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
                {getFilteredCities(destination).map((city, index) => (
                  <TouchableOpacity 
                    key={index} 
                    style={styles.suggestionItem}
                    onPress={() => selectCity(city, 'destination')}
                  >
                    <Text style={styles.suggestionText}>{city}</Text>
                  </TouchableOpacity>
                ))}
              </View>
            )}
          </View>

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

        {/* Popular Routes */}
        <View style={styles.popularSection}>
          <Text style={styles.sectionTitle}>Trajets populaires</Text>
          
          <TouchableOpacity 
            style={styles.popularRoute}
            onPress={() => {
              setOrigin('Yaoundé');
              setDestination('Douala');
            }}
          >
            <View style={styles.routeInfo}>
              <Text style={styles.routeText}>Yaoundé → Douala</Text>
              <Text style={styles.routeDesc}>Trajet le plus demandé</Text>
            </View>
            <Text style={styles.routePrice}>4 500 FCFA</Text>
          </TouchableOpacity>

          <TouchableOpacity 
            style={styles.popularRoute}
            onPress={() => {
              setOrigin('Douala');
              setDestination('Bafoussam');
            }}
          >
            <View style={styles.routeInfo}>
              <Text style={styles.routeText}>Douala → Bafoussam</Text>
              <Text style={styles.routeDesc}>Départs fréquents</Text>
            </View>
            <Text style={styles.routePrice}>3 500 FCFA</Text>
          </TouchableOpacity>

          <TouchableOpacity 
            style={styles.popularRoute}
            onPress={() => {
              setOrigin('Yaoundé');
              setDestination('Bertoua');
            }}
          >
            <View style={styles.routeInfo}>
              <Text style={styles.routeText}>Yaoundé → Bertoua</Text>
              <Text style={styles.routeDesc}>Bus VIP disponibles</Text>
            </View>
            <Text style={styles.routePrice}>5 000 FCFA</Text>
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
    fontSize: 16,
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
    maxHeight: 200,
    position: 'absolute',
    top: 52,
    left: 0,
    right: 0,
    zIndex: 1000,
    elevation: 5,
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
  popularSection: {
    paddingHorizontal: 16,
    marginTop: 16,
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
  routePrice: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#2E86AB',
  },
});