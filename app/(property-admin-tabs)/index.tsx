/**
 * Property Admin Dashboard
 * Multi-property management, tenant management, maintenance oversight
 */

import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, Pressable, RefreshControl, TouchableOpacity } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import Animated, { useSharedValue, useAnimatedStyle, withSpring, withTiming, withDelay } from 'react-native-reanimated';
import { useRouter } from 'expo-router';
import { useAuth } from '@/hooks/useAuth';
import { useTheme } from '@/context/ThemeContext';
import { Colors } from '@/theme/colors';
import { Spacing, Radius, Typography, Shadows } from '@/theme/theme';
import { supabase } from '@/lib/supabase';
import { springs } from '@/animations/reanimated-presets';

interface Property {
  id: string;
  name: string;
  address?: string;
}

interface PropertyStats {
  totalTenants: number;
  openTickets: number;
  pendingVisitors: number;
  roomBookings: number;
}

// Animated Stat Card
function StatCard({ 
  icon, 
  label, 
  value, 
  color, 
  bgColor, 
  index,
  onPress,
}: {
  icon: keyof typeof Ionicons.glyphMap;
  label: string;
  value: string | number;
  color: string;
  bgColor: string;
  index: number;
  onPress?: () => void;
}) {
  const { colors, theme } = useTheme();
  const isDark = theme === 'dark';

  const scale = useSharedValue(0.9);
  const opacity = useSharedValue(0);

  useEffect(() => {
    const delay = index * 80;
    scale.value = withDelay(delay, withSpring(1, springs.smooth));
    opacity.value = withDelay(delay, withTiming(1, { duration: 400 }));
  }, []);

  const cardStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
    opacity: opacity.value,
  }));

  return (
    <Pressable onPress={onPress} style={{ flex: 1 }}>
      <Animated.View
        style={[
          styles.statCard,
          {
            backgroundColor: isDark ? 'rgba(20, 26, 34, 0.55)' : 'rgba(255, 255, 255, 0.85)',
            borderColor: isDark ? 'rgba(255, 255, 255, 0.08)' : 'rgba(0, 0, 0, 0.04)',
          },
          isDark ? Shadows.md : Shadows.glass,
          cardStyle,
        ]}
      >
        <View style={[styles.statIcon, { backgroundColor: bgColor }]}>
          <Ionicons name={icon} size={24} color={color} />
        </View>
        <Text style={[styles.statValue, { color: colors.textPrimary }]}>{value}</Text>
        <Text style={[styles.statLabel, { color: colors.textSecondary }]}>{label}</Text>
      </Animated.View>
    </Pressable>
  );
}

// Quick Action Button
function QuickAction({ 
  icon, 
  label, 
  onPress, 
  index 
}: {
  icon: keyof typeof Ionicons.glyphMap;
  label: string;
  onPress: () => void;
  index: number;
}) {
  const { colors, theme } = useTheme();
  const isDark = theme === 'dark';

  const scale = useSharedValue(0.9);
  const opacity = useSharedValue(0);

  useEffect(() => {
    const delay = 300 + index * 100;
    scale.value = withDelay(delay, withSpring(1, springs.smooth));
    opacity.value = withDelay(delay, withTiming(1, { duration: 400 }));
  }, []);

  const cardStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
    opacity: opacity.value,
  }));

  return (
    <Pressable onPress={onPress}>
      <Animated.View
        style={[
          styles.quickAction,
          {
            backgroundColor: isDark ? 'rgba(20, 26, 34, 0.55)' : 'rgba(255, 255, 255, 0.85)',
            borderColor: isDark ? 'rgba(255, 255, 255, 0.08)' : 'rgba(0, 0, 0, 0.04)',
          },
          isDark ? Shadows.sm : Shadows.glass,
          cardStyle,
        ]}
      >
        <Ionicons name={icon} size={22} color={Colors.primary} />
        <Text style={[styles.quickActionText, { color: colors.textPrimary }]}>{label}</Text>
        <Ionicons name="chevron-forward" size={18} color={colors.textTertiary} />
      </Animated.View>
    </Pressable>
  );
}

