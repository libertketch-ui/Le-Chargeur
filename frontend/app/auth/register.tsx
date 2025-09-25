import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  SafeAreaView,
  Alert,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  Image
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import * as ImagePicker from 'expo-image-picker';
import axios from 'axios';
import { useAuth } from '../../contexts/AuthContext';
import Constants from 'expo-constants';

const API_URL = Constants.expoConfig?.extra?.apiUrl || process.env.EXPO_PUBLIC_BACKEND_URL;

type UserType = 'client' | 'agency' | 'individual_transporter' | 'occasional_transporter';

interface FormData {
  userType: UserType;
  fullName: string;
  phoneNumber: string;
  email?: string;
  password: string;
  confirmPassword: string;
  
  // Pour les transporteurs
  companyName?: string;
  transportLicense?: string;
  drivingLicense?: string;
  vehiclePhotos: string[];
  vehicleDetails?: string;
  
  // Pour validation
  verificationMethod: 'sms' | 'email';
}

const USER_TYPES = [
  { key: 'client' as UserType, label: 'Client (Passager)', icon: 'person-outline' },
  { key: 'agency' as UserType, label: 'Agence de Voyage', icon: 'business-outline' },
  { key: 'individual_transporter' as UserType, label: 'Particulier Transporteur', icon: 'car-outline' },
  { key: 'occasional_transporter' as UserType, label: 'Transport Occasionnel', icon: 'time-outline' }
];

export default function RegisterScreen() {
  const [formData, setFormData] = useState<FormData>({
    userType: 'client',
    fullName: '',
    phoneNumber: '',
    email: '',
    password: '',
    confirmPassword: '',
    vehiclePhotos: [],
    verificationMethod: 'sms'
  });
  
  const [step, setStep] = useState(1);
  const [loading, setLoading] = useState(false);
  const [documents, setDocuments] = useState({
    transportLicense: null as string | null,
    drivingLicense: null as string | null,
  });
  
  const router = useRouter();
  const { login } = useAuth();

  const updateFormData = (field: keyof FormData, value: any) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  const selectUserType = (userType: UserType) => {
    updateFormData('userType', userType);
    setStep(2);
  };

  const pickImage = async (documentType: 'transport' | 'driving' | 'vehicle') => {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== 'granted') {
      Alert.alert('Permission refusée', 'Nous avons besoin d\'accéder à vos photos');
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      aspect: [4, 3],
      quality: 0.8,
      base64: true,
    });

    if (!result.canceled && result.assets[0].base64) {
      const base64Image = `data:image/jpeg;base64,${result.assets[0].base64}`;
      
      if (documentType === 'vehicle') {
        setFormData(prev => ({
          ...prev,
          vehiclePhotos: [...prev.vehiclePhotos, base64Image]
        }));
      } else if (documentType === 'transport') {
        setDocuments(prev => ({ ...prev, transportLicense: base64Image }));
        updateFormData('transportLicense', base64Image);
      } else if (documentType === 'driving') {
        setDocuments(prev => ({ ...prev, drivingLicense: base64Image }));
        updateFormData('drivingLicense', base64Image);
      }
    }
  };

  const removeVehiclePhoto = (index: number) => {
    setFormData(prev => ({
      ...prev,
      vehiclePhotos: prev.vehiclePhotos.filter((_, i) => i !== index)
    }));
  };

  const validateForm = (): boolean => {
    const { fullName, phoneNumber, password, confirmPassword, userType, email } = formData;

    if (!fullName.trim() || !phoneNumber.trim() || !password || !confirmPassword) {
      Alert.alert('Erreur', 'Veuillez remplir tous les champs obligatoires');
      return false;
    }

    if (password !== confirmPassword) {
      Alert.alert('Erreur', 'Les mots de passe ne correspondent pas');
      return false;
    }

    if (password.length < 6) {
      Alert.alert('Erreur', 'Le mot de passe doit contenir au moins 6 caractères');
      return false;
    }

    // Validation pour les transporteurs
    if (userType === 'agency') {
      if (!formData.companyName || !formData.transportLicense) {
        Alert.alert('Erreur', 'Nom de l\'agence et autorisation de transport requis');
        return false;
      }
    }

    if (userType === 'individual_transporter' || userType === 'occasional_transporter') {
      if (!formData.drivingLicense || formData.vehiclePhotos.length === 0) {
        Alert.alert('Erreur', 'Permis de conduire et photos du véhicule requis');
        return false;
      }
    }

    // Validation méthode de vérification
    if (formData.verificationMethod === 'email' && !email?.trim()) {
      Alert.alert('Erreur', 'Adresse email requise pour la vérification par email');
      return false;
    }

    return true;
  };

  const handleRegister = async () => {
    if (!validateForm()) return;

    setLoading(true);
    try {
      const registrationData = {
        user_type: formData.userType,
        full_name: formData.fullName,
        phone_number: formData.phoneNumber,
        email: formData.email,
        password: formData.password,
        verification_method: formData.verificationMethod,
        
        // Données spécifiques aux transporteurs
        company_name: formData.companyName,
        transport_license: formData.transportLicense,
        driving_license: formData.drivingLicense,
        vehicle_photos: formData.vehiclePhotos,
        vehicle_details: formData.vehicleDetails,
      };

      const response = await axios.post(`${API_URL}/api/auth/register-extended`, registrationData);

      if (response.data.requires_verification) {
        Alert.alert(
          'Vérification requise',
          `Un code de vérification a été envoyé ${formData.verificationMethod === 'sms' ? 'par SMS' : 'par email'}. Veuillez le saisir pour continuer.`,
          [
            {
              text: 'OK',
              onPress: () => router.push({
                pathname: '/auth/verify',
                params: { 
                  userId: response.data.user_id,
                  method: formData.verificationMethod,
                  contact: formData.verificationMethod === 'sms' ? formData.phoneNumber : formData.email
                }
              })
            }
          ]
        );
      } else if (response.data.requires_admin_approval) {
        Alert.alert(
          'En attente de validation',
          'Votre inscription a été soumise avec succès. Vos documents sont en cours de validation par notre équipe. Vous recevrez une notification dès l\'approbation.',
          [
            {
              text: 'OK',
              onPress: () => router.replace('/')
            }
          ]
        );
      } else {
        // Inscription directe pour les clients
        const { access_token, user } = response.data;
        await login(access_token, user);
        Alert.alert('Succès', 'Inscription réussie !');
        router.replace('/(tabs)');
      }
    } catch (error: any) {
      console.error('Register error:', error);
      const message = error.response?.data?.detail || 'Erreur lors de l\'inscription';
      Alert.alert('Erreur', message);
    } finally {
      setLoading(false);
    }
  };

  const renderUserTypeSelection = () => (
    <View style={styles.userTypeContainer}>
      <Text style={styles.stepTitle}>Choisissez votre profil</Text>
      <Text style={styles.stepSubtitle}>Sélectionnez le type de compte qui vous correspond</Text>
      
      {USER_TYPES.map((type) => (
        <TouchableOpacity
          key={type.key}
          style={styles.userTypeCard}
          onPress={() => selectUserType(type.key)}
        >
          <Ionicons name={type.icon as any} size={24} color="#2E86AB" />
          <Text style={styles.userTypeLabel}>{type.label}</Text>
          <Ionicons name="chevron-forward" size={20} color="#666" />
        </TouchableOpacity>
      ))}
    </View>
  );

  const renderBasicInfo = () => (
    <View style={styles.formSection}>
      <Text style={styles.stepTitle}>Informations personnelles</Text>
      
      <View style={styles.inputContainer}>
        <Ionicons name="person-outline" size={20} color="#666" />
        <TextInput
          style={styles.input}
          placeholder="Nom complet"
          value={formData.fullName}
          onChangeText={(text) => updateFormData('fullName', text)}
          autoCapitalize="words"
        />
      </View>

      <View style={styles.inputContainer}>
        <Ionicons name="call-outline" size={20} color="#666" />
        <TextInput
          style={styles.input}
          placeholder="Numéro de téléphone"
          value={formData.phoneNumber}
          onChangeText={(text) => updateFormData('phoneNumber', text)}
          keyboardType="phone-pad"
        />
      </View>

      {/* Méthode de vérification */}
      <Text style={styles.sectionLabel}>Méthode de vérification</Text>
      <View style={styles.verificationMethods}>
        <TouchableOpacity
          style={[styles.verificationMethod, formData.verificationMethod === 'sms' && styles.selectedMethod]}
          onPress={() => updateFormData('verificationMethod', 'sms')}
        >
          <Ionicons name="chatbubble-outline" size={20} color={formData.verificationMethod === 'sms' ? '#2E86AB' : '#666'} />
          <Text style={[styles.methodText, formData.verificationMethod === 'sms' && styles.selectedMethodText]}>SMS</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.verificationMethod, formData.verificationMethod === 'email' && styles.selectedMethod]}
          onPress={() => updateFormData('verificationMethod', 'email')}
        >
          <Ionicons name="mail-outline" size={20} color={formData.verificationMethod === 'email' ? '#2E86AB' : '#666'} />
          <Text style={[styles.methodText, formData.verificationMethod === 'email' && styles.selectedMethodText]}>Email</Text>
        </TouchableOpacity>
      </View>

      {formData.verificationMethod === 'email' && (
        <View style={styles.inputContainer}>
          <Ionicons name="mail-outline" size={20} color="#666" />
          <TextInput
            style={styles.input}
            placeholder="Adresse email"
            value={formData.email}
            onChangeText={(text) => updateFormData('email', text)}
            keyboardType="email-address"
            autoCapitalize="none"
          />
        </View>
      )}

      <View style={styles.inputContainer}>
        <Ionicons name="lock-closed-outline" size={20} color="#666" />
        <TextInput
          style={styles.input}
          placeholder="Mot de passe"
          value={formData.password}
          onChangeText={(text) => updateFormData('password', text)}
          secureTextEntry
        />
      </View>

      <View style={styles.inputContainer}>
        <Ionicons name="lock-closed-outline" size={20} color="#666" />
        <TextInput
          style={styles.input}
          placeholder="Confirmer le mot de passe"
          value={formData.confirmPassword}
          onChangeText={(text) => updateFormData('confirmPassword', text)}
          secureTextEntry
        />
      </View>

      <TouchableOpacity style={styles.nextButton} onPress={() => setStep(3)}>
        <Text style={styles.nextButtonText}>Continuer</Text>
      </TouchableOpacity>
    </View>
  );

  const renderDocuments = () => {
    const isAgency = formData.userType === 'agency';
    const isTransporter = formData.userType === 'individual_transporter' || formData.userType === 'occasional_transporter';

    return (
      <View style={styles.formSection}>
        <Text style={styles.stepTitle}>
          {isAgency ? 'Documents de l\'agence' : 'Documents du transporteur'}
        </Text>

        {isAgency && (
          <>
            <View style={styles.inputContainer}>
              <Ionicons name="business-outline" size={20} color="#666" />
              <TextInput
                style={styles.input}
                placeholder="Nom de l'agence"
                value={formData.companyName}
                onChangeText={(text) => updateFormData('companyName', text)}
              />
            </View>

            <View style={styles.documentSection}>
              <Text style={styles.documentLabel}>Autorisation de transport *</Text>
              <TouchableOpacity
                style={styles.uploadButton}
                onPress={() => pickImage('transport')}
              >
                <Ionicons name="cloud-upload-outline" size={24} color="#2E86AB" />
                <Text style={styles.uploadText}>
                  {documents.transportLicense ? 'Autorisation ajoutée' : 'Ajouter l\'autorisation'}
                </Text>
              </TouchableOpacity>
              {documents.transportLicense && (
                <Image source={{ uri: documents.transportLicense }} style={styles.documentPreview} />
              )}
            </View>
          </>
        )}

        {isTransporter && (
          <>
            <View style={styles.documentSection}>
              <Text style={styles.documentLabel}>Permis de conduire *</Text>
              <TouchableOpacity
                style={styles.uploadButton}
                onPress={() => pickImage('driving')}
              >
                <Ionicons name="cloud-upload-outline" size={24} color="#2E86AB" />
                <Text style={styles.uploadText}>
                  {documents.drivingLicense ? 'Permis ajouté' : 'Ajouter le permis'}
                </Text>
              </TouchableOpacity>
              {documents.drivingLicense && (
                <Image source={{ uri: documents.drivingLicense }} style={styles.documentPreview} />
              )}
            </View>

            <View style={styles.documentSection}>
              <Text style={styles.documentLabel}>Photos du véhicule *</Text>
              <TouchableOpacity
                style={styles.uploadButton}
                onPress={() => pickImage('vehicle')}
              >
                <Ionicons name="camera-outline" size={24} color="#2E86AB" />
                <Text style={styles.uploadText}>Ajouter une photo</Text>
              </TouchableOpacity>
              
              <View style={styles.vehiclePhotos}>
                {formData.vehiclePhotos.map((photo, index) => (
                  <View key={index} style={styles.vehiclePhotoContainer}>
                    <Image source={{ uri: photo }} style={styles.vehiclePhoto} />
                    <TouchableOpacity
                      style={styles.removePhotoButton}
                      onPress={() => removeVehiclePhoto(index)}
                    >
                      <Ionicons name="close" size={16} color="white" />
                    </TouchableOpacity>
                  </View>
                ))}
              </View>

              <View style={styles.inputContainer}>
                <Ionicons name="car-outline" size={20} color="#666" />
                <TextInput
                  style={styles.input}
                  placeholder="Détails du véhicule (marque, modèle, année...)"
                  value={formData.vehicleDetails}
                  onChangeText={(text) => updateFormData('vehicleDetails', text)}
                  multiline
                />
              </View>
            </View>
          </>
        )}

        <TouchableOpacity 
          style={[styles.registerButton, loading && styles.disabledButton]}
          onPress={handleRegister}
          disabled={loading}
        >
          <Text style={styles.registerButtonText}>
            {loading ? 'Inscription...' : 'Terminer l\'inscription'}
          </Text>
        </TouchableOpacity>
      </View>
    );
  };

  return (
    <SafeAreaView style={styles.container}>
      <KeyboardAvoidingView 
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.container}
      >
        <ScrollView contentContainerStyle={styles.scrollContent}>
          <View style={styles.header}>
            {step > 1 && (
              <TouchableOpacity 
                style={styles.backButton}
                onPress={() => setStep(step - 1)}
              >
                <Ionicons name="chevron-back" size={24} color="#2E86AB" />
              </TouchableOpacity>
            )}
            <Text style={styles.title}>
              {step === 1 ? 'Type de compte' : step === 2 ? 'Informations' : 'Documents'}
            </Text>
          </View>

          {step === 1 && renderUserTypeSelection()}
          {step === 2 && renderBasicInfo()}
          {step === 3 && (formData.userType !== 'client') && renderDocuments()}
          {step === 3 && formData.userType === 'client' && (
            <View style={styles.formSection}>
              <TouchableOpacity 
                style={[styles.registerButton, loading && styles.disabledButton]}
                onPress={handleRegister}
                disabled={loading}
              >
                <Text style={styles.registerButtonText}>
                  {loading ? 'Inscription...' : 'Créer le compte'}
                </Text>
              </TouchableOpacity>
            </View>
          )}

          <View style={styles.loginSection}>
            <Text style={styles.loginText}>Déjà un compte ? </Text>
            <TouchableOpacity onPress={() => router.back()}>
              <Text style={styles.loginLink}>Se connecter</Text>
            </TouchableOpacity>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f8f9fa',
  },
  scrollContent: {
    flexGrow: 1,
    paddingHorizontal: 24,
    paddingVertical: 20,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 30,
  },
  backButton: {
    padding: 8,
    marginRight: 12,
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#2E86AB',
  },
  userTypeContainer: {
    backgroundColor: 'white',
    padding: 24,
    borderRadius: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  stepTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 8,
  },
  stepSubtitle: {
    fontSize: 14,
    color: '#666',
    marginBottom: 24,
  },
  userTypeCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 12,
    marginBottom: 12,
    backgroundColor: '#f9f9f9',
  },
  userTypeLabel: {
    flex: 1,
    fontSize: 16,
    fontWeight: '500',
    color: '#333',
    marginLeft: 12,
  },
  formSection: {
    backgroundColor: 'white',
    padding: 24,
    borderRadius: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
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
  sectionLabel: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
    marginBottom: 12,
  },
  verificationMethods: {
    flexDirection: 'row',
    marginBottom: 16,
  },
  verificationMethod: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 12,
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 8,
    marginHorizontal: 4,
  },
  selectedMethod: {
    borderColor: '#2E86AB',
    backgroundColor: '#E8F4FD',
  },
  methodText: {
    fontSize: 14,
    color: '#666',
    marginLeft: 8,
  },
  selectedMethodText: {
    color: '#2E86AB',
    fontWeight: '600',
  },
  documentSection: {
    marginBottom: 20,
  },
  documentLabel: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
    marginBottom: 12,
  },
  uploadButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 16,
    borderWidth: 2,
    borderColor: '#2E86AB',
    borderStyle: 'dashed',
    borderRadius: 12,
    backgroundColor: '#f9f9f9',
  },
  uploadText: {
    fontSize: 14,
    color: '#2E86AB',
    marginLeft: 8,
  },
  documentPreview: {
    width: '100%',
    height: 120,
    borderRadius: 8,
    marginTop: 12,
  },
  vehiclePhotos: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginTop: 12,
  },
  vehiclePhotoContainer: {
    position: 'relative',
    margin: 4,
  },
  vehiclePhoto: {
    width: 80,
    height: 80,
    borderRadius: 8,
  },
  removePhotoButton: {
    position: 'absolute',
    top: -8,
    right: -8,
    backgroundColor: '#f44336',
    borderRadius: 12,
    padding: 4,
  },
  nextButton: {
    backgroundColor: '#2E86AB',
    paddingVertical: 16,
    borderRadius: 12,
    alignItems: 'center',
    marginTop: 8,
  },
  nextButtonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: '600',
  },
  registerButton: {
    backgroundColor: '#2E86AB',
    paddingVertical: 16,
    borderRadius: 12,
    alignItems: 'center',
    marginTop: 8,
  },
  disabledButton: {
    opacity: 0.6,
  },
  registerButtonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: '600',
  },
  loginSection: {
    flexDirection: 'row',
    justifyContent: 'center',
    marginTop: 24,
  },
  loginText: {
    color: '#666',
    fontSize: 14,
  },
  loginLink: {
    color: '#2E86AB',
    fontSize: 14,
    fontWeight: '600',
  },
});