import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { Platform } from 'react-native';
import * as Notifications from 'expo-notifications';
import * as Device from 'expo-device';
import { supabase } from '@/lib/supabase';
import { useAuth } from './useAuth';

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge: true,
  }),
});

export interface Notification {
  id: string;
  user_id: string;
  type: 'ticket_update' | 'booking_reminder' | 'announcement' | 'visitor' | 'payment';
  title: string;
  body: string;
  data?: Record<string, any>;
  read: boolean;
  created_at: string;
}

interface NotificationContextType {
  notifications: Notification[];
  unreadCount: number;
  loading: boolean;
  pushToken: string | null;
  requestPermissions: () => Promise<boolean>;
  markAsRead: (id: string) => Promise<void>;
  markAllAsRead: () => Promise<void>;
  fetchNotifications: () => Promise<void>;
  notificationSettings: NotificationSettings;
  updateSettings: (settings: Partial<NotificationSettings>) => Promise<void>;
}

export interface NotificationSettings {
  push_enabled: boolean;
  email_enabled: boolean;
  ticket_updates: boolean;
  booking_reminders: boolean;
  announcements: boolean;
  visitor_alerts: boolean;
  payment_reminders: boolean;
}

const NotificationContext = createContext<NotificationContextType | undefined>(undefined);

export function NotificationProvider({ children }: { children: React.ReactNode }) {
  const { user } = useAuth();
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(false);
  const [pushToken, setPushToken] = useState<string | null>(null);
  const [settings, setSettings] = useState<NotificationSettings>({
    push_enabled: true,
    email_enabled: true,
    ticket_updates: true,
    booking_reminders: true,
    announcements: true,
    visitor_alerts: true,
    payment_reminders: true,
  });

  // Request push notification permissions
  const requestPermissions = async (): Promise<boolean> => {
    if (!Device.isDevice) {
      console.log('Push notifications require physical device');
      return false;
    }

    const { status: existingStatus } = await Notifications.getPermissionsAsync();
    let finalStatus = existingStatus;

    if (existingStatus !== 'granted') {
      const { status } = await Notifications.requestPermissionsAsync();
      finalStatus = status;
    }

    if (finalStatus !== 'granted') {
      console.log('Push notification permission denied');
      return false;
    }

    // Get push token
    const token = await Notifications.getExpoPushTokenAsync({
      projectId: process.env.EXPO_PUBLIC_PROJECT_ID,
    });
    
    setPushToken(token.data);

    // Save token to user profile
    if (user?.id) {
      await supabase
        .from('user_profiles')
        .update({ push_token: token.data, push_enabled: true })
        .eq('id', user.id);
    }

    if (Platform.OS === 'android') {
      await Notifications.setNotificationChannelAsync('default', {
        name: 'Default',
        importance: Notifications.AndroidImportance.MAX,
        vibrationPattern: [0, 250, 250, 250],
        lightColor: '#FF231F7C',
      });
    }

    return true;
  };

  // Fetch notifications from database
  const fetchNotifications = useCallback(async () => {
    if (!user?.id) return;
    
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from('notifications')
        .select('*')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false })
        .limit(50);

      if (error) throw error;
      
      setNotifications(data || []);
      setUnreadCount((data || []).filter(n => !n.read).length);
    } catch (err) {
      console.error('Error fetching notifications:', err);
    } finally {
      setLoading(false);
    }
  }, [user?.id]);

  // Fetch notification settings
  const fetchSettings = useCallback(async () => {
    if (!user?.id) return;

    try {
      const { data, error } = await supabase
        .from('user_notification_settings')
        .select('*')
        .eq('user_id', user.id)
        .single();

      if (error && error.code !== 'PGRST116') throw error;
      
      if (data) {
        setSettings({
          push_enabled: data.push_enabled ?? true,
          email_enabled: data.email_enabled ?? true,
          ticket_updates: data.ticket_updates ?? true,
          booking_reminders: data.booking_reminders ?? true,
          announcements: data.announcements ?? true,
          visitor_alerts: data.visitor_alerts ?? true,
          payment_reminders: data.payment_reminders ?? true,
        });
      }
    } catch (err) {
      console.error('Error fetching notification settings:', err);
    }
  }, [user?.id]);

  // Mark single notification as read
  const markAsRead = async (id: string) => {
    try {
      await supabase
        .from('notifications')
        .update({ read: true })
        .eq('id', id);

      setNotifications(prev => 
        prev.map(n => n.id === id ? { ...n, read: true } : n)
      );
      setUnreadCount(prev => Math.max(0, prev - 1));
    } catch (err) {
      console.error('Error marking notification as read:', err);
    }
  };

  // Mark all notifications as read
  const markAllAsRead = async () => {
    if (!user?.id) return;

    try {
      await supabase
        .from('notifications')
        .update({ read: true })
        .eq('user_id', user.id)
        .eq('read', false);

      setNotifications(prev => prev.map(n => ({ ...n, read: true })));
      setUnreadCount(0);
    } catch (err) {
      console.error('Error marking all notifications as read:', err);
    }
  };

  // Update notification settings
  const updateSettings = async (newSettings: Partial<NotificationSettings>) => {
    if (!user?.id) return;

    const updated = { ...settings, ...newSettings };
    setSettings(updated);

    try {
      await supabase
        .from('user_notification_settings')
        .upsert({
          user_id: user.id,
          ...updated,
          updated_at: new Date().toISOString(),
        });
    } catch (err) {
      console.error('Error updating notification settings:', err);
    }
  };

  // Listen for push notifications
  useEffect(() => {
    const subscription = Notifications.addNotificationReceivedListener(notification => {
      console.log('Notification received:', notification);
      fetchNotifications();
    });

    const responseSubscription = Notifications.addNotificationResponseReceivedListener(response => {
      const data = response.notification.request.content.data;
      console.log('Notification tapped:', data);
      // Deep linking handled in root layout
    });

    return () => {
      subscription.remove();
      responseSubscription.remove();
    };
  }, [fetchNotifications]);

  // Subscribe to real-time notifications
  useEffect(() => {
    if (!user?.id) return;

    const subscription = supabase
      .channel(`notifications:${user.id}`)
      .on('postgres_changes', {
        event: 'INSERT',
        schema: 'public',
        table: 'notifications',
        filter: `user_id=eq.${user.id}`,
      }, (payload) => {
        const newNotification = payload.new as Notification;
        setNotifications(prev => [newNotification, ...prev]);
        if (!newNotification.read) {
          setUnreadCount(prev => prev + 1);
        }
      })
      .subscribe();

    return () => {
      subscription.unsubscribe();
    };
  }, [user?.id]);

  // Initial fetch
  useEffect(() => {
    if (user?.id) {
      fetchNotifications();
      fetchSettings();
      requestPermissions();
    }
  }, [user?.id, fetchNotifications, fetchSettings]);

  return (
    <NotificationContext.Provider value={{
      notifications,
      unreadCount,
      loading,
      pushToken,
      requestPermissions,
      markAsRead,
      markAllAsRead,
      fetchNotifications,
      notificationSettings: settings,
      updateSettings,
    }}>
      {children}
    </NotificationContext.Provider>
  );
}

export const useNotifications = () => {
  const context = useContext(NotificationContext);
  if (!context) {
    throw new Error('useNotifications must be used within NotificationProvider');
  }
  return context;
};
