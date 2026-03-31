/**
 * Property Admin Dashboard
 * Single property management, tenant management, maintenance oversight
 */

import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, Pressable, RefreshControl } from 'react-native';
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

export default function PropertyAdminDashboard() {
  const { user, membership } = useAuth();
  const { colors } = useTheme();
  const router = useRouter();
  
  const [stats, setStats] = useState<PropertyStats>({
    totalTenants: 0,
    openTickets: 0,
    pendingVisitors: 0,
    roomBookings: 0,
  });
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const property = membership?.properties?.[0];
  const propertyName = property?.name || 'Property';

  const fetchStats = async () => {
    if (!property?.id) return;
    
    try {
      // Fetch tenants count
      const { count: tenantsCount } = await supabase
        .from('property_memberships')
        .select('*', { count: 'exact', head: true })
        .eq('property_id', property.id)
        .eq('is_active', true);

      // Fetch open tickets
      const { count: ticketsCount } = await supabase
        .from('tickets')
        .select('*', { count: 'exact', head: true })
        .eq('property_id', property.id)
        .in('status', ['open', 'in_progress']);

      // Fetch today's visitors
      const today = new Date().toISOString().split('T')[0];
      const { count: visitorsCount } = await supabase
        .from('visitors')
        .select('*', { count: 'exact', head: true })
        .eq('property_id', property.id)
        .eq('visit_date', today)
        .eq('status', 'expected');

      // Fetch today's bookings
      const { count: bookingsCount } = await supabase
        .from('meeting_room_bookings')
        .select('*', { count: 'exact', head: true })
        .eq('property_id', property.id)
        .eq('booking_date', today)
        .neq('status', 'cancelled');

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
    fetchStats();
  }, [property?.id]);

  const onRefresh = async () => {
    setRefreshing(true);
    await fetchStats();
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

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
      <ScrollView 
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={Colors.primary} />
        }
      >
        {/* Header */}
        <Animated.View style={[styles.header, headerStyle]}>
          <Text style={[styles.greeting, { color: colors.textSecondary }]}>Property Admin</Text>
          <Text style={[styles.propertyName, { color: colors.textPrimary }]}>{propertyName}</Text>
        </Animated.View>

        {/* Stats Grid */}
        <View style={styles.statsGrid}>
          <View style={styles.statsRow}>
            <StatCard
              icon="people-outline"
              label="Tenants"
              value={stats.totalTenants}
              color={Colors.info}
              bgColor={`${Colors.info}15`}
              index={0}
              onPress={() => router.push('/property-admin/tenants')}
            />
            <StatCard
              icon="ticket-outline"
              label="Open Tickets"
              value={stats.openTickets}
              color={Colors.warning}
              bgColor={`${Colors.warning}15`}
              index={1}
              onPress={() => router.push('/property-admin/tickets')}
            />
          </View>
          <View style={styles.statsRow}>
            <StatCard
              icon="walk-outline"
              label="Visitors Today"
              value={stats.pendingVisitors}
              color={Colors.success}
              bgColor={`${Colors.success}15`}
              index={2}
              onPress={() => router.push('/property-admin/visitors')}
            />
            <StatCard
              icon="calendar-outline"
              label="Bookings Today"
              value={stats.roomBookings}
              color={Colors.primary}
              bgColor={`${Colors.primary}15`}
              index={3}
              onPress={() => router.push('/property-admin/bookings')}
            />
          </View>
        </View>

        {/* Management Section */}
        <View style={styles.section}>
          <Text style={[styles.sectionTitle, { color: colors.textPrimary }]}>Quick Actions</Text>
          
          <Pressable
            style={[styles.actionCard, { backgroundColor: colors.card }]}
            onPress={() => router.push('/property-admin/tenants/new')}
          >
            <View style={[styles.actionIcon, { backgroundColor: `${Colors.success}15` }]}>
              <Ionicons name="person-add-outline" size={24} color={Colors.success} />
            </View>
            <View style={styles.actionText}>
              <Text style={[styles.actionTitle, { color: colors.textPrimary }]}]Add Tenant</Text>
              <Text style={[styles.actionDesc, { color: colors.textSecondary }]}]
                Invite new tenant to the property
              </Text>
            </View>
            <Ionicons name="chevron-forward" size={20} color={colors.textTertiary} />
          </Pressable>

          <Pressable
            style={[styles.actionCard, { backgroundColor: colors.card, marginTop: Spacing.md }]}
            onPress={() => router.push('/property-admin/maintenance')}
          >
            <View style={[styles.actionIcon, { backgroundColor: `${Colors.warning}15` }]}>
              <Ionicons name="construct-outline" size={24} color={Colors.warning} />
            </View>
            <View style={styles.actionText}>
              <Text style={[styles.actionTitle, { color: colors.textPrimary }]}]Maintenance</Text>
              <Text style={[styles.actionDesc, { color: colors.textSecondary }]}]
                Schedule and track maintenance tasks
              </Text>
            </View>
            <Ionicons name="chevron-forward" size={20} color={colors.textTertiary} />
          </Pressable>

          <Pressable
            style={[styles.actionCard, { backgroundColor: colors.card, marginTop: Spacing.md }]}
            onPress={() => router.push('/property-admin/announcements')}
          >
            <View style={[styles.actionIcon, { backgroundColor: `${Colors.info}15` }]}>
              <Ionicons name="megaphone-outline" size={24} color={Colors.info} />
            </View>
            <View style={styles.actionText}>
              <Text style={[styles.actionTitle, { color: colors.textPrimary }]}]Announcements</Text>
              <Text style={[styles.actionDesc, { color: colors.textSecondary }]}]
                Send notifications to all tenants
              </Text>
            </View>
            <Ionicons name="chevron-forward" size={20} color={colors.textTertiary} />
          </Pressable>
        </View>

        {/* Recent Tickets Preview */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={[styles.sectionTitle, { color: colors.textPrimary }]}]Recent Tickets</Text>
            <Pressable onPress={() => router.push('/property-admin/tickets')}>
              <Text style={[styles.seeAll, { color: Colors.primary }]}]See All</Text>
            </Pressable>
          </View>
          <View style={[styles.previewCard, { backgroundColor: colors.card }]}>
            <Text style={[styles.emptyText, { color: colors.textSecondary }]}]
              Recent tickets will appear here
            </Text>
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  scrollContent: { padding: Spacing.lg },
  header: { marginBottom: Spacing.lg },
  greeting: { ...Typography.bodyLarge, marginBottom: 4 },
  propertyName: { ...Typography.displayMedium },
  statsGrid: { marginBottom: Spacing.lg },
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
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: Spacing.sm,
  },
  statValue: { ...Typography.displaySmall, fontWeight: '700', marginBottom: 4 },
  statLabel: { ...Typography.labelMedium },
  section: { marginBottom: Spacing.lg },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: Spacing.md,
  },
  sectionTitle: { ...Typography.titleLarge },
  seeAll: { ...Typography.bodyMedium, fontWeight: '500' },
  actionCard: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: Radius.lg,
    padding: Spacing.md,
  },
  actionIcon: {
    width: 48,
    height: 48,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: Spacing.md,
  },
  actionText: { flex: 1 },
  actionTitle: { ...Typography.bodyLarge, fontWeight: '600', marginBottom: 2 },
  actionDesc: { ...Typography.bodySmall },
  previewCard: {
    borderRadius: Radius.lg,
    padding: Spacing.lg,
    alignItems: 'center',
  },
  emptyText: { ...Typography.bodyMedium, fontStyle: 'italic' },
});
