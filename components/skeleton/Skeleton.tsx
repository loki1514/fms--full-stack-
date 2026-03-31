/**
 * Skeleton Loading Components
 * Shimmer placeholders for loading states
 */

import React from 'react';
import { View, StyleSheet, Dimensions } from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withRepeat,
  withTiming,
  interpolate,
} from 'react-native-reanimated';
import { useTheme } from '@/context/ThemeContext';

const { width: SCREEN_WIDTH } = Dimensions.get('window');

interface SkeletonProps {
  width?: number | string;
  height?: number;
  borderRadius?: number;
  style?: any;
}

export function Skeleton({
  width = '100%',
  height = 16,
  borderRadius = 8,
  style,
}: SkeletonProps) {
  const { colors } = useTheme();
  const shimmer = useSharedValue(0);

  React.useEffect(() => {
    shimmer.value = withRepeat(
      withTiming(1, { duration: 1500 }),
      -1,
      true
    );
  }, []);

  const animatedStyle = useAnimatedStyle(() => {
    const translateX = interpolate(
      shimmer.value,
      [0, 1],
      [-SCREEN_WIDTH, SCREEN_WIDTH]
    );

    return {
      transform: [{ translateX }],
    };
  });

  const widthStyle = typeof width === 'number' ? { width } : { width: width as string };

  return (
    <View
      style={[
        styles.container,
        {
          height,
          borderRadius,
          backgroundColor: colors.borderSubtle,
        },
        widthStyle,
        style,
      ]}
    >
      <Animated.View
        style={[
          styles.shimmer,
          {
            backgroundColor: colors.surfaceElevated,
            opacity: 0.5,
          },
          animatedStyle,
        ]}
      />
    </View>
  );
}

// Pre-built skeleton patterns
export function CardSkeleton() {
  const { colors } = useTheme();
  
  return (
    <View style={[styles.card, { backgroundColor: colors.card }]}>
      <Skeleton width={120} height={16} borderRadius={4} />
      <Skeleton width="80%" height={14} borderRadius={4} style={{ marginTop: 12 }} />
      <Skeleton width="60%" height={14} borderRadius={4} style={{ marginTop: 8 }} />
      <View style={styles.row}>
        <Skeleton width={80} height={24} borderRadius={12} />
        <Skeleton width={60} height={20} borderRadius={4} />
      </View>
    </View>
  );
}

export function TicketCardSkeleton() {
  const { colors } = useTheme();
  
  return (
    <View style={[styles.ticketCard, { backgroundColor: colors.card }]}>
      <View style={styles.ticketHeader}>
        <Skeleton width={100} height={16} borderRadius={4} />
        <Skeleton width={80} height={24} borderRadius={12} />
      </View>
      <Skeleton width="90%" height={14} borderRadius={4} style={{ marginTop: 12 }} />
      <Skeleton width="70%" height={14} borderRadius={4} style={{ marginTop: 8 }} />
      <View style={styles.ticketFooter}>
        <Skeleton width={60} height={20} borderRadius={4} />
        <Skeleton width={40} height={20} borderRadius={4} />
      </View>
    </View>
  );
}

export function StatCardSkeleton() {
  const { colors } = useTheme();
  
  return (
    <View style={[styles.statCard, { backgroundColor: colors.card }]}>
      <Skeleton width={40} height={40} borderRadius={20} />
      <Skeleton width={60} height={28} borderRadius={4} style={{ marginTop: 12 }} />
      <Skeleton width={80} height={14} borderRadius={4} style={{ marginTop: 8 }} />
    </View>
  );
}

export function RoomCardSkeleton() {
  const { colors } = useTheme();
  
  return (
    <View style={[styles.roomCard, { backgroundColor: colors.card }]}>
      <Skeleton width="100%" height={120} borderRadius={12} />
      <Skeleton width={150} height={18} borderRadius={4} style={{ marginTop: 12 }} />
      <View style={styles.roomDetails}>
        <Skeleton width={80} height={14} borderRadius={4} />
        <Skeleton width={60} height={14} borderRadius={4} />
      </View>
    </View>
  );
}

export function ListSkeleton({ count = 3 }: { count?: number }) {
  return (
    <>
      {Array.from({ length: count }).map((_, i) => (
        <CardSkeleton key={i} />
      ))}
    </>
  );
}

export function TicketListSkeleton({ count = 3 }: { count?: number }) {
  return (
    <>
      {Array.from({ length: count }).map((_, i) => (
        <TicketCardSkeleton key={i} />
      ))}
    </>
  );
}

export function ProfileSkeleton() {
  const { colors } = useTheme();
  
  return (
    <View style={[styles.profileContainer, { backgroundColor: colors.background }]}>
      <View style={styles.avatarSection}>
        <Skeleton width={80} height={80} borderRadius={40} />
        <Skeleton width={150} height={20} borderRadius={4} style={{ marginTop: 16 }} />
        <Skeleton width={200} height={14} borderRadius={4} style={{ marginTop: 8 }} />
      </View>
      <View style={[styles.infoSection, { backgroundColor: colors.card }]}>
        <Skeleton width="100%" height={20} borderRadius={4} />
        <Skeleton width="90%" height={20} borderRadius={4} style={{ marginTop: 16 }} />
        <Skeleton width="95%" height={20} borderRadius={4} style={{ marginTop: 16 }} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    overflow: 'hidden',
  },
  shimmer: {
    ...StyleSheet.absoluteFillObject,
    width: '100%',
  },
  card: {
    padding: 16,
    marginHorizontal: 16,
    marginVertical: 8,
    borderRadius: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 16,
  },
  ticketCard: {
    padding: 16,
    marginHorizontal: 16,
    marginVertical: 8,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(0,0,0,0.05)',
  },
  ticketHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  ticketFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 12,
  },
  statCard: {
    padding: 16,
    borderRadius: 12,
    width: 160,
    marginRight: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  roomCard: {
    padding: 16,
    marginHorizontal: 16,
    marginVertical: 8,
    borderRadius: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  roomDetails: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 8,
  },
  profileContainer: {
    flex: 1,
    paddingTop: 24,
  },
  avatarSection: {
    alignItems: 'center',
    paddingVertical: 32,
  },
  infoSection: {
    margin: 16,
    padding: 16,
    borderRadius: 12,
  },
});