export default function PropertyAdminDashboard() {
  const { user, membership } = useAuth();
  const { colors, theme } = useTheme();
  const router = useRouter();
  const isDark = theme === 'dark';
  
  // Multiple properties support
  const [properties, setProperties] = useState<Property[]>([]);
  const [selectedPropertyId, setSelectedPropertyId] = useState<string | null>(null);
  const [showPropertySelector, setShowPropertySelector] = useState(false);
  
  const [stats, setStats] = useState<PropertyStats>({
    totalTenants: 0,
    openTickets: 0,
    pendingVisitors: 0,
    roomBookings: 0,
  });
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const selectedProperty = properties.find(p => p.id === selectedPropertyId);

  // Fetch all properties where user is property_admin
  const fetchProperties = async () => {
    if (!user?.id) return;
    
    try {
      const { data, error } = await supabase
        .from('property_memberships')
        .select(`
          property_id,
          properties:property_id(id, name, address)
        `)
        .eq('user_id', user.id)
        .eq('role', 'property_admin')
        .eq('is_active', true);

      if (error) throw error;

      const props = (data || []).map((item: any) => ({
        id: item.properties.id,
        name: item.properties.name,
        address: item.properties.address,
      }));

      setProperties(props);
      
      // Select first property by default if none selected
      if (props.length > 0 && !selectedPropertyId) {
        setSelectedPropertyId(props[0].id);
      }
    } catch (err) {
      console.error('Error fetching properties:', err);
    }
  };

  const fetchStats = async () => {
    if (!selectedPropertyId) return;
    
    setLoading(true);
    try {
      const today = new Date().toISOString().split('T')[0];
      
      const [
        { count: tenantsCount },
        { count: ticketsCount },
        { count: visitorsCount },
        { count: bookingsCount },
      ] = await Promise.all([
        supabase
          .from('property_memberships')
          .select('*', { count: 'exact', head: true })
          .eq('property_id', selectedPropertyId)
          .eq('is_active', true),
        supabase
          .from('tickets')
          .select('*', { count: 'exact', head: true })
          .eq('property_id', selectedPropertyId)
          .in('status', ['open', 'in_progress']),
        supabase
          .from('visitors')
          .select('*', { count: 'exact', head: true })
          .eq('property_id', selectedPropertyId)
          .eq('visit_date', today)
          .eq('status', 'expected'),
        supabase
          .from('meeting_room_bookings')
          .select('*', { count: 'exact', head: true })
          .eq('property_id', selectedPropertyId)
          .eq('booking_date', today)
          .neq('status', 'cancelled'),
      ]);

      setStats({
        totalTenants: tenantsCount || 0,
        openTickets: ticketsCount || 0,
        pendingVisitors: visitorsCount || 0,
        roomBookings: bookingsCount || 0,
      });
    } catch (err) {
      console.error('Error fetching stats:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchProperties();
  }, [user?.id]);

  useEffect(() => {
    fetchStats();
  }, [selectedPropertyId]);

  const onRefresh = async () => {
    setRefreshing(true);
    await Promise.all([fetchProperties(), fetchStats()]);
    setRefreshing(false);
  };

  // Header animations
  const headerY = useSharedValue(-20);
  const headerOpacity = useSharedValue(0);

  useEffect(() => {
    headerY.value = withSpring(0, springs.smooth);
    headerOpacity.value = withTiming(1, { duration: 400 });
  }, []);

  const headerStyle = useAnimatedStyle(() => ({
    opacity: headerOpacity.value,
    transform: [{ translateY: headerY.value }],
  }));

  if (properties.length === 0) {
    return (
      <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
        <View style={styles.emptyState}>
          <Ionicons name="business-outline" size={48} color={colors.textTertiary} />
          <Text style={[styles.emptyText, { color: colors.textSecondary }]}>
            No properties assigned
          </Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
      <ScrollView 
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={Colors.primary} />
        }
      >
        {/* Header with Property Selector */}
        <Animated.View style={[styles.header, headerStyle]}>
          <Text style={[styles.title, { color: colors.textPrimary }]}>Property Admin</Text>
          
          {/* Property Selector */}
          <TouchableOpacity
            style={[styles.propertySelector, { backgroundColor: isDark ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.03)' }]}
            onPress={() => setShowPropertySelector(!showPropertySelector)}
          >
            <Ionicons name="business-outline" size={18} color={Colors.primary} />
            <Text style={[styles.propertySelectorText, { color: colors.textPrimary }]} numberOfLines={1}>
              {selectedProperty?.name || 'Select Property'}
            </Text>
            <Ionicons 
              name={showPropertySelector ? "chevron-up" : "chevron-down"} 
              size={18} 
              color={colors.textTertiary} 
            />
          </TouchableOpacity>
          
          {/* Property Dropdown */}
          {showPropertySelector && properties.length > 1 && (
            <View style={[styles.propertyDropdown, { 
              backgroundColor: isDark ? 'rgba(30, 36, 44, 0.95)' : 'rgba(255,255,255,0.95)',
              borderColor: colors.border,
            }]}>
              {properties.map((prop) => (
                <TouchableOpacity
                  key={prop.id}
                  style={[
                    styles.propertyOption,
                    selectedPropertyId === prop.id && { backgroundColor: `${Colors.primary}15` }
                  ]}
                  onPress={() => {
                    setSelectedPropertyId(prop.id);
                    setShowPropertySelector(false);
                  }}
                >
                  <Ionicons 
                    name={selectedPropertyId === prop.id ? "radio-button-on" : "radio-button-off"} 
                    size={20} 
                    color={selectedPropertyId === prop.id ? Colors.primary : colors.textTertiary} 
                  />
                  <View style={styles.propertyOptionInfo}>
                    <Text style={[styles.propertyOptionName, { color: colors.textPrimary }]}>
                      {prop.name}
                    </Text>
                    {prop.address && (
                      <Text style={[styles.propertyOptionAddress, { color: colors.textSecondary }]} numberOfLines={1}>
                        {prop.address}
                      </Text>
                    )}
                  </View>
                </TouchableOpacity>
              ))}
            </View>
          )}
        </Animated.View>

        {/* Stats Grid */}
        <View style={styles.statsRow}>
          <StatCard
            icon="people-outline"
            label="Tenants"
            value={stats.totalTenants}
            color={Colors.info}
            bgColor="rgba(59, 130, 246, 0.12)"
            index={0}
          />
          <StatCard
            icon="warning-outline"
            label="Open Tickets"
            value={stats.openTickets}
            color={Colors.warning}
            bgColor="rgba(245, 158, 11, 0.12)"
            index={1}
          />
        </View>
        
        <View style={styles.statsRow}>
          <StatCard
            icon="walk-outline"
            label="Today's Visitors"
            value={stats.pendingVisitors}
            color={Colors.success}
            bgColor="rgba(16, 185, 129, 0.12)"
            index={2}
          />
          <StatCard
            icon="calendar-outline"
            label="Today's Bookings"
            value={stats.roomBookings}
            color={Colors.primary}
            bgColor="rgba(112, 143, 150, 0.12)"
            index={3}
          />
        </View>

        {/* Quick Actions */}
        <Text style={[styles.sectionTitle, { color: colors.textPrimary }]}>Quick Actions</Text>
        
        <QuickAction
          icon="people-outline"
          label="Manage Tenants"
          onPress={() => {}}
          index={0}
        />
        <QuickAction
          icon="construct-outline"
          label="Maintenance Requests"
          onPress={() => router.push('/(tenant-tabs)/requests')}
          index={1}
        />
        <QuickAction
          icon="megaphone-outline"
          label="Announcements"
          onPress={() => {}}
          index={2}
        />
        <QuickAction
          icon="clipboard-outline"
          label="Visitor Approvals"
          onPress={() => {}}
          index={3}
        />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  scrollContent: { padding: Spacing.lg, paddingBottom: Spacing['3xl'] },
  header: { marginBottom: Spacing.lg },
  title: { ...Typography.displayMedium, marginBottom: Spacing.md },
  propertySelector: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: Spacing.md,
    borderRadius: Radius.md,
    gap: Spacing.sm,
  },
  propertySelectorText: { flex: 1, ...Typography.bodyMedium },
  propertyDropdown: {
    marginTop: Spacing.sm,
    borderRadius: Radius.md,
    borderWidth: 1,
    overflow: 'hidden',
  },
  propertyOption: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: Spacing.md,
    gap: Spacing.sm,
  },
  propertyOptionInfo: { flex: 1 },
  propertyOptionName: { ...Typography.bodyMedium, fontWeight: '600' },
  propertyOptionAddress: { ...Typography.bodySmall },
  statsRow: { flexDirection: 'row', gap: Spacing.md, marginBottom: Spacing.md },
  statCard: {
    flex: 1,
    borderRadius: Radius.lg,
    borderWidth: 1,
    padding: Spacing.md,
    alignItems: 'center',
  },
  statIcon: {
    width: 48,
    height: 48,
    borderRadius: Radius.md,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: Spacing.sm,
  },
  statValue: { ...Typography.metric, marginBottom: 2 },
  statLabel: { ...Typography.labelSmall },
  sectionTitle: { ...Typography.headlineMedium, marginTop: Spacing.lg, marginBottom: Spacing.md },
  quickAction: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: Spacing.md,
    borderRadius: Radius.lg,
    borderWidth: 1,
    marginBottom: Spacing.sm,
    gap: Spacing.md,
  },
  quickActionText: { flex: 1, ...Typography.bodyMedium },
  emptyState: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: Spacing.xl,
  },
  emptyText: { ...Typography.bodyLarge, marginTop: Spacing.md },
});
