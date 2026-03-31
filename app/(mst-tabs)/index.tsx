/**
 * MST (Multi-Service Technician) Dashboard
 * Work orders, assignments, maintenance tasks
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

interface TechnicianStats {
  assignedTickets: number;
  inProgress: number;
  completedToday: number;
  pendingApproval: number;
}

interface WorkOrder {
  id: string;
  ticket_number: string;
  title: string;
  status: string;
  priority: string;
  property_name: string;
  created_at: string;
}

// Stat Card Component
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

// Work Order Card
function WorkOrderCard({ order, index }: { order: WorkOrder; index: number }) {
  const { colors, theme } = useTheme();
  const isDark = theme === 'dark';
  const router = useRouter();

  const translateX = useSharedValue(-20);
  const opacity = useSharedValue(0);

  useEffect(() => {
    const delay = index * 100;
    translateX.value = withDelay(delay, withSpring(0, springs.smooth));
    opacity.value = withDelay(delay, withTiming(1, { duration: 400 }));
  }, []);

  const cardStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: translateX.value }],
    opacity: opacity.value,
  }));

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'assigned': return Colors.info;
      case 'in_progress': return Colors.warning;
      case 'completed': return Colors.success;
      default: return Colors.textTertiary;
    }
  };

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case 'critical': return Colors.error;
      case 'high': return '#F97316';
      case 'medium': return Colors.warning;
      default: return Colors.info;
    }
  };

  return (
    <Pressable onPress={() => router.push(`/mst/ticket/${order.id}`)}>
      <Animated.View
        style={[
          styles.orderCard,
          {
            backgroundColor: isDark ? 'rgba(20, 26, 34, 0.55)' : 'rgba(255, 255, 255, 0.85)',
            borderColor: isDark ? 'rgba(255, 255, 255, 0.08)' : 'rgba(0, 0, 0, 0.04)',
          },
          isDark ? Shadows.sm : Shadows.md,
          cardStyle,
        ]}
      >
        <View style={styles.orderHeader}>
          <Text style={[styles.orderNumber, { color: colors.textTertiary }]}]
            #{order.ticket_number}
          </Text>
          <View style={[styles.statusBadge, { backgroundColor: `${getStatusColor(order.status)}20` }]}>
            <Text style={[styles.statusText, { color: getStatusColor(order.status) }]}]
              {order.status.replace('_', ' ')}
            </Text>
          </View>
        </View>

        <Text style={[styles.orderTitle, { color: colors.textPrimary }]}]
          {order.title}
        </Text>

        <View style={styles.orderFooter}>
          <View style={styles.propertyTag}>
            <Ionicons name="business-outline" size={14} color={colors.textTertiary} />
            <Text style={[styles.propertyText, { color: colors.textSecondary }]}]
              {order.property_name}
            </Text>
          </View>
          <View style={[styles.priorityBadge, { backgroundColor: `${getPriorityColor(order.priority)}20` }]}>
            <Text style={[styles.priorityText, { color: getPriorityColor(order.priority) }]}]
              {order.priority}
            </Text>
          </View>
        </View>
      </Animated.View>
    </Pressable>
  );
}

export default function MSTDashboard() {
  const { user } = useAuth();
  const { colors } = useTheme();
  const router = useRouter();
  
  const [stats, setStats] = useState<TechnicianStats>({
    assignedTickets: 0,
    inProgress: 0,
    completedToday: 0,
    pendingApproval: 0,
  });
  const [workOrders, setWorkOrders] = useState<WorkOrder[]>([]);
  const [refreshing, setRefreshing] = useState(false);

  const fetchDashboard = async () => {
    if (!user?.id) return;
    
    try {
      // Fetch assigned tickets count
      const { count: assignedCount } = await supabase
        .from('tickets')
        .select('*', { count: 'exact', head: true })
        .eq('assigned_to', user.id)
        .eq('status', 'assigned');

      // Fetch in progress count
      const { count: inProgressCount } = await supabase
        .from('tickets')
        .select('*', { count: 'exact', head: true })
        .eq('assigned_to', user.id)
        .eq('status', 'in_progress');

      // Fetch today's completed
      const today = new Date().toISOString().split('T')[0];
      const { count: completedCount } = await supabase
        .from('tickets')
        .select('*', { count: 'exact', head: true })
        .eq('assigned_to', user.id)
        .eq('status', 'completed')
        .gte('updated_at', today);

      setStats({
        assignedTickets: assignedCount || 0,
        inProgress: inProgressCount || 0,
        completedToday: completedCount || 0,
        pendingApproval: 0, // Would need approval workflow
      });

      // Fetch recent work orders
      const { data: orders } = await supabase
        .from('tickets')
        .select('id, ticket_number, title, status, priority, created_at, properties(name)')
        .eq('assigned_to', user.id)
        .in('status', ['assigned', 'in_progress'])
        .order('created_at', { ascending: false })
        .limit(5);

      setWorkOrders((orders || []).map(o => ({
        id: o.id,
        ticket_number: o.ticket_number,
        title: o.title,
        status: o.status,
        priority: o.priority,
        property_name: (o as any).properties?.name || 'Unknown',
        created_at: o.created_at,
      })));
    } catch (err) {
      console.error('Error fetching dashboard:', err);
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
          <Text style={[styles.greeting, { color: colors.textSecondary }]}]Technician Portal</Text>
          <Text style={[styles.techName, { color: colors.textPrimary }]}]
            {user?.user_metadata?.full_name || user?.email?.split('@')[0] || 'Technician'}
          </Text>
        </Animated.View>

        {/* Stats Grid */}
        <View style={styles.statsGrid}>
          <View style={styles.statsRow}>
            <StatCard
              icon="clipboard-outline"
              label="Assigned"
              value={stats.assignedTickets}
              color={Colors.info}
              bgColor={`${Colors.info}15`}
              index={0}
            />
            <StatCard
              icon="hammer-outline"
              label="In Progress"
              value={stats.inProgress}
              color={Colors.warning}
              bgColor={`${Colors.warning}15`}
              index={1}
            />
          </View>
          <View style={styles.statsRow}>
            <StatCard
              icon="checkmark-done-outline"
              label="Completed Today"
              value={stats.completedToday}
              color={Colors.success}
              bgColor={`${Colors.success}15`}
              index={2}
            />
            <StatCard
              icon="time-outline"
              label="Pending Approval"
              value={stats.pendingApproval}
              color={Colors.primary}
              bgColor={`${Colors.primary}15`}
              index={3}
            />
          </View>
        </View>

        {/* Today's Work Orders */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={[styles.sectionTitle, { color: colors.textPrimary }]}]My Work Orders</Text>
            <Pressable onPress={() => router.push('/mst/work-orders')}>
              <Text style={[styles.seeAll, { color: Colors.primary }]}]See All</Text>
            </Pressable>
          </View>

          {workOrders.length > 0 ? (
            workOrders.map((order, index) => (
              <WorkOrderCard key={order.id} order={order} index={index} />
            ))
          ) : (
            <View style={[styles.emptyCard, { backgroundColor: colors.card }]}>
              <Ionicons name="clipboard-outline" size={48} color={colors.textTertiary} />
              <Text style={[styles.emptyTitle, { color: colors.textPrimary }]}]
                No assigned work orders
              </Text>
              <Text style={[styles.emptyDesc, { color: colors.textSecondary }]}]
                Check back later for new assignments
              </Text>
            </View>
          )}
        </View>

        {/* Quick Actions */}
        <View style={styles.section}>
          <Text style={[styles.sectionTitle, { color: colors.textPrimary }]}]Quick Actions</Text>
          
          <View style={styles.quickActions}>
            <Pressable
              style={[styles.quickAction, { backgroundColor: colors.card }]}
              onPress={() => router.push('/mst/scan-qr')}
            >
              <View style={[styles.quickActionIcon, { backgroundColor: `${Colors.primary}15` }]}>
                <Ionicons name="qr-code-outline" size={24} color={Colors.primary} />
              </View>
              <Text style={[styles.quickActionText, { color: colors.textPrimary }]}]
                Scan QR Code
              </Text>
            </Pressable>

            <Pressable
              style={[styles.quickAction, { backgroundColor: colors.card }]}
              onPress={() => router.push('/mst/inventory')}
            >
              <View style={[styles.quickActionIcon, { backgroundColor: `${Colors.info}15` }]}>
                <Ionicons name="cube-outline" size={24} color={Colors.info} />
              </View>
              <Text style={[styles.quickActionText, { color: colors.textPrimary }]}]
                Inventory
              </Text>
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
  techName: { ...Typography.displayMedium },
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
  orderCard: {
    borderRadius: Radius.lg,
    borderWidth: 1,
    padding: Spacing.md,
    marginBottom: Spacing.md,
  },
  orderHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: Spacing.sm,
  },
  orderNumber: { ...Typography.labelMedium },
  statusBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: Radius.full,
  },
  statusText: { ...Typography.labelSmall, textTransform: 'capitalize' },
  orderTitle: { ...Typography.bodyLarge, fontWeight: '600', marginBottom: Spacing.sm },
  orderFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  propertyTag: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  propertyText: { ...Typography.bodySmall },
  priorityBadge: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: Radius.full,
  },
  priorityText: { ...Typography.labelSmall, textTransform: 'capitalize' },
  emptyCard: {
    borderRadius: Radius.lg,
    padding: Spacing.xl,
    alignItems: 'center',
  },
  emptyTitle: { ...Typography.bodyLarge, fontWeight: '600', marginTop: Spacing.md },
  emptyDesc: { ...Typography.bodySmall, marginTop: Spacing.sm, textAlign: 'center' },
  quickActions: {
    flexDirection: 'row',
    gap: Spacing.md,
  },
  quickAction: {
    flex: 1,
    borderRadius: Radius.lg,
    padding: Spacing.md,
    alignItems: 'center',
  },
  quickActionIcon: {
    width: 56,
    height: 56,
    borderRadius: 16,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: Spacing.sm,
  },
  quickActionText: { ...Typography.bodyMedium, fontWeight: '500' },
});
