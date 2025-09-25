import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  SafeAreaView,
  ScrollView,
  TouchableOpacity,
  Image,
  Alert
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useAuth } from '../../contexts/AuthContext';

interface Offer {
  id: string;
  title: string;
  description: string;
  discount_percentage?: number;
  discount_amount?: number;
  code: string;
  valid_until: string;
  image?: string;
  type: 'discount' | 'cashback' | 'fidelity' | 'carbon_offset';
  terms: string[];
}

const SAMPLE_OFFERS: Offer[] = [
  {
    id: '1',
    title: 'Première réservation',
    description: 'Obtenez 20% de réduction sur votre premier voyage avec BusConnect',
    discount_percentage: 20,
    code: 'BIENVENUE20',
    valid_until: '2024-12-31',
    type: 'discount',
    terms: ['Valable uniquement pour les nouveaux clients', 'Une seule utilisation par compte', 'Non cumulable avec d\'autres offres']
  },
  {
    id: '2',
    title: 'Week-end spécial',
    description: 'Voyagez moins cher les week-ends avec 15% de réduction',
    discount_percentage: 15,
    code: 'WEEKEND15',
    valid_until: '2024-11-30',
    type: 'discount',
    terms: ['Valable du vendredi au dimanche', 'Sur tous les trajets', 'Réservation minimum 24h à l\'avance']
  },
  {
    id: '3',
    title: 'Voyage écologique',
    description: 'Compensez votre empreinte carbone gratuitement sur votre prochain voyage',
    code: 'ECOTRIP',
    valid_until: '2024-12-25',
    type: 'carbon_offset',
    terms: ['Compensation carbone offerte', 'Contribution au reboisement au Cameroun', 'Certificat de compensation fourni']
  },
  {
    id: '4',
    title: 'Fidélité Gold',
    description: 'Cashback de 1000 FCFA après 5 voyages réservés',
    discount_amount: 1000,
    code: 'FIDELITE',
    valid_until: '2024-12-31',
    type: 'fidelity',
    terms: ['Cumul sur 5 voyages consécutifs', 'Cashback automatique', 'Valable sur tous les trajets']
  },
  {
    id: '5',
    title: 'Étudiant',
    description: 'Réduction permanente de 10% pour tous les étudiants',
    discount_percentage: 10,
    code: 'ETUDIANT10',
    valid_until: '2025-06-30',
    type: 'discount',
    terms: ['Carte d\'étudiant requise', 'Valable toute l\'année scolaire', 'Présentation obligatoire à bord']
  },
];

