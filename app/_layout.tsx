import { Stack, useRouter, useSegments } from 'expo-router';
import * as Linking from 'expo-linking';
import { useEffect } from 'react';
import { StatusBar } from 'expo-status-bar';
import { View, ActivityIndicator, StyleSheet } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { AuthProvider } from '@/hooks/useAuth';
import { GlobalProvider } from '@/hooks/useGlobal';
import { NotificationProvider } from '@/hooks/useNotifications';
import { ThemeProvider, useTheme } from '@/context/ThemeContext';
import { useLoadFonts } from '@/hooks/useFonts';
import { Colors } from '@/theme/colors';
import { ToastProvider, ErrorBoundary } from '@/components/feedback';
import { initSentry, setSentryUser } from '@/lib/sentry';

// Initialize Sentry immediately
initSentry();

// Deep linking configuration
const linking = {
  prefixes: ['autopilot://', 'https://foundever.io'],
  config: {
    screens: {
      index: '',
      landing: 'landing',
      '(auth)': {
        screens: {
          login: 'login',
          'forgot-password': 'forgot-password',
        },
      },
      '(tenant-tabs)': {
        screens: {
          overview: 'dashboard',
          requests: 'requests',
          'requests/index': 'requests',
          notifications: 'notifications',
          documents: 'documents',
          rooms: 'rooms',
          profile: 'profile',
        },
      },
      request: {
        screens: {
          'new': 'requests/new',
          '[id]': 'tickets/:id',
        },
      },
    },
  },
};

function useDeepLinkHandler() {
  const router = useRouter();
  const segments = useSegments();

  useEffect(() => {
    const subscription = Linking.addEventListener('url', ({ url }) => {
      console.log('Deep link received:', url);
      
      // Parse the URL
      const { path, queryParams } = Linking.parse(url);
      
      // Handle notification deep links
      if (path?.startsWith('tickets/')) {
        const ticketId = path.replace('tickets/', '');
        router.push(`/request/${ticketId}`);
      } else if (path === 'requests/new') {
        router.push('/request/new');
      } else if (path === 'notifications') {
        router.push('/(tenant-tabs)/notifications');
      }
    });

    // Check for initial URL (app opened from deep link)
    Linking.getInitialURL().then((url) => {
      if (url) {
        console.log('App opened with URL:', url);
        const { path } = Linking.parse(url);
        if (path?.startsWith('tickets/')) {
          const ticketId = path.replace('tickets/', '');
          router.push(`/request/${ticketId}`);
        }
      }
    });

    return () => {
      subscription.remove();
    };
  }, [router]);
}

function AppContent() {
  const { colors } = useTheme();
  useDeepLinkHandler();
  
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
        <Stack.Screen name="document" />
        <Stack.Screen name="billing" />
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
            <GlobalProvider>
              <NotificationProvider>
                <ToastProvider>
                  <AppContent />
                </ToastProvider>
              </NotificationProvider>
            </GlobalProvider>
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
