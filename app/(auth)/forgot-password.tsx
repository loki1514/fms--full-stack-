/**
 * Forgot Password Screen
 * Allows users to request password reset email
 */

import React, { useState } from 'react';
import {
  View, Text, TextInput, TouchableOpacity, StyleSheet, KeyboardAvoidingView, Platform, ScrollView,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useTheme } from '@/context/ThemeContext';
import { Colors } from '@/theme/colors';
import { Spacing, Radius, Typography } from '@/theme/theme';
import { supabase } from '@/lib/supabase';
import { useToast } from '@/components/feedback';

export default function ForgotPasswordScreen() {
  const { colors } = useTheme();
  const router = useRouter();
  const { showSuccess, showError } = useToast();
  
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);

  const handleReset = async () => {
    if (!email.trim()) {
      showError('Email required', 'Please enter your email address');
      return;
    }
    
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email.trim())) {
      showError('Invalid email', 'Please enter a valid email address');
      return;
    }

    setLoading(true);
    try {
      const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
        redirectTo: 'https://your-app.com/reset-password', // Update this URL
      });

      if (error) throw error;
      
      setSent(true);
      showSuccess('Email sent', 'Check your inbox for password reset instructions');
    } catch (err: any) {
      showError('Error', err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={{ flex: 1 }}
      >
        <ScrollView contentContainerStyle={styles.content}>
          {/* Back Button */}
          <TouchableOpacity
            style={styles.backButton}
            onPress={() => router.back()}
          >
            <Ionicons name="arrow-back" size={24} color={colors.textPrimary} />
          </TouchableOpacity>

          {/* Icon */}
          <View style={[styles.iconContainer, { backgroundColor: `${Colors.primary}15` }]}>
            <Ionicons name="lock-open-outline" size={40} color={Colors.primary} />
          </View>

          {/* Title */}
          <Text style={[styles.title, { color: colors.textPrimary }]}>
            Forgot Password?
          </Text>
          
          <Text style={[styles.subtitle, { color: colors.textSecondary }]}>
            {sent 
              ? "We've sent you an email with instructions to reset your password."
              : "Enter your email address and we'll send you instructions to reset your password."
            }
          </Text>

          {!sent ? (
            <>
              {/* Email Input */}
              <View style={styles.inputContainer}>
                <Ionicons name="mail-outline" size={20} color={colors.textTertiary} />
                <TextInput
                  style={[styles.input, { color: colors.textPrimary }]}
                  placeholder="Enter your email"
                  placeholderTextColor={colors.textTertiary}
                  value={email}
                  onChangeText={setEmail}
                  keyboardType="email-address"
                  autoCapitalize="none"
                  editable={!loading}
                />
              </View>

              {/* Reset Button */}
              <TouchableOpacity
                style={[
                  styles.resetButton,
                  { 
                    backgroundColor: email.trim() ? Colors.primary : colors.border,
                    opacity: email.trim() && !loading ? 1 : 0.6,
                  },
                ]}
                onPress={handleReset}
                disabled={!email.trim() || loading}
              >
                <Text style={styles.resetButtonText}>
                  {loading ? 'Sending...' : 'Send Reset Link'}
                </Text>
              </TouchableOpacity>
            </>
          ) : (
            <>
              {/* Back to Login Button */}
              <TouchableOpacity
                style={[styles.resetButton, { backgroundColor: Colors.primary }]}
                onPress={() => router.back()}
              >
                <Text style={styles.resetButtonText}>Back to Login</Text>
              </TouchableOpacity>
              
              {/* Resend Option */}
              <TouchableOpacity
                style={styles.resendButton}
                onPress={() => setSent(false)}
                disabled={loading}
              >
                <Text style={[styles.resendText, { color: Colors.primary }]}]
                  Didn't receive it? Try again
                </Text>
              </TouchableOpacity>
            </>
          )}

          {/* Help Text */}
          <Text style={[styles.helpText, { color: colors.textTertiary }]}]
            If you don't see the email, check your spam folder or make sure you entered the correct email address.
          </Text>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  content: {
    flexGrow: 1,
    padding: Spacing.lg,
  },
  backButton: {
    width: 40,
    height: 40,
    marginBottom: Spacing.lg,
  },
  iconContainer: {
    width: 80,
    height: 80,
    borderRadius: 40,
    justifyContent: 'center',
    alignItems: 'center',
    alignSelf: 'center',
    marginBottom: Spacing.lg,
  },
  title: {
    ...Typography.displayMedium,
    textAlign: 'center',
    marginBottom: Spacing.sm,
  },
  subtitle: {
    ...Typography.bodyLarge,
    textAlign: 'center',
    marginBottom: Spacing.xl,
    paddingHorizontal: Spacing.md,
  },
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderRadius: Radius.md,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    marginBottom: Spacing.lg,
    gap: Spacing.sm,
  },
  input: {
    flex: 1,
    ...Typography.bodyLarge,
    paddingVertical: 8,
  },
  resetButton: {
    paddingVertical: 14,
    borderRadius: Radius.md,
    alignItems: 'center',
    marginBottom: Spacing.md,
  },
  resetButtonText: {
    ...Typography.bodyLarge,
    fontWeight: '600',
    color: '#FFF',
  },
  resendButton: {
    alignSelf: 'center',
    padding: Spacing.sm,
  },
  resendText: {
    ...Typography.bodyMedium,
    fontWeight: '500',
  },
  helpText: {
    ...Typography.bodySmall,
    textAlign: 'center',
    marginTop: Spacing.xl,
    paddingHorizontal: Spacing.md,
  },
});
