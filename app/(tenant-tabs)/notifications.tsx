import React, { useState } from 'react';
import { View, Text, StyleSheet, FlatList, TouchableOpacity, RefreshControl, Switch } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useTheme } from '@/context/ThemeContext';
import { Colors } from '@/theme/colors';
import { Spacing, Radius, Typography } from '@/theme/theme';
import { useNotifications, Notification } from '@/hooks/useNotifications';

const NOTIFICATION_ICONS: Record<string, keyof typeof Ionicons.glyphMap> = {
  ticket_update: 'construct-outline',
  booking_reminder: 'calendar-outline',
  announcement: 'megaphone-outline',
  visitor: 'walk-outline',
  payment: 'card-outline',
};

const NOTIFICATION_COLORS: Record<string, string> = {
  ticket_update: Colors.info,
  booking_reminder: Colors.success,
  announcement: Colors.warning,
  visitor: Colors.primary,
  payment: Colors.error,
};

function NotificationItem({ 
  notification, 
  onPress 
}: { 
  notification: Notification; 
  onPress: () => void;
}) {
  const { colors } = useTheme();
  const icon = NOTIFICATION_ICONS[notification.type] || 'notifications-outline';
  const color = NOTIFICATION_COLORS[notification.type] || Colors.info;

  return (
    <TouchableOpacity 
      style={[
        styles.notificationItem,
        { 
          backgroundColor: notification.read ? colors.card : `${color}08`,
          borderLeftColor: color,
        }
      ]}
      onPress={onPress}
    >
      <View style={[styles.iconContainer, { backgroundColor: `${color}15` }]}>
        <Ionicons name={icon} size={20} color={color} />
      </View>
      
      <View style={styles.content}>
        <Text style={[styles.title, { color: colors.textPrimary }]} numberOfLines={1}>
          {notification.title}
        </Text>
        <Text style={[styles.body, { color: colors.textSecondary }]} numberOfLines={2}>
          {notification.body}</Text>
        <Text style={[styles.time, { color: colors.textTertiary }}>
          {new Date(notification.created_at).toLocaleString()}
        </Text>
      </View>

      {!notification.read && (
        <View style={[styles.unreadDot, { backgroundColor: color }]} />
      )}
    </TouchableOpacity>
  );
}

export default function NotificationsScreen() {
  const { colors, theme } = useTheme();
  const router = useRouter();
  const { 
    notifications, 
    unreadCount, 
    loading, 
    fetchNotifications, 
    markAllAsRead,
    notificationSettings,
    updateSettings,
  } = useNotifications();
  const [showSettings, setShowSettings] = useState(false);

  const handleNotificationPress = (notification: Notification) => {
    // Navigate based on notification type
    switch (notification.type) {
      case 'ticket_update':
        if (notification.data?.ticket_id) {
          router.push(`/request/${notification.data.ticket_id}`);
        }
        break;
      case 'booking_reminder':
        router.push('/(tenant-tabs)/rooms');
        break;
      case 'announcement':
        // Navigate to announcements
        break;
      case 'visitor':
        // Navigate to visitor management
        break;
      case 'payment':
        // Navigate to billing
        break;
    }
  };

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
      {/* Header */}
      <View style={styles.header}>
        <Text style={[styles.title, { color: colors.textPrimary }]}>
          Notifications {unreadCount > 0 && `(${unreadCount})`}
        </Text>
        <View style={styles.headerActions}>
          {unreadCount > 0 && (
            <TouchableOpacity style={styles.actionBtn} onPress={markAllAsRead}>
              <Text style={[styles.actionText, { color: Colors.primary }]}>Mark all read</Text>
            </TouchableOpacity>
          )}
          <TouchableOpacity style={styles.actionBtn} onPress={() => setShowSettings(!showSettings)}>
            <Ionicons name="settings-outline" size={22} color={colors.textPrimary} />
          </TouchableOpacity>
        </View>
      </View>

      {/* Settings Panel */}
      {showSettings && (
        <View style={[styles.settingsPanel, { backgroundColor: theme === 'dark' ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.03)' }]}>
          <Text style={[styles.settingsTitle, { color: colors.textPrimary }]}>Notification Preferences</Text>
          
          <View style={styles.settingRow}>
            <Text style={[styles.settingLabel, { color: colors.textSecondary }]}>Push Notifications</Text>
            <Switch
              value={notificationSettings.push_enabled}
              onValueChange={(v) => updateSettings({ push_enabled: v })}
              trackColor={{ false: colors.border, true: Colors.primary }}
            />
          </View>

          <View style={styles.settingRow}>
            <Text style={[styles.settingLabel, { color: colors.textSecondary }]}>Ticket Updates</Text>
            <Switch
              value={notificationSettings.ticket_updates}
              onValueChange={(v) => updateSettings({ ticket_updates: v })}
              trackColor={{ false: colors.border, true: Colors.primary }}
            />
          </View>

          <View style={styles.settingRow}>
            <Text style={[styles.settingLabel, { color: colors.textSecondary }]}>Booking Reminders</Text>
            <Switch
              value={notificationSettings.booking_reminders}
              onValueChange={(v) => updateSettings({ booking_reminders: v })}
              trackColor={{ false: colors.border, true: Colors.primary }}
            />
          </View>

          <View style={styles.settingRow}>
            <Text style={[styles.settingLabel, { color: colors.textSecondary }]}>Announcements</Text>
            <Switch
              value={notificationSettings.announcements}
              onValueChange={(v) => updateSettings({ announcements: v })}
              trackColor={{ false: colors.border, true: Colors.primary }}
            />
          </View>

          <View style={styles.settingRow}>
            <Text style={[styles.settingLabel, { color: colors.textSecondary }]}>Visitor Alerts</Text>
            <Switch
              value={notificationSettings.visitor_alerts}
              onValueChange={(v) => updateSettings({ visitor_alerts: v })}
              trackColor={{ false: colors.border, true: Colors.primary }}
            />
          </View>

          <View style={styles.settingRow}>
            <Text style={[styles.settingLabel, { color: colors.textSecondary }]}>Payment Reminders</Text>
            <Switch
              value={notificationSettings.payment_reminders}
              onValueChange={(v) => updateSettings({ payment_reminders: v })}
              trackColor={{ false: colors.border, true: Colors.primary }}
            />
          </View>
        </View>
      )}

      {/* Notifications List */}
      <FlatList
        data={notifications}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => (
          <NotificationItem 
            notification={item} 
            onPress={() => handleNotificationPress(item)}
          />
        )}
        contentContainerStyle={styles.list}
        refreshControl={
          <RefreshControl 
            refreshing={loading} 
            onRefresh={fetchNotifications}
            tintColor={Colors.primary}
          />
        }
        ListEmptyComponent={
          <View style={styles.emptyState}>
            <Ionicons name="notifications-off-outline" size={48} color={colors.textTertiary} />
            <Text style={[styles.emptyTitle, { color: colors.textPrimary }]}>No notifications</Text>
            <Text style={[styles.emptySubtitle, { color: colors.textSecondary }]}>
              You're all caught up! Check back later for updates.
            </Text>
          </View>
        }
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: Spacing.lg,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(0,0,0,0.05)',
  },
  title: { ...Typography.displaySmall },
  headerActions: { flexDirection: 'row', alignItems: 'center', gap: Spacing.md },
  actionBtn: { padding: Spacing.sm },
  actionText: { ...Typography.labelMedium },
  settingsPanel: { padding: Spacing.lg, margin: Spacing.lg, borderRadius: Radius.lg },
  settingsTitle: { ...Typography.titleMedium, marginBottom: Spacing.md },
  settingRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: Spacing.sm,
  },
  settingLabel: { ...Typography.bodyMedium },
  list: { padding: Spacing.lg },
  notificationItem: {
    flexDirection: 'row',
    padding: Spacing.md,
    borderRadius: Radius.lg,
    marginBottom: Spacing.sm,
    borderLeftWidth: 3,
  },
  iconContainer: {
    width: 44,
    height: 44,
    borderRadius: Radius.md,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: Spacing.md,
  },
  content: { flex: 1 },
  title: { ...Typography.bodyMedium, fontWeight: '600', marginBottom: 2 },
  body: { ...Typography.bodySmall, marginBottom: 4 },
  time: { ...Typography.labelSmall },
  unreadDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    marginLeft: Spacing.sm,
    alignSelf: 'center',
  },
  emptyState: {
    alignItems: 'center',
    paddingTop: 80,
    paddingHorizontal: Spacing.xl,
  },
  emptyTitle: { ...Typography.headlineMedium, marginTop: Spacing.lg, marginBottom: Spacing.sm },
  emptySubtitle: { ...Typography.bodyMedium, textAlign: 'center' },
});