export default function OffersScreen() {
  const { user } = useAuth();
  const router = useRouter();
  const [offers, setOffers] = useState<Offer[]>(SAMPLE_OFFERS);

  const copyCode = (code: string) => {
    // En l'absence de Clipboard, nous affichons une alerte
    Alert.alert('Code promo copié!', `Code: ${code}\nUtilisez ce code lors de votre réservation.`);
  };

  const getOfferIcon = (type: string) => {
    switch (type) {
      case 'discount': return 'pricetag';
      case 'cashback': return 'cash';
      case 'fidelity': return 'star';
      case 'carbon_offset': return 'leaf';
      default: return 'gift';
    }
  };

  const getOfferColor = (type: string) => {
    switch (type) {
      case 'discount': return '#FF6B35';
      case 'cashback': return '#4CAF50';
      case 'fidelity': return '#FFD700';
      case 'carbon_offset': return '#8BC34A';
      default: return '#2E86AB';
    }
  };

  const formatDiscount = (offer: Offer) => {
    if (offer.discount_percentage) {
      return `-${offer.discount_percentage}%`;
    } else if (offer.discount_amount) {
      return `-${offer.discount_amount.toLocaleString()} FCFA`;
    }
    return 'Gratuit';
  };

  const isExpired = (validUntil: string) => {
    return new Date(validUntil) < new Date();
  };

  const daysRemaining = (validUntil: string) => {
    const today = new Date();
    const expiry = new Date(validUntil);
    const diffTime = expiry.getTime() - today.getTime();
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    return diffDays;
  };

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView contentContainerStyle={styles.scrollContent}>
        {/* Header */}
        <View style={styles.header}>
          <Text style={styles.headerTitle}>Offres & Promotions</Text>
          <Text style={styles.headerSubtitle}>
            Économisez sur vos trajets avec nos offres exclusives
          </Text>
        </View>

        {/* Welcome Banner */}
        {user && (
          <View style={styles.welcomeBanner}>
            <View style={styles.bannerContent}>
              <Text style={styles.welcomeText}>Bonjour {user.full_name} !</Text>
              <Text style={styles.bannerSubtext}>
                Découvrez nos offres personnalisées pour vous
              </Text>
            </View>
            <Ionicons name="gift-outline" size={40} color="#FFD700" />
          </View>
        )}

        {/* Offers List */}
        <View style={styles.offersContainer}>
          {offers.map((offer) => {
            const expired = isExpired(offer.valid_until);
            const remaining = daysRemaining(offer.valid_until);
            
            return (
              <View key={offer.id} style={[styles.offerCard, expired && styles.expiredCard]}>
                {/* Offer Header */}
                <View style={styles.offerHeader}>
                  <View style={styles.offerTitleSection}>
                    <View style={[styles.offerIcon, { backgroundColor: getOfferColor(offer.type) }]}>
                      <Ionicons 
                        name={getOfferIcon(offer.type)} 
                        size={20} 
                        color="white" 
                      />
                    </View>
                    <View style={styles.offerTitleContainer}>
                      <Text style={styles.offerTitle}>{offer.title}</Text>
                      {!expired && remaining <= 7 && (
                        <Text style={styles.urgentText}>
                          Plus que {remaining} jour{remaining > 1 ? 's' : ''} !
                        </Text>
                      )}
                    </View>
                  </View>
                  <View style={[styles.discountBadge, { backgroundColor: getOfferColor(offer.type) }]}>
                    <Text style={styles.discountText}>{formatDiscount(offer)}</Text>
                  </View>
                </View>

                {/* Offer Description */}
                <Text style={styles.offerDescription}>{offer.description}</Text>

                {/* Offer Code */}
                <View style={styles.codeSection}>
                  <View style={styles.codeContainer}>
                    <Text style={styles.codeLabel}>Code promo:</Text>
                    <Text style={styles.codeText}>{offer.code}</Text>
                  </View>
                  <TouchableOpacity 
                    style={[styles.copyButton, expired && styles.disabledButton]}
                    onPress={() => copyCode(offer.code)}
                    disabled={expired}
                  >
                    <Ionicons name="copy-outline" size={16} color={expired ? "#ccc" : "#2E86AB"} />
                    <Text style={[styles.copyButtonText, expired && styles.disabledText]}>
                      Copier
                    </Text>
                  </TouchableOpacity>
                </View>

                {/* Terms & Validity */}
                <View style={styles.termsSection}>
                  <Text style={styles.validityText}>
                    Valable jusqu'au {new Date(offer.valid_until).toLocaleDateString('fr-FR')}
                  </Text>
                  
                  {offer.terms.length > 0 && (
                    <View style={styles.termsList}>
                      <Text style={styles.termsTitle}>Conditions:</Text>
                      {offer.terms.map((term, index) => (
                        <Text key={index} style={styles.termItem}>• {term}</Text>
                      ))}
                    </View>
                  )}
                </View>

                {/* Action Button */}
                <TouchableOpacity 
                  style={[styles.useOfferButton, expired && styles.disabledButton]}
                  onPress={() => {
                    if (!expired) {
                      router.push('/(tabs)/search');
                    }
                  }}
                  disabled={expired}
                >
                  <Text style={[styles.useOfferButtonText, expired && styles.disabledText]}>
                    {expired ? 'Offre expirée' : 'Utiliser cette offre'}
                  </Text>
                </TouchableOpacity>

                {expired && (
                  <View style={styles.expiredOverlay}>
                    <Ionicons name="time-outline" size={24} color="#999" />
                    <Text style={styles.expiredText}>Expirée</Text>
                  </View>
                )}
              </View>
            );
          })}
        </View>

        {/* Newsletter Signup */}
        <View style={styles.newsletterSection}>
          <Ionicons name="mail-outline" size={40} color="#2E86AB" />
          <Text style={styles.newsletterTitle}>Restez informé</Text>
          <Text style={styles.newsletterDesc}>
            Recevez nos meilleures offres directement par email ou SMS
          </Text>
          <TouchableOpacity style={styles.subscribeButton}>
            <Text style={styles.subscribeText}>S'abonner aux notifications</Text>
          </TouchableOpacity>
        </View>

        {/* Carbon Offset Info */}
        <View style={styles.carbonSection}>
          <View style={styles.carbonHeader}>
            <Ionicons name="leaf" size={32} color="#4CAF50" />
            <Text style={styles.carbonTitle}>Voyage Responsable</Text>
          </View>
          <Text style={styles.carbonDesc}>
            Compensez automatiquement votre empreinte carbone en réservant avec BusConnect. 
            Nous plantons un arbre pour chaque voyage réservé !
          </Text>
          <View style={styles.carbonStats}>
            <View style={styles.carbonStat}>
              <Text style={styles.carbonNumber}>2,847</Text>
              <Text style={styles.carbonLabel}>Arbres plantés</Text>
            </View>
            <View style={styles.carbonStat}>
              <Text style={styles.carbonNumber}>12.5T</Text>
              <Text style={styles.carbonLabel}>CO₂ compensé</Text>
            </View>
          </View>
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
  welcomeBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#4CAF50',
    marginHorizontal: 16,
    marginTop: 16,
    padding: 20,
    borderRadius: 16,
  },
  bannerContent: {
    flex: 1,
  },
  welcomeText: {
    fontSize: 18,
    fontWeight: 'bold',
    color: 'white',
  },
  bannerSubtext: {
    fontSize: 14,
    color: 'rgba(255, 255, 255, 0.9)',
    marginTop: 4,
  },
  offersContainer: {
    paddingHorizontal: 16,
    marginTop: 16,
  },
  offerCard: {
    backgroundColor: 'white',
    borderRadius: 16,
    padding: 20,
    marginBottom: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
    position: 'relative',
  },
  expiredCard: {
    opacity: 0.6,
  },
  offerHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 12,
  },
  offerTitleSection: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  offerIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  offerTitleContainer: {
    flex: 1,
  },
  offerTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#333',
  },
  urgentText: {
    fontSize: 12,
    color: '#FF6B35',
    fontWeight: '500',
    marginTop: 2,
  },
  discountBadge: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
  },
  discountText: {
    color: 'white',
    fontSize: 14,
    fontWeight: 'bold',
  },
  offerDescription: {
    fontSize: 14,
    color: '#666',
    lineHeight: 20,
    marginBottom: 16,
  },
  codeSection: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#f8f9fa',
    padding: 12,
    borderRadius: 8,
    marginBottom: 16,
  },
  codeContainer: {
    flex: 1,
  },
  codeLabel: {
    fontSize: 12,
    color: '#666',
  },
  codeText: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#2E86AB',
    fontFamily: 'monospace',
  },
  copyButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: '#2E86AB',
  },
  copyButtonText: {
    color: '#2E86AB',
    fontSize: 12,
    marginLeft: 4,
  },
  termsSection: {
    marginBottom: 16,
  },
  validityText: {
    fontSize: 12,
    color: '#666',
    marginBottom: 8,
  },
  termsList: {
    marginTop: 8,
  },
  termsTitle: {
    fontSize: 12,
    fontWeight: '600',
    color: '#333',
    marginBottom: 4,
  },
  termItem: {
    fontSize: 11,
    color: '#666',
    lineHeight: 16,
  },
  useOfferButton: {
    backgroundColor: '#2E86AB',
    paddingVertical: 12,
    borderRadius: 8,
    alignItems: 'center',
  },
  useOfferButtonText: {
    color: 'white',
    fontSize: 14,
    fontWeight: '600',
  },
  disabledButton: {
    backgroundColor: '#f5f5f5',
    borderColor: '#ccc',
  },
  disabledText: {
    color: '#999',
  },
  expiredOverlay: {
    position: 'absolute',
    top: 16,
    right: 16,
    alignItems: 'center',
    opacity: 0.7,
  },
  expiredText: {
    fontSize: 12,
    color: '#999',
    marginTop: 2,
  },
  newsletterSection: {
    backgroundColor: 'white',
    marginHorizontal: 16,
    marginBottom: 16,
    padding: 24,
    borderRadius: 16,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 2,
  },
  newsletterTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
    marginTop: 12,
  },
  newsletterDesc: {
    fontSize: 14,
    color: '#666',
    textAlign: 'center',
    marginTop: 8,
    lineHeight: 20,
  },
  subscribeButton: {
    backgroundColor: '#2E86AB',
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 8,
    marginTop: 16,
  },
  subscribeText: {
    color: 'white',
    fontSize: 14,
    fontWeight: '600',
  },
  carbonSection: {
    backgroundColor: '#f0f8ff',
    marginHorizontal: 16,
    padding: 24,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#e8f4f8',
  },
  carbonHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  carbonTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#4CAF50',
    marginLeft: 12,
  },
  carbonDesc: {
    fontSize: 14,
    color: '#666',
    lineHeight: 20,
    marginBottom: 16,
  },
  carbonStats: {
    flexDirection: 'row',
    justifyContent: 'space-around',
  },
  carbonStat: {
    alignItems: 'center',
  },
  carbonNumber: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#4CAF50',
  },
  carbonLabel: {
    fontSize: 12,
    color: '#666',
    marginTop: 4,
  },
});