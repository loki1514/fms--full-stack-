import { Redirect } from 'expo-router';
import { useAuth } from '@/hooks/useAuth';
import { View, ActivityIndicator, StyleSheet } from 'react-native';
import { Colors } from '@/theme/colors';

export default function Index() {
  const { user, membership, isLoading } = useAuth();

  if (isLoading) {
    return (
      <View style={styles.loader}>
        <ActivityIndicator size="large" color={Colors.primary} />
      </View>
    );
  }

  if (user) {
    // Determine role from membership
    const role = membership?.org_role || membership?.properties?.[0]?.role || 'tenant';
    
    // Route based on role
    switch (role) {
      case 'org_admin':
        return <Redirect href="/(org-admin-tabs)" />;
      case 'property_admin':
        return <Redirect href="/(property-admin-tabs)" />;
      case 'mst':
        return <Redirect href="/(mst-tabs)" />;
      case 'vendor':
        return <Redirect href="/(vendor-tabs)" />;
      case 'tenant':
      default:
        return <Redirect href="/(tenant-tabs)/overview" />;
    }
  }

  // Not authenticated → show the landing page
  return <Redirect href="/landing" />;
}

const styles = StyleSheet.create({
  loader: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#0B1214',
  },
});
