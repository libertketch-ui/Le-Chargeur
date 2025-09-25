import React from 'react';
import { Stack } from 'expo-router';
import { AuthProvider } from '../contexts/AuthContext';

export default function RootLayout() {
  return (
    <AuthProvider>
      <Stack>
        <Stack.Screen name="index" options={{ headerShown: false }} />
        <Stack.Screen name="auth/login" options={{ title: 'Connexion' }} />
        <Stack.Screen name="auth/register" options={{ title: 'Inscription' }} />
        <Stack.Screen name="search" options={{ title: 'Rechercher un trajet' }} />
        <Stack.Screen name="results" options={{ title: 'Résultats de recherche' }} />
        <Stack.Screen name="booking" options={{ title: 'Réservation' }} />
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
      </Stack>
    </AuthProvider>
  );
}