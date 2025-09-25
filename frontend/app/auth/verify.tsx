import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  SafeAreaView,
  Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useRouter, useLocalSearchParams } from 'expo-router';
import axios from 'axios';
import { useAuth } from '../../contexts/AuthContext';
import Constants from 'expo-constants';

const API_URL = Constants.expoConfig?.extra?.apiUrl || process.env.EXPO_PUBLIC_BACKEND_URL;

export default function VerifyScreen() {
  const [verificationCode, setVerificationCode] = useState('');
  const [loading, setLoading] = useState(false);
  const [timeLeft, setTimeLeft] = useState(60);
  const router = useRouter();
  const params = useLocalSearchParams();
  const { login } = useAuth();

  useEffect(() => {
    if (timeLeft > 0) {
      const timer = setTimeout(() => setTimeLeft(timeLeft - 1), 1000);
      return () => clearTimeout(timer);
    }
  }, [timeLeft]);

  const handleVerify = async () => {
    if (!verificationCode.trim()) {
      Alert.alert('Erreur', 'Veuillez saisir le code de vérification');
      return;
    }

    setLoading(true);
    try {
      const response = await axios.post(`${API_URL}/api/auth/verify-code`, {
        user_id: params.userId,
        verification_code: verificationCode.trim(),
      });

      const { access_token, user } = response.data;
      await login(access_token, user);
      
      Alert.alert('Succès', 'Compte vérifié avec succès !');
      router.replace('/(tabs)');
    } catch (error: any) {
      console.error('Verify error:', error);
      const message = error.response?.data?.detail || 'Code de vérification invalide';
      Alert.alert('Erreur', message);
    } finally {
      setLoading(false);
    }
  };

  const resendCode = async () => {
    try {
      await axios.post(`${API_URL}/api/auth/resend-code`, {
        user_id: params.userId,
        method: params.method,
      });
      
      setTimeLeft(60);
      Alert.alert('Succès', 'Nouveau code envoyé !');
    } catch (error) {
      Alert.alert('Erreur', 'Impossible de renvoyer le code');
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.content}>
        <View style={styles.header}>
          <Ionicons name="shield-checkmark-outline" size={60} color="#2E86AB" />
          <Text style={styles.title}>Vérification</Text>
          <Text style={styles.subtitle}>
            Un code de vérification a été envoyé {params.method === 'sms' ? 'par SMS au' : 'par email à'} :
          </Text>
          <Text style={styles.contact}>{params.contact}</Text>
        </View>

        <View style={styles.form}>
          <View style={styles.inputContainer}>
            <TextInput
              style={styles.input}
              placeholder="Code de vérification"
              value={verificationCode}
              onChangeText={setVerificationCode}
              keyboardType="number-pad"
              maxLength={6}
              textAlign="center"
            />
          </View>

          <TouchableOpacity 
            style={[styles.verifyButton, loading && styles.disabledButton]}
            onPress={handleVerify}
            disabled={loading}
          >
            <Text style={styles.verifyButtonText}>
              {loading ? 'Vérification...' : 'Vérifier'}
            </Text>
          </TouchableOpacity>

          <View style={styles.resendSection}>
            {timeLeft > 0 ? (
              <Text style={styles.timerText}>
                Renvoyer le code dans {timeLeft}s
              </Text>
            ) : (
              <TouchableOpacity onPress={resendCode}>
                <Text style={styles.resendText}>Renvoyer le code</Text>
              </TouchableOpacity>
            )}
          </View>
        </View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f8f9fa',
  },
  content: {
    flex: 1,
    paddingHorizontal: 24,
    justifyContent: 'center',
  },
  header: {
    alignItems: 'center',
    marginBottom: 40,
  },
  title: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#2E86AB',
    marginTop: 16,
  },
  subtitle: {
    fontSize: 16,
    color: '#666',
    marginTop: 8,
    textAlign: 'center',
  },
  contact: {
    fontSize: 16,
    fontWeight: '600',
    color: '#2E86AB',
    marginTop: 4,
  },
  form: {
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
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 12,
    marginBottom: 24,
    backgroundColor: '#f9f9f9',
  },
  input: {
    paddingVertical: 16,
    paddingHorizontal: 16,
    fontSize: 18,
    fontWeight: '600',
    letterSpacing: 4,
  },
  verifyButton: {
    backgroundColor: '#2E86AB',
    paddingVertical: 16,
    borderRadius: 12,
    alignItems: 'center',
    marginBottom: 16,
  },
  disabledButton: {
    opacity: 0.6,
  },
  verifyButtonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: '600',
  },
  resendSection: {
    alignItems: 'center',
  },
  timerText: {
    color: '#666',
    fontSize: 14,
  },
  resendText: {
    color: '#2E86AB',
    fontSize: 14,
    fontWeight: '600',
  },
});