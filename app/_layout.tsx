import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { View, ActivityIndicator, StyleSheet } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { AuthProvider } from '@/hooks/useAuth';
import { ThemeProvider, useTheme } from '@/context/ThemeContext';
import { useLoadFonts } from '@/hooks/useFonts';
import { Colors } from '@/theme/colors';
import { ToastProvider, ErrorBoundary } from '@/components/feedback';
import { initSentry, setSentryUser } from '@/lib/sentry';

// Initialize Sentry immediately
initSentry();

function AppContent() {
  const { colors } = useTheme();
  
  return (
    <>
      <StatusBar style="dark" />
      <Stack screenOptions={{ headerShown: false }}>
        <Stack.Screen name="index" />
        <Stack.Screen name="landing" />
        <Stack.Screen name="(auth)" />
        <Stack.Screen name="(tenant-tabs)" />
        <Stack.Screen name="(org-admin-tabs)" />
        <Stack.Screen name="(property-admin-tabs)" />
        <Stack.Screen name="(mst-tabs)" />
        <Stack.Screen name="(vendor-tabs)" />
        
        <Stack.Screen name="request" />
      </Stack>
    </>
  );
}

function LoadingScreen() {
  return (
    <View style={styles.loadingContainer}>
      <ActivityIndicator size="large" color={Colors.primary} />
    </View>
  );
}

export default function RootLayout() {
  const { isReady } = useLoadFonts();

  if (!isReady) {
    return (
      <SafeAreaProvider>
        <LoadingScreen />
      </SafeAreaProvider>
    );
  }

  return (
    <SafeAreaProvider>
      <ErrorBoundary>
        <ThemeProvider>
          <AuthProvider>
            <ToastProvider>
              <AppContent />
            </ToastProvider>
          </AuthProvider>
        </ThemeProvider>
      </ErrorBoundary>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  loadingContainer: {
    flex: 1,
    backgroundColor: Colors.light.background,
    justifyContent: 'center',
    alignItems: 'center',
  },
});
