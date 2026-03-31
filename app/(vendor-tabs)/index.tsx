/**
 * Vendor Dashboard
 * Vendor/Contractor work orders, invoices, property access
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

interface VendorStats {
  activeJobs: number;
  pendingInvoices: number;
  completedJobs: number;
  totalEarnings: number;
}

interface Job {
  id: string;
  ticket_number: string;
  title: string;
  status: string;
  property_name: string;
  scheduled_date?: string;
  estimated_value?: number;
}

// Stat Card
function StatCard({ 
  icon, 
  label, 
  value, 
  color, 
  bgColor, 
  index,
}: {
  icon: keyof typeof Ionicons.glyphMap;
  label: string;
  value: string | number;
  color: string;
  bgColor: string;
  index: number;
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
  );
}

// Job Card
function JobCard({ job, index }: { job: Job; index: number }) {
  const { colors, theme } = useTheme();
  const isDark = theme === 'dark';
  const router = useRouter();

  const translateY = useSharedValue(20);
  const opacity = useSharedValue(0);

  useEffect(() => {
    const delay = index * 100;
    translateY.value = withDelay(delay, withSpring(0, springs.smooth));
    opacity.value = withDelay(delay, withTiming(1, { duration: 400 }));
  }, []);

  const cardStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: translateY.value }],
    opacity: opacity.value,
  }));

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'assigned': return Colors.info;
      case 'in_progress': return Colors.warning;
      case 'completed': return Colors.success;
      case 'pending_payment': return Colors.primary;
      default: return Colors.textTertiary;
    }
  };

  return (
    <Pressable onPress={() => router.push(`/vendor/job/${job.id}`)}>
      <Animated.View
        style={[
          styles.jobCard,
          {
            backgroundColor: isDark ? 'rgba(20, 26, 34, 0.55)' : 'rgba(255, 255, 255, 0.85)',
            borderColor: isDark ? 'rgba(255, 255, 255, 0.08)' : 'rgba(0, 0, 0, 0.04)',
          },
          isDark ? Shadows.sm : Shadows.md,
          cardStyle,
        ]}
      >
        <View style={styles.jobHeader}>
          <Text style={[styles.jobNumber, { color: colors.textTertiary }]}]
            #{job.ticket_number}
          </Text>
          <View style={[styles.statusBadge, { backgroundColor: `${getStatusColor(job.status)}20` }]}>
            <Text style={[styles.statusText, { color: getStatusColor(job.status) }]}]
              {job.status.replace('_', ' ')}
            </Text>
          </View>
        </View>

        <Text style={[styles.jobTitle, { color: colors.textPrimary }]}]
          {job.title}
        </Text>

        <View style={styles.jobFooter}>
          <View style={styles.propertyTag}>
            <Ionicons name="business-outline" size={14} color={colors.textTertiary} />
            <Text style={[styles.propertyText, { color: colors.textSecondary }]}]
              {job.property_name}
            </Text>
          </View>
          
          {job.estimated_value && (
            <Text style={[styles.valueText, { color: Colors.success }]}]
              ${job.estimated_value.toLocaleString()}
            </Text>
          )}
        </View>

        {job.scheduled_date && (
          <View style={[styles.scheduleTag, { backgroundColor: `${Colors.info}15` }]}>
            <Ionicons name="calendar-outline" size={14} color={Colors.info} />
            <Text style={[styles.scheduleText, { color: Colors.info }]}]
              Scheduled: {new Date(job.scheduled_date).toLocaleDateString()}
            </Text>
          </View>
        )}
      </Animated.View>
    </Pressable>
  );
}

export default function VendorDashboard() {
  const { user } = useAuth();
  const { colors } = useTheme();
  const router = useRouter();
  
  const [stats, setStats] = useState<VendorStats>({
    activeJobs: 0,
    pendingInvoices: 0,
    completedJobs: 0,
    totalEarnings: 0,
  });
  const [jobs, setJobs] = useState<Job[]>([]);
  const [refreshing, setRefreshing] = useState(false);

  const fetchDashboard = async () => {
    if (!user?.id) return;
    
    try {
      // Fetch vendor stats
      const { count: activeCount } = await supabase
        .from('vendor_assignments')
        .select('*', { count: 'exact', head: true })
        .eq('vendor_id', user.id)
        .in('status', ['assigned', 'in_progress']);

      const { count: completedCount } = await supabase
        .from('vendor_assignments')
        .select('*', { count: 'exact', head: true })
        .eq('vendor_id', user.id)
        .eq('status', 'completed');

      setStats({
        activeJobs: activeCount || 0,
        pendingInvoices: 0, // Would need invoices table
        completedJobs: completedCount || 0,
        totalEarnings: 0, // Would need earnings aggregation
      });

      // Fetch active jobs
      const { data: assignments } = await supabase
        .from('vendor_assignments')
        .select(`
          id,
          status,
          estimated_value,
          scheduled_date,
          tickets(id, ticket_number, title, property_id),
          properties(name)
        `)
        .eq('vendor_id', user.id)
        .in('status', ['assigned', 'in_progress'])
        .order('created_at', { ascending: false })
        .limit(5);

      setJobs((assignments || []).map((a: any) => ({
        id: a.id,
        ticket_number: a.tickets?.ticket_number || 'N/A',
        title: a.tickets?.title || 'Untitled',
        status: a.status,
        property_name: a.properties?.name || 'Unknown',
        scheduled_date: a.scheduled_date,
        estimated_value: a.estimated_value,
      })));
    } catch (err) {
      console.error('Error fetching vendor dashboard:', err);
    }
  };

  useEffect(() => {
    fetchDashboard();
  }, [user?.id]);

  const onRefresh = async () => {
    setRefreshing(true);
    await fetchDashboard();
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
          <Text style={[styles.greeting, { color: colors.textSecondary }]}]Vendor Portal</Text>
          <Text style={[styles.vendorName, { color: colors.textPrimary }]}]
            {user?.user_metadata?.full_name || user?.email?.split('@')[0] || 'Vendor'}
          </Text>
        </Animated.View>

        {/* Stats Grid */}
        <View style={styles.statsGrid}>
          <View style={styles.statsRow}>
            <StatCard
              icon="briefcase-outline"
              label="Active Jobs"
              value={stats.activeJobs}
              color={Colors.info}
              bgColor={`${Colors.info}15`}
              index={0}
            />
            <StatCard
              icon="document-text-outline"
              label="Pending Invoices"
              value={stats.pendingInvoices}
              color={Colors.warning}
              bgColor={`${Colors.warning}15`}
              index={1}
            />
          </View>
          <View style={styles.statsRow}>
            <StatCard
              icon="checkmark-circle-outline"
              label="Completed"
              value={stats.completedJobs}
              color={Colors.success}
              bgColor={`${Colors.success}15`}
              index={2}
            />
            <StatCard
              icon="cash-outline"
              label="Total Earnings"
              value={`$${stats.totalEarnings.toLocaleString()}`}
              color={Colors.primary}
              bgColor={`${Colors.primary}15`}
              index={3}
            />
          </View>
        </View>

        {/* Active Jobs */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={[styles.sectionTitle, { color: colors.textPrimary }]}]Active Jobs</Text>
            <Pressable onPress={() => router.push('/vendor/jobs')}>
              <Text style={[styles.seeAll, { color: Colors.primary }]}]See All</Text>
            </Pressable>
          </View>

          {jobs.length > 0 ? (
            jobs.map((job, index) => (
              <JobCard key={job.id} job={job} index={index} />
            ))
          ) : (
            <View style={[styles.emptyCard, { backgroundColor: colors.card }]}>
              <Ionicons name="briefcase-outline" size={48} color={colors.textTertiary} />
              <Text style={[styles.emptyTitle, { color: colors.textPrimary }]}]
                No active jobs
              </Text>
              <Text style={[styles.emptyDesc, { color: colors.textSecondary }]}]
                New assignments will appear here
              </Text>
            </View>
          )}
        </View>

        {/* Quick Actions */}
        <View style={styles.section}>
          <Text style={[styles.sectionTitle, { color: colors.textPrimary }]}]Quick Actions</Text>
          
          <View style={styles.quickActions}>
            <Pressable
              style={[styles.actionCard, { backgroundColor: colors.card }]}
              onPress={() => router.push('/vendor/invoices')}
            >
              <View style={[styles.actionIcon, { backgroundColor: `${Colors.success}15` }]}>
                <Ionicons name="receipt-outline" size={24} color={Colors.success} />
              </View>
              <View style={styles.actionText}>
                <Text style={[styles.actionTitle, { color: colors.textPrimary }]}]My Invoices</Text>
                <Text style={[styles.actionDesc, { color: colors.textSecondary }]}]
                  View and submit invoices
                </Text>
              </View>
              <Ionicons name="chevron-forward" size={20} color={colors.textTertiary} />
            </Pressable>

            <Pressable
              style={[styles.actionCard, { backgroundColor: colors.card, marginTop: Spacing.md }]}
              onPress={() => router.push('/vendor/history')}
            >
              <View style={[styles.actionIcon, { backgroundColor: `${Colors.info}15` }]}>
                <Ionicons name="time-outline" size={24} color={Colors.info} />
              </View>
              <View style={styles.actionText}>
                <Text style={[styles.actionTitle, { color: colors.textPrimary }]}]Job History</Text>
                <Text style={[styles.actionDesc, { color: colors.textSecondary }]}]
                  View past completed work
                </Text>
              </View>
              <Ionicons name="chevron-forward" size={20} color={colors.textTertiary} />
            </Pressable>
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
  vendorName: { ...Typography.displayMedium },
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
  jobCard: {
    borderRadius: Radius.lg,
    borderWidth: 1,
    padding: Spacing.md,
    marginBottom: Spacing.md,
  },
  jobHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: Spacing.sm,
  },
  jobNumber: { ...Typography.labelMedium },
  statusBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: Radius.full,
  },
  statusText: { ...Typography.labelSmall, textTransform: 'capitalize' },
  jobTitle: { ...Typography.bodyLarge, fontWeight: '600', marginBottom: Spacing.sm },
  jobFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: Spacing.sm,
  },
  propertyTag: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  propertyText: { ...Typography.bodySmall },
  valueText: { ...Typography.bodyMedium, fontWeight: '600' },
  scheduleTag: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: Radius.md,
    alignSelf: 'flex-start',
  },
  scheduleText: { ...Typography.labelSmall },
  emptyCard: {
    borderRadius: Radius.lg,
    padding: Spacing.xl,
    alignItems: 'center',
  },
  emptyTitle: { ...Typography.bodyLarge, fontWeight: '600', marginTop: Spacing.md },
  emptyDesc: { ...Typography.bodySmall, marginTop: Spacing.sm, textAlign: 'center' },
  quickActions: { marginTop: Spacing.sm },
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
});
