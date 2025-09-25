import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  SafeAreaView,
  ScrollView,
  TouchableOpacity,
  Alert,
  Image
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import axios from 'axios';
import Constants from 'expo-constants';

const API_URL = Constants.expoConfig?.extra?.apiUrl || process.env.EXPO_PUBLIC_BACKEND_URL;

interface PendingUser {
  id: string;
  user_type: string;
  full_name: string;
  phone_number: string;
  email?: string;
  company_name?: string;
  transport_license?: string;
  driving_license?: string;
  vehicle_photos: string[];
  vehicle_details?: string;
  created_at: string;
}

export default function AdminPendingScreen() {
  const [pendingUsers, setPendingUsers] = useState<PendingUser[]>([]);
  const [loading, setLoading] = useState(true);
  const router = useRouter();

  useEffect(() => {
    fetchPendingUsers();
  }, []);

  const fetchPendingUsers = async () => {
    try {
      const response = await axios.get(`${API_URL}/api/admin/pending-approvals`);
      setPendingUsers(response.data);
    } catch (error) {
      console.error('Error fetching pending users:', error);
      Alert.alert('Erreur', 'Impossible de charger les demandes en attente');
    } finally {
      setLoading(false);
    }
  };

  const approveUser = async (userId: string, userName: string) => {
    try {
      await axios.post(`${API_URL}/api/admin/approve-user/${userId}`);
      Alert.alert('Succès', `${userName} a été approuvé avec succès`);
      fetchPendingUsers(); // Refresh list
    } catch (error) {
      Alert.alert('Erreur', 'Impossible d\'approuver cet utilisateur');
    }
  };

  const rejectUser = async (userId: string, userName: string) => {
    Alert.alert(
      'Rejeter la demande',
      `Êtes-vous sûr de vouloir rejeter la demande de ${userName} ?`,
      [
        { text: 'Annuler', style: 'cancel' },
        {
          text: 'Rejeter',
          style: 'destructive',
          onPress: async () => {
            try {
              await axios.post(`${API_URL}/api/admin/reject-user/${userId}`, null, {
                params: { reason: 'Documents insuffisants ou non conformes' }
              });
              Alert.alert('Rejeté', `La demande de ${userName} a été rejetée`);
              fetchPendingUsers(); // Refresh list
            } catch (error) {
              Alert.alert('Erreur', 'Impossible de rejeter cet utilisateur');
            }
          }
        }
      ]
    );
  };

  const getUserTypeLabel = (userType: string) => {
    switch (userType) {
      case 'agency':
        return 'Agence de Voyage';
      case 'individual_transporter':
        return 'Transporteur Individuel';
      case 'occasional_transporter':
        return 'Transport Occasionnel';
      default:
        return userType;
    }
  };

  if (loading) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.loadingContainer}>
          <Text style={styles.loadingText}>Chargement des demandes...</Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView contentContainerStyle={styles.scrollContent}>
        <View style={styles.header}>
          <TouchableOpacity onPress={() => router.back()}>
            <Ionicons name="chevron-back" size={24} color="#2E86AB" />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Demandes en attente</Text>
          <View style={styles.badge}>
            <Text style={styles.badgeText}>{pendingUsers.length}</Text>
          </View>
        </View>

        {pendingUsers.length === 0 ? (
          <View style={styles.emptyState}>
            <Ionicons name="checkmark-circle-outline" size={80} color="#4CAF50" />
            <Text style={styles.emptyTitle}>Aucune demande en attente</Text>
            <Text style={styles.emptySubtitle}>
              Toutes les demandes d'inscription ont été traitées
            </Text>
          </View>
        ) : (
          <View style={styles.usersList}>
            {pendingUsers.map((user) => (
              <View key={user.id} style={styles.userCard}>
                <View style={styles.userHeader}>
                  <View style={styles.userInfo}>
                    <Text style={styles.userName}>{user.full_name}</Text>
                    <Text style={styles.userType}>{getUserTypeLabel(user.user_type)}</Text>
                    {user.company_name && (
                      <Text style={styles.companyName}>{user.company_name}</Text>
                    )}
                  </View>
                  <View style={styles.userDate}>
                    <Text style={styles.dateText}>
                      {new Date(user.created_at).toLocaleDateString('fr-FR')}
                    </Text>
                  </View>
                </View>

                <View style={styles.contactInfo}>
                  <View style={styles.contactItem}>
                    <Ionicons name="call-outline" size={16} color="#666" />
                    <Text style={styles.contactText}>{user.phone_number}</Text>
                  </View>
                  {user.email && (
                    <View style={styles.contactItem}>
                      <Ionicons name="mail-outline" size={16} color="#666" />
                      <Text style={styles.contactText}>{user.email}</Text>
                    </View>
                  )}
                </View>

                {/* Documents Section */}
                <View style={styles.documentsSection}>
                  <Text style={styles.documentsTitle}>Documents soumis :</Text>
                  
                  {user.transport_license && (
                    <View style={styles.documentItem}>
                      <Text style={styles.documentLabel}>Autorisation de transport</Text>
                      <Image source={{ uri: user.transport_license }} style={styles.documentImage} />
                    </View>
                  )}

                  {user.driving_license && (
                    <View style={styles.documentItem}>
                      <Text style={styles.documentLabel}>Permis de conduire</Text>
                      <Image source={{ uri: user.driving_license }} style={styles.documentImage} />
                    </View>
                  )}

                  {user.vehicle_photos.length > 0 && (
                    <View style={styles.documentItem}>
                      <Text style={styles.documentLabel}>Photos du véhicule ({user.vehicle_photos.length})</Text>
                      <ScrollView horizontal style={styles.vehiclePhotos}>
                        {user.vehicle_photos.map((photo, index) => (
                          <Image key={index} source={{ uri: photo }} style={styles.vehiclePhoto} />
                        ))}
                      </ScrollView>
                    </View>
                  )}

                  {user.vehicle_details && (
                    <View style={styles.vehicleDetails}>
                      <Text style={styles.vehicleDetailsLabel}>Détails du véhicule :</Text>
                      <Text style={styles.vehicleDetailsText}>{user.vehicle_details}</Text>
                    </View>
                  )}
                </View>

                {/* Action Buttons */}
                <View style={styles.actionButtons}>
                  <TouchableOpacity 
                    style={styles.rejectButton}
                    onPress={() => rejectUser(user.id, user.full_name)}
                  >
                    <Ionicons name="close" size={16} color="white" />
                    <Text style={styles.rejectButtonText}>Rejeter</Text>
                  </TouchableOpacity>

                  <TouchableOpacity 
                    style={styles.approveButton}
                    onPress={() => approveUser(user.id, user.full_name)}
                  >
                    <Ionicons name="checkmark" size={16} color="white" />
                    <Text style={styles.approveButtonText}>Approuver</Text>
                  </TouchableOpacity>
                </View>
              </View>
            ))}
          </View>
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
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 24,
    paddingVertical: 16,
    backgroundColor: 'white',
    borderBottomWidth: 1,
    borderBottomColor: '#eee',
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#2E86AB',
    flex: 1,
    textAlign: 'center',
  },
  badge: {
    backgroundColor: '#ff6b6b',
    borderRadius: 12,
    paddingHorizontal: 8,
    paddingVertical: 4,
    minWidth: 24,
    alignItems: 'center',
  },
  badgeText: {
    color: 'white',
    fontSize: 12,
    fontWeight: 'bold',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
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
    color: '#4CAF50',
    marginTop: 16,
  },
  emptySubtitle: {
    fontSize: 16,
    color: '#666',
    textAlign: 'center',
    marginTop: 8,
  },
  usersList: {
    paddingHorizontal: 16,
    marginTop: 16,
  },
  userCard: {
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
  userHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  userInfo: {
    flex: 1,
  },
  userName: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
  },
  userType: {
    fontSize: 14,
    color: '#2E86AB',
    fontWeight: '500',
    marginTop: 2,
  },
  companyName: {
    fontSize: 14,
    color: '#666',
    marginTop: 2,
    fontStyle: 'italic',
  },
  userDate: {
    alignItems: 'flex-end',
  },
  dateText: {
    fontSize: 12,
    color: '#666',
  },
  contactInfo: {
    marginBottom: 16,
  },
  contactItem: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 4,
  },
  contactText: {
    fontSize: 14,
    color: '#666',
    marginLeft: 8,
  },
  documentsSection: {
    marginBottom: 20,
  },
  documentsTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
    marginBottom: 12,
  },
  documentItem: {
    marginBottom: 12,
  },
  documentLabel: {
    fontSize: 14,
    fontWeight: '500',
    color: '#666',
    marginBottom: 8,
  },
  documentImage: {
    width: '100%',
    height: 120,
    borderRadius: 8,
    backgroundColor: '#f5f5f5',
  },
  vehiclePhotos: {
    marginTop: 8,
  },
  vehiclePhoto: {
    width: 100,
    height: 80,
    borderRadius: 8,
    marginRight: 8,
    backgroundColor: '#f5f5f5',
  },
  vehicleDetails: {
    marginTop: 12,
    padding: 12,
    backgroundColor: '#f9f9f9',
    borderRadius: 8,
  },
  vehicleDetailsLabel: {
    fontSize: 14,
    fontWeight: '500',
    color: '#666',
    marginBottom: 4,
  },
  vehicleDetailsText: {
    fontSize: 14,
    color: '#333',
    lineHeight: 20,
  },
  actionButtons: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  rejectButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#ff6b6b',
    paddingVertical: 12,
    borderRadius: 8,
    marginRight: 8,
  },
  rejectButtonText: {
    color: 'white',
    fontSize: 14,
    fontWeight: '600',
    marginLeft: 4,
  },
  approveButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#4CAF50',
    paddingVertical: 12,
    borderRadius: 8,
    marginLeft: 8,
  },
  approveButtonText: {
    color: 'white',
    fontSize: 14,
    fontWeight: '600',
    marginLeft: 4,
  },
});