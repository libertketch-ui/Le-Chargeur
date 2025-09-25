import React from 'react';
import { Text, View, StyleSheet, TouchableOpacity, SafeAreaView, ScrollView } from "react-native";
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';

export default function Index() {
  const router = useRouter();

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView contentContainerStyle={styles.scrollContent}>
        {/* Header */}
        <View style={styles.header}>
          <Text style={styles.headerTitle}>BusConnect</Text>
          <Text style={styles.headerSubtitle}>Cameroun</Text>
        </View>

        {/* Hero Section */}
        <View style={styles.heroSection}>
          <Ionicons name="bus-outline" size={80} color="#2E86AB" />
          <Text style={styles.heroTitle}>Réservez vos billets</Text>
          <Text style={styles.heroTitle}>de transport interurbain</Text>
          <Text style={styles.heroSubtitle}>Rapide, sécurisé et pratique</Text>
        </View>

        {/* Features */}
        <View style={styles.featuresSection}>
          <View style={styles.featureCard}>
            <Ionicons name="search-outline" size={40} color="#2E86AB" />
            <Text style={styles.featureTitle}>Recherche facile</Text>
            <Text style={styles.featureDesc}>Trouvez rapidement vos trajets</Text>
          </View>

          <View style={styles.featureCard}>
            <Ionicons name="card-outline" size={40} color="#2E86AB" />
            <Text style={styles.featureTitle}>Paiement Mobile Money</Text>
            <Text style={styles.featureDesc}>Orange Money & MTN Money</Text>
          </View>

          <View style={styles.featureCard}>
            <Ionicons name="qr-code-outline" size={40} color="#2E86AB" />
            <Text style={styles.featureTitle}>Billet électronique</Text>
            <Text style={styles.featureDesc}>QR code sécurisé</Text>
          </View>
        </View>

        {/* Action Buttons */}
        <View style={styles.actionSection}>
          <TouchableOpacity 
            style={[styles.actionButton, styles.primaryButton]}
            onPress={() => router.push('/search')}
          >
            <Ionicons name="search" size={20} color="white" />
            <Text style={styles.primaryButtonText}>Rechercher un trajet</Text>
          </TouchableOpacity>

          <TouchableOpacity 
            style={[styles.actionButton, styles.secondaryButton]}
            onPress={() => router.push('/auth/login')}
          >
            <Ionicons name="person-outline" size={20} color="#2E86AB" />
            <Text style={styles.secondaryButtonText}>Se connecter</Text>
          </TouchableOpacity>
        </View>

        {/* Quick Access */}
        <View style={styles.quickAccessSection}>
          <Text style={styles.sectionTitle}>Trajets populaires</Text>
          
          <TouchableOpacity style={styles.routeCard}>
            <View style={styles.routeInfo}>
              <Text style={styles.routeText}>Yaoundé → Douala</Text>
              <Text style={styles.routePrice}>À partir de 4 500 FCFA</Text>
            </View>
            <Ionicons name="chevron-forward" size={20} color="#666" />
          </TouchableOpacity>

          <TouchableOpacity style={styles.routeCard}>
            <View style={styles.routeInfo}>
              <Text style={styles.routeText}>Douala → Bafoussam</Text>
              <Text style={styles.routePrice}>À partir de 3 500 FCFA</Text>
            </View>
            <Ionicons name="chevron-forward" size={20} color="#666" />
          </TouchableOpacity>

          <TouchableOpacity style={styles.routeCard}>
            <View style={styles.routeInfo}>
              <Text style={styles.routeText}>Yaoundé → Bertoua</Text>
              <Text style={styles.routePrice}>À partir de 5 000 FCFA</Text>
            </View>
            <Ionicons name="chevron-forward" size={20} color="#666" />
          </TouchableOpacity>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#f8f9fa",
  },
  scrollContent: {
    paddingBottom: 32,
  },
  header: {
    backgroundColor: "#2E86AB",
    paddingTop: 20,
    paddingBottom: 30,
    paddingHorizontal: 24,
    alignItems: 'center',
  },
  headerTitle: {
    fontSize: 28,
    fontWeight: 'bold',
    color: 'white',
  },
  headerSubtitle: {
    fontSize: 16,
    color: '#E6F3FF',
    marginTop: 4,
  },
  heroSection: {
    alignItems: 'center',
    paddingVertical: 40,
    paddingHorizontal: 24,
    backgroundColor: 'white',
    marginHorizontal: 16,
    marginTop: -20,
    borderRadius: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  heroTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#2E86AB',
    textAlign: 'center',
    lineHeight: 30,
  },
  heroSubtitle: {
    fontSize: 16,
    color: '#666',
    marginTop: 8,
    textAlign: 'center',
  },
  featuresSection: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    marginTop: 32,
  },
  featureCard: {
    flex: 1,
    alignItems: 'center',
    backgroundColor: 'white',
    padding: 16,
    marginHorizontal: 4,
    borderRadius: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 2,
  },
  featureTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: '#2E86AB',
    marginTop: 8,
    textAlign: 'center',
  },
  featureDesc: {
    fontSize: 12,
    color: '#666',
    marginTop: 4,
    textAlign: 'center',
  },
  actionSection: {
    paddingHorizontal: 24,
    marginTop: 32,
  },
  actionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 16,
    borderRadius: 12,
    marginBottom: 12,
  },
  primaryButton: {
    backgroundColor: '#2E86AB',
  },
  secondaryButton: {
    backgroundColor: 'white',
    borderWidth: 2,
    borderColor: '#2E86AB',
  },
  primaryButtonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: '600',
    marginLeft: 8,
  },
  secondaryButtonText: {
    color: '#2E86AB',
    fontSize: 16,
    fontWeight: '600',
    marginLeft: 8,
  },
  quickAccessSection: {
    paddingHorizontal: 24,
    marginTop: 32,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#2E86AB',
    marginBottom: 16,
  },
  routeCard: {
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
  routePrice: {
    fontSize: 14,
    color: '#2E86AB',
    marginTop: 4,
  },
});