import React, { useEffect, useState, useCallback } from 'react';
import { 
  View, Text, StyleSheet, FlatList, TouchableOpacity, 
  RefreshControl, ActivityIndicator 
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useTheme } from '@/context/ThemeContext';
import { Colors } from '@/theme/colors';
import { Spacing, Radius, Typography } from '@/theme/theme';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/hooks/useAuth';
import { useToast } from '@/components/feedback';

interface Invoice {
  id: string;
  invoice_number: string;
  amount: number;
  status: 'draft' | 'sent' | 'paid' | 'overdue' | 'cancelled';
  due_date: string;
  paid_date?: string;
  description?: string;
  items?: InvoiceItem[];
  created_at: string;
}

interface InvoiceItem {
  description: string;
  quantity: number;
  unit_price: number;
  amount: number;
}

interface Payment {
  id: string;
  invoice_id: string;
  amount: number;
  method: 'card' | 'bank_transfer' | 'cash' | 'check';
  status: 'pending' | 'completed' | 'failed' | 'refunded';
  paid_at: string;
}

const STATUS_COLORS: Record<string, string> = {
  draft: '#6B7280',
  sent: Colors.info,
  paid: Colors.success,
  overdue: Colors.error,
  cancelled: '#6B7280',
};

function formatCurrency(amount: number): string {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
  }).format(amount);
}

