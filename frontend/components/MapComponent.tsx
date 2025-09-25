import React, { useEffect, useState } from 'react';
import { View, StyleSheet, Text, Alert, Platform } from 'react-native';
import MapView, { Marker, Polyline, PROVIDER_GOOGLE } from 'react-native-maps';
import * as Location from 'expo-location';
import { getCityCoordinates, getDistanceBetweenCities } from '../data/cameroonCities';
import { Ionicons } from '@expo/vector-icons';

interface MapComponentProps {
  origin?: string;
  destination?: string;
  showRoute?: boolean;
  height?: number;
}

export default function MapComponent({ 
  origin, 
  destination, 
  showRoute = true, 
  height = 300 
}: MapComponentProps) {
  const [locationPermission, setLocationPermission] = useState<boolean>(false);
  const [userLocation, setUserLocation] = useState<Location.LocationObject | null>(null);
  const [mapRegion, setMapRegion] = useState({
    latitude: 7.3697, // Centre du Cameroun
    longitude: 12.3547,
    latitudeDelta: 8,
    longitudeDelta: 8,
  });

  useEffect(() => {
    requestLocationPermission();
  }, []);

  useEffect(() => {
    if (origin && destination) {
      updateMapRegionForRoute();
    }
  }, [origin, destination]);

  const requestLocationPermission = async () => {
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert(
          'Permission refusée',
          'L\'accès à la localisation est nécessaire pour afficher votre position sur la carte.'
        );
        return;
      }

      setLocationPermission(true);
      
      // Obtenir la position actuelle
      const location = await Location.getCurrentPositionAsync({});
      setUserLocation(location);
    } catch (error) {
      console.error('Erreur de géolocalisation:', error);
    }
  };

  const updateMapRegionForRoute = () => {
    if (!origin || !destination) return;

    const originCoords = getCityCoordinates(origin);
    const destinationCoords = getCityCoordinates(destination);

    if (originCoords && destinationCoords) {
      // Calculer la région qui englobe les deux villes
      const minLat = Math.min(originCoords.latitude, destinationCoords.latitude);
      const maxLat = Math.max(originCoords.latitude, destinationCoords.latitude);
      const minLon = Math.min(originCoords.longitude, destinationCoords.longitude);
      const maxLon = Math.max(originCoords.longitude, destinationCoords.longitude);

      const latDelta = (maxLat - minLat) * 1.5; // Ajouter une marge
      const lonDelta = (maxLon - minLon) * 1.5;

      setMapRegion({
        latitude: (minLat + maxLat) / 2,
        longitude: (minLon + maxLon) / 2,
        latitudeDelta: Math.max(latDelta, 0.5), // Minimum zoom
        longitudeDelta: Math.max(lonDelta, 0.5),
      });
    }
  };

  const getRouteCoordinates = () => {
    if (!origin || !destination || !showRoute) return [];

    const originCoords = getCityCoordinates(origin);
    const destinationCoords = getCityCoordinates(destination);

    if (originCoords && destinationCoords) {
      return [
        {
          latitude: originCoords.latitude,
          longitude: originCoords.longitude,
        },
        {
          latitude: destinationCoords.latitude,
          longitude: destinationCoords.longitude,
        },
      ];
    }
    return [];
  };

  const getDistance = () => {
    if (origin && destination) {
      return getDistanceBetweenCities(origin, destination);
    }
    return null;
  };

  const originCoords = origin ? getCityCoordinates(origin) : null;
  const destinationCoords = destination ? getCityCoordinates(destination) : null;
  const routeCoords = getRouteCoordinates();
  const distance = getDistance();

  return (
    <View style={[styles.container, { height }]}>
      <MapView
        style={styles.map}
        region={mapRegion}
        provider={Platform.OS === 'android' ? PROVIDER_GOOGLE : undefined}
        showsUserLocation={locationPermission}
        showsMyLocationButton={locationPermission}
      >
        {/* Marqueur de départ */}
        {originCoords && (
          <Marker
            coordinate={{
              latitude: originCoords.latitude,
              longitude: originCoords.longitude,
            }}
            title={origin}
            description="Ville de départ"
            pinColor="green"
          />
        )}

        {/* Marqueur d'arrivée */}
        {destinationCoords && (
          <Marker
            coordinate={{
              latitude: destinationCoords.latitude,
              longitude: destinationCoords.longitude,
            }}
            title={destination}
            description="Ville d'arrivée"
            pinColor="red"
          />
        )}

        {/* Ligne de trajet */}
        {routeCoords.length === 2 && (
          <Polyline
            coordinates={routeCoords}
            strokeColor="#2E86AB"
            strokeWidth={3}
            lineDashPattern={[5, 5]}
          />
        )}
      </MapView>

      {/* Informations de distance */}
      {distance && (
        <View style={styles.distanceInfo}>
          <Ionicons name="navigate-outline" size={16} color="#2E86AB" />
          <Text style={styles.distanceText}>
            Distance approximative: {distance} km
          </Text>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    borderRadius: 12,
    overflow: 'hidden',
    backgroundColor: '#f5f5f5',
  },
  map: {
    flex: 1,
  },
  distanceInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    position: 'absolute',
    top: 10,
    right: 10,
    backgroundColor: 'rgba(255, 255, 255, 0.9)',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
  },
  distanceText: {
    fontSize: 12,
    color: '#2E86AB',
    fontWeight: '500',
    marginLeft: 4,
  },
});