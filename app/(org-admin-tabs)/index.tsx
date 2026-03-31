/**
 * Organization Admin Dashboard
 * Multi-property overview, organization-level management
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

interface OrgStats {
  totalProperties: number;
  totalUsers: number;
  openTickets: number;
  totalRevenue: number;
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
  const translateY = useSharedValue(20);

  useEffect(() => {
    const delay = index * 80;
    scale.value = withDelay(delay, withSpring(1, springs.smooth));
    opacity.value = withDelay(delay, withTiming(1, { duration: 400 }));
    translateY.value = withDelay(delay, withSpring(0, springs.smooth));
  }, []);

  const cardStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }, { translateY: translateY.value }],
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
function QuickAction({ icon, label, onPress, index }: {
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
    const delay = 400 + index * 100;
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
          styles.quickAction,
          {
            backgroundColor: isDark ? 'rgba(20, 26, 34, 0.55)' : 'rgba(255, 255, 255, 0.85)',
            borderColor: isDark ? 'rgba(255, 255, 255, 0.08)' : 'rgba(0, 0, 0, 0.04)',
          },
          isDark ? Shadows.sm : Shadows.md,
          cardStyle,
        ]}
      >
        <View style={[styles.quickActionIcon, { backgroundColor: `${Colors.primary}18` }]}>
          <Ionicons name={icon} size={22} color={Colors.primary} />
        </View>
        <Text style={[styles.quickActionLabel, { color: colors.textPrimary }]}>{label}</Text>
        <Ionicons name="chevron-forward" size={16} color={colors.textTertiary} />
      </Animated.View>
    </Pressable>
  );
}

export default function OrgAdminDashboard() {
  const { user, membership } = useAuth();
  const { colors } = useTheme();
  const router = useRouter();
  
  const [stats, setStats] = useState<OrgStats>({
    totalProperties: 0,
    totalUsers: 0,
    openTickets: 0,
    totalRevenue: 0,
  });
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const orgName = membership?.org_name || 'Organization';

  const fetchStats = async () => {
    if (!membership?.org_id) return;
    
    try {
      // Fetch properties count
      const { count: propertiesCount } = await supabase
        .from('properties')
        .select('*', { count: 'exact', head: true })
        .eq('organization_id', membership.org_id);

      // Fetch users count
      const { count: usersCount } = await supabase
        .from('organization_memberships')
        .select('*', { count: 'exact', head: true })
        .eq('organization_id', membership.org_id)
        .eq('is_active', true);

      // Fetch open tickets count
      const { count: ticketsCount } = await supabase
        .from('tickets')
        .select('*', { count: 'exact', head: true })
        .eq('organization_id', membership.org_id)
        .in('status', ['open', 'in_progress']);

      setStats({
        totalProperties: propertiesCount || 0,
        totalUsers: usersCount || 0,
        openTickets: ticketsCount || 0,
        totalRevenue: 0, // Would need billing table
      });
    } catch (err) {
      console.error('Error fetching stats:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchStats();
  }, [membership?.org_id]);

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
          <Text style={[styles.greeting, { color: colors.textSecondary }]}>Organization Admin</Text>
          <Text style={[styles.orgName, { color: colors.textPrimary }]}>{orgName}</Text>
        </Animated.View>

        {/* Stats Grid */}
        <View style={styles.statsGrid}>
          <View style={styles.statsRow}>
            <StatCard
              icon="business-outline"
              label="Properties"
              value={stats.totalProperties}
              color={Colors.info}
              bgColor={`${Colors.info}15`}
              index={0}
              onPress={() => router.push('/org-admin/properties')}
            />
            <StatCard
              icon="people-outline"
              label="Users"
              value={stats.totalUsers}
              color={Colors.success}
              bgColor={`${Colors.success}15`}
              index={1}
              onPress={() => router.push('/org-admin/users')}
            />
          </View>
          <View style={styles.statsRow}>
            <StatCard
              icon="ticket-outline"
              label="Open Tickets"
              value={stats.openTickets}
              color={Colors.warning}
              bgColor={`${Colors.warning}15`}
              index={2}
              onPress={() => router.push('/org-admin/tickets')}
            />
            <StatCard
              icon="cash-outline"
              label="Revenue"
              value={`$${stats.totalRevenue.toLocaleString()}`}
              color={Colors.primary}
              bgColor={`${Colors.primary}15`}
              index={3}
            />
          </View>
        </View>

        {/* Quick Actions */}
        <View style={styles.section}>
          <Text style={[styles.sectionTitle, { color: colors.textPrimary }]}>Management</Text>
          <View style={styles.quickActionsRow}>
            <QuickAction
              icon="add-circle-outline"
              label="Add Property"
              onPress={() => router.push('/org-admin/properties/new')}
              index={0}
            />
            <QuickAction
              icon="person-add-outline"
              label="Add User"
              onPress={() => router.push('/org-admin/users/new')}
              index={1}
            />
          </View>
          <View style={styles.quickActionsRow}>
            <QuickAction
              icon="settings-outline"
              label="Settings"
              onPress={() => router.push('/org-admin/settings')}
              index={2}
            />
            <QuickAction
              icon="bar-chart-outline"
              label="Reports"
              onPress={() => router.push('/org-admin/reports')}
              index={3}
            />
          </View>
        </View>

        {/* Recent Activity Placeholder */}
        <View style={styles.section}>
          <Text style={[styles.sectionTitle, { color: colors.textPrimary }]}>Recent Activity</Text>
          <View style={[styles.activityCard, { backgroundColor: colors.card }]}>
            <Text style={[styles.emptyText, { color: colors.textSecondary }]}>
              Activity feed coming soon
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
  orgName: { ...Typography.displayMedium },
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
  sectionTitle: { ...Typography.titleLarge, marginBottom: Spacing.md },
  quickActionsRow: { flexDirection: 'row', gap: Spacing.md, marginBottom: Spacing.md },
  quickAction: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: Radius.lg,
    borderWidth: 1,
    padding: Spacing.md,
    gap: Spacing.sm,
  },
  quickActionIcon: {
    width: 40,
    height: 40,
    borderRadius: 10,
    justifyContent: 'center',
    alignItems: 'center',
  },
  quickActionLabel: { ...Typography.bodyMedium, fontWeight: '500', flex: 1 },
  activityCard: {
    borderRadius: Radius.lg,
    padding: Spacing.lg,
    alignItems: 'center',
  },
  emptyText: { ...Typography.bodyMedium, fontStyle: 'italic' },
});