function InvoiceCard({ 
  invoice, 
  onPress 
}: { 
  invoice: Invoice; 
  onPress: () => void;
}) {
  const { colors } = useTheme();
  const statusColor = STATUS_COLORS[invoice.status] || Colors.info;
  const isOverdue = invoice.status === 'sent' && new Date(invoice.due_date) < new Date();

  return (
    <TouchableOpacity 
      style={[styles.invoiceCard, { backgroundColor: colors.card, borderColor: colors.border }]}
      onPress={onPress}
    >
      <View style={styles.invoiceHeader}>
        <View>
          <Text style={[styles.invoiceNumber, { color: colors.textPrimary }]}>
            #{invoice.invoice_number}
          </Text>
          <Text style={[styles.invoiceDate, { color: colors.textTertiary }}>
            Due {new Date(invoice.due_date).toLocaleDateString()}
          </Text>
        </View>
        <View style={[styles.statusBadge, { backgroundColor: `${statusColor}15` }]}>
          <Text style={[styles.statusText, { color: statusColor }]}>
            {isOverdue ? 'Overdue' : invoice.status}
          </Text>
        </View>
      </View>

      <View style={styles.invoiceFooter}>
        <Text style={[styles.amount, { color: colors.textPrimary }]}>
          {formatCurrency(invoice.amount)}
        </Text>
        <Ionicons name="chevron-forward" size={20} color={colors.textTertiary} />
      </View>

      {isOverdue && (
        <View style={[styles.overdueBanner, { backgroundColor: `${Colors.error}15` }]}>
          <Ionicons name="warning-outline" size={16} color={Colors.error} />
          <Text style={[styles.overdueText, { color: Colors.error }]}>Payment overdue</Text>
        </View>
      )}
    </TouchableOpacity>
  );
}

function PaymentCard({ payment }: { payment: Payment }) {
  const { colors } = useTheme();

  return (
    <View style={[styles.paymentCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
      <View style={styles.paymentIcon}>
        <Ionicons 
          name={payment.method === 'card' ? 'card-outline' : 'cash-outline'} 
          size={24} 
          color={Colors.success} 
        />
      </View>
      <View style={styles.paymentContent}>
        <Text style={[styles.paymentAmount, { color: colors.textPrimary }]}>
          {formatCurrency(payment.amount)}
        </Text>
        <Text style={[styles.paymentMethod, { color: colors.textSecondary }]}>
          {payment.method.replace('_', ' ')} • {new Date(payment.paid_at).toLocaleDateString()}
        </Text>
      </View>
      <View style={[styles.paymentStatus, { backgroundColor: `${Colors.success}15` }]}>
        <Text style={[styles.paymentStatusText, { color: Colors.success }]}>{payment.status}</Text>
      </View>
    </View>
  );
}

export default function BillingScreen() {
  const { colors, theme } = useTheme();
  const router = useRouter();
  const { showError } = useToast();
  const { user, membership } = useAuth();
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [payments, setPayments] = useState<Payment[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [activeTab, setActiveTab] = useState<'invoices' | 'history'>('invoices');

  const propertyId = membership?.properties?.[0]?.id;

  const fetchBillingData = useCallback(async () => {
    if (!user?.id || !propertyId) return;
    
    try {
      // Fetch invoices
      const { data: invoiceData, error: invoiceError } = await supabase
        .from('invoices')
        .select('*')
        .eq('user_id', user.id)
        .eq('property_id', propertyId)
        .order('created_at', { ascending: false });

      if (invoiceError) throw invoiceError;
      setInvoices(invoiceData || []);

      // Fetch payments
      const { data: paymentData, error: paymentError } = await supabase
        .from('payments')
        .select('*')
        .eq('user_id', user.id)
        .order('paid_at', { ascending: false });

      if (paymentError) throw paymentError;
      setPayments(paymentData || []);
    } catch (err) {
      console.error('Error fetching billing data:', err);
      showError('Error', 'Failed to load billing information');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [user?.id, propertyId]);

  useEffect(() => {
    fetchBillingData();
  }, [fetchBillingData]);

  // Calculate totals
  const totalDue = invoices
    .filter(i => i.status === 'sent' || i.status === 'overdue')
    .reduce((sum, i) => sum + i.amount, 0);
  
  const totalPaid = payments
    .filter(p => p.status === 'completed')
    .reduce((sum, p) => sum + p.amount, 0);

  if (loading) {
    return (
      <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={Colors.primary} />
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
      {/* Header */}
      <View style={styles.header}>
        <Text style={[styles.title, { color: colors.textPrimary }]}>Billing</Text>
      </View>

      {/* Summary Cards */}
      <View style={styles.summaryRow}>
        <View style={[styles.summaryCard, { backgroundColor: Colors.error + '15' }]}>
          <Text style={[styles.summaryLabel, { color: colors.textSecondary }]}>Amount Due</Text>
          <Text style={[styles.summaryValue, { color: Colors.error }]}>{formatCurrency(totalDue)}</Text>
        </View>
        <View style={[styles.summaryCard, { backgroundColor: Colors.success + '15' }]}>
          <Text style={[styles.summaryLabel, { color: colors.textSecondary }]}>Total Paid</Text>
          <Text style={[styles.summaryValue, { color: Colors.success }]}>{formatCurrency(totalPaid)}</Text>
        </View>
      </View>

      {/* Tab Switcher */}
      <View style={styles.tabContainer}>
        <TouchableOpacity
          style={[
            styles.tab,
            activeTab === 'invoices' && { backgroundColor: Colors.primary }
          ]}
          onPress={() => setActiveTab('invoices')}
        >
          <Text style={[
            styles.tabText,
            { color: activeTab === 'invoices' ? '#FFF' : colors.textSecondary }
          ]}>
            Invoices ({invoices.length})
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[
            styles.tab,
            activeTab === 'history' && { backgroundColor: Colors.primary }
          ]}
          onPress={() => setActiveTab('history')}
        >
          <Text style={[
            styles.tabText,
            { color: activeTab === 'history' ? '#FFF' : colors.textSecondary }
          ]}>
            Payment History
          </Text>
        </TouchableOpacity>
      </View>

      {/* Content */}
      {activeTab === 'invoices' ? (
        <FlatList
          data={invoices}
          keyExtractor={(item) => item.id}
          renderItem={({ item }) => (
            <InvoiceCard
              invoice={item}
              onPress={() => router.push({
                pathname: '/billing/[id]',
                params: { id: item.id },
              })}
            />
          )}
          contentContainerStyle={styles.list}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={fetchBillingData} tintColor={Colors.primary} />
          }
          ListEmptyComponent={
            <View style={styles.emptyState}>
              <Ionicons name="receipt-outline" size={48} color={colors.textTertiary} />
              <Text style={[styles.emptyTitle, { color: colors.textPrimary }]}>No invoices</Text>
              <Text style={[styles.emptySubtitle, { color: colors.textSecondary }]}>
                Your invoices will appear here
              </Text>
            </View>
          }
        />
      ) : (
        <FlatList
          data={payments}
          keyExtractor={(item) => item.id}
          renderItem={({ item }) => <PaymentCard payment={item} />}
          contentContainerStyle={styles.list}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={fetchBillingData} tintColor={Colors.primary} />
          }
          ListEmptyComponent={
            <View style={styles.emptyState}>
              <Ionicons name="card-outline" size={48} color={colors.textTertiary} />
              <Text style={[styles.emptyTitle, { color: colors.textPrimary }]}>No payments</Text>
              <Text style={[styles.emptySubtitle, { color: colors.textSecondary }]}>
                Your payment history will appear here
              </Text>
            </View>
          }
        />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  loadingContainer: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  header: {
    padding: Spacing.lg,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(0,0,0,0.05)',
  },
  title: { ...Typography.displaySmall },
  summaryRow: {
    flexDirection: 'row',
    padding: Spacing.lg,
    gap: Spacing.md,
  },
  summaryCard: {
    flex: 1,
    padding: Spacing.md,
    borderRadius: Radius.lg,
  },
  summaryLabel: { ...Typography.labelMedium, marginBottom: 4 },
  summaryValue: { ...Typography.titleLarge, fontWeight: '700' },
  tabContainer: {
    flexDirection: 'row',
    marginHorizontal: Spacing.lg,
    marginBottom: Spacing.md,
    backgroundColor: 'rgba(0,0,0,0.05)',
    borderRadius: Radius.full,
    padding: 4,
  },
  tab: {
    flex: 1,
    paddingVertical: Spacing.sm,
    borderRadius: Radius.full,
    alignItems: 'center',
  },
  tabText: { ...Typography.labelMedium },
  list: { padding: Spacing.lg },
  invoiceCard: {
    borderRadius: Radius.lg,
    borderWidth: 1,
    marginBottom: Spacing.md,
    overflow: 'hidden',
  },
  invoiceHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    padding: Spacing.md,
  },
  invoiceNumber: { ...Typography.bodyMedium, fontWeight: '600' },
  invoiceDate: { ...Typography.bodySmall, marginTop: 2 },
  statusBadge: {
    paddingHorizontal: Spacing.sm,
    paddingVertical: 4,
    borderRadius: Radius.full,
  },
  statusText: { ...Typography.labelSmall, textTransform: 'capitalize' },
  invoiceFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: Spacing.md,
    borderTopWidth: 1,
    borderTopColor: 'rgba(0,0,0,0.05)',
  },
  amount: { ...Typography.titleMedium, fontWeight: '700' },
  overdueBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    padding: Spacing.sm,
  },
  overdueText: { ...Typography.labelMedium },
  paymentCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: Spacing.md,
    borderRadius: Radius.lg,
    borderWidth: 1,
    marginBottom: Spacing.md,
  },
  paymentIcon: {
    width: 48,
    height: 48,
    borderRadius: Radius.md,
    backgroundColor: `${Colors.success}15`,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: Spacing.md,
  },
  paymentContent: { flex: 1 },
  paymentAmount: { ...Typography.bodyMedium, fontWeight: '600' },
  paymentMethod: { ...Typography.bodySmall },
  paymentStatus: {
    paddingHorizontal: Spacing.sm,
    paddingVertical: 4,
    borderRadius: Radius.full,
  },
  paymentStatusText: { ...Typography.labelSmall, textTransform: 'capitalize' },
  emptyState: {
    alignItems: 'center',
    paddingTop: 60,
    paddingHorizontal: Spacing.xl,
  },
  emptyTitle: { ...Typography.headlineMedium, marginTop: Spacing.lg, marginBottom: Spacing.sm },
  emptySubtitle: { ...Typography.bodyMedium, textAlign: 'center' },
});
