import React, { useEffect, useState, useCallback, useRef } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity,
  RefreshControl, Alert, ActivityIndicator,
  TextInput, KeyboardAvoidingView, Platform, Keyboard,
  Modal, FlatList,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useTheme } from '@/context/ThemeContext';
import { Colors } from '@/theme/colors';
import { Spacing, Radius, Typography } from '@/theme/theme';
import { supabase } from '@/lib/supabase';
import { useToast } from '@/components/feedback';
import { useAuth } from '@/hooks/useAuth';
import { TicketRow } from '@/hooks/useTickets';

const STATUS_COLORS: Record<string, string> = {
  open: Colors.warning,
  in_progress: Colors.info,
  assigned: '#8B5CF6',
  completed: Colors.success,
  resolved: Colors.success,
  cancelled: Colors.error,
  pending_validation: Colors.primary,
};

const PRIORITY_COLORS: Record<string, string> = {
  low: Colors.info,
  medium: Colors.warning,
  high: '#F97316',
  critical: Colors.error,
};

interface Comment {
  id: string;
  comment: string;
  created_at: string;
  is_internal: boolean;
  user_id: string;
}

interface PropertyUser {
  id: string;
  full_name: string;
  email: string;
  role: string;
}

// Timer hook
function useTicketTimer(createdAt: string | null, status: string) {
  const [elapsed, setElapsed] = useState('00:00:00');
  
  useEffect(() => {
    if (!createdAt) return;
    
    const startTime = new Date(createdAt).getTime();
    const isActive = !['completed', 'resolved', 'cancelled'].includes(status);
    
    const formatTime = (ms: number) => {
      const seconds = Math.floor((ms / 1000) % 60);
      const minutes = Math.floor((ms / (1000 * 60)) % 60);
      const hours = Math.floor(ms / (1000 * 60 * 60));
      return `${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
    };
    
    if (!isActive) {
      setElapsed(formatTime(Date.now() - startTime));
      return;
    }
    
    const interval = setInterval(() => {
      const now = Date.now();
      const elapsed = now - startTime;
      setElapsed(formatTime(elapsed));
    }, 1000);
    
    return () => clearInterval(interval);
  }, [createdAt, status]);
  
  return elapsed;
}

export default function TicketDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { colors, theme } = useTheme();
  const router = useRouter();
  const { showSuccess, showError } = useToast();
  const { user: currentUser, membership } = useAuth();
  const isDark = theme === 'dark';
  const scrollViewRef = useRef<ScrollView>(null);

  const [ticket, setTicket] = useState<TicketRow | null>(null);
  const [comments, setComments] = useState<Comment[]>([]);
  const [loading, setLoading] = useState(true);
  
  const [commentText, setCommentText] = useState('');
  const [submittingComment, setSubmittingComment] = useState(false);
  
  const [isEditing, setIsEditing] = useState(false);
  const [editTitle, setEditTitle] = useState('');
  const [editDescription, setEditDescription] = useState('');
  const [savingEdit, setSavingEdit] = useState(false);

  const [showReassignModal, setShowReassignModal] = useState(false);
  const [propertyUsers, setPropertyUsers] = useState<PropertyUser[]>([]);
  const [reassigning, setReassigning] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  const elapsedTime = useTicketTimer(ticket?.created_at || null, ticket?.status || '');

  const fetchTicket = useCallback(async () => {
    if (!id) return;
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from('tickets')
        .select('*')
        .eq('id', id)
        .single();

      if (error) throw error;
      setTicket(data);

      const { data: commentData } = await supabase
        .from('ticket_comments')
        .select('*')
        .eq('ticket_id', id)
        .eq('is_internal', false)
        .order('created_at', { ascending: true });

      setComments(commentData || []);
    } catch (err: any) {
      Alert.alert('Error', err.message);
    } finally {
      setLoading(false);
    }
  }, [id]);

  const fetchPropertyUsers = async () => {
    if (!ticket?.property_id) return;
    
    try {
      const { data, error } = await supabase
        .from('property_memberships')
        .select(`
          user_id,
          role,
          users:user_id(id, email, user_metadata)
        `)
        .eq('property_id', ticket.property_id)
        .eq('is_active', true);

      if (error) throw error;

      const users = (data || []).map((item: any) => ({
        id: item.user_id,
        full_name: item.users?.user_metadata?.full_name || item.users?.email?.split('@')[0] || 'Unknown',
        email: item.users?.email || '',
        role: item.role,
      })).filter((u: PropertyUser) => u.id !== ticket.assigned_to);

      setPropertyUsers(users);
    } catch (err) {
      console.error('Error fetching property users:', err);
    }
  };

  useEffect(() => {
    fetchTicket();
  }, [fetchTicket]);

  const handleReassign = async (userId: string, userName: string) => {
    if (!ticket) return;
    setReassigning(true);
    
    try {
      const { error } = await supabase
        .from('tickets')
        .update({
          assigned_to: userId,
          assigned_to_name: userName,
          status: 'assigned',
          updated_at: new Date().toISOString(),
        })
        .eq('id', ticket.id);

      if (error) throw error;
      
      showSuccess('Reassigned', `Ticket assigned to ${userName}`);
      setShowReassignModal(false);
      await fetchTicket();
    } catch (err: any) {
      showError('Error', err.message);
    } finally {
      setReassigning(false);
    }
  };

  const handleSaveEdit = async () => {
    if (!ticket || !editTitle.trim()) return;
    
    setSavingEdit(true);
    try {
      const { error } = await supabase
        .from('tickets')
        .update({
          title: editTitle.trim(),
          description: editDescription.trim(),
          updated_at: new Date().toISOString(),
        })
        .eq('id', ticket.id);

      if (error) throw error;
      
      setIsEditing(false);
      showSuccess('Changes saved', 'Your request has been updated');
      await fetchTicket();
    } catch (err: any) {
      showError('Error', err.message);
    } finally {
      setSavingEdit(false);
    }
  };

  const handleAddComment = async () => {
    if (!ticket || !commentText.trim()) return;
    
    setSubmittingComment(true);
    try {
      const { error } = await supabase
        .from('ticket_comments')
        .insert({
          ticket_id: ticket.id,
          comment: commentText.trim(),
          is_internal: false,
          user_id: currentUser?.id,
        });

      if (error) throw error;
      
      setCommentText('');
      Keyboard.dismiss();
      
      setTimeout(() => {
        scrollViewRef.current?.scrollToEnd({ animated: true });
      }, 100);
      
      await fetchTicket();
    } catch (err: any) {
      showError('Error', err.message);
    } finally {
      setSubmittingComment(false);
    }
  };

  const handleCancelTicket = () => {
    if (!ticket) return;
    Alert.alert(
      'Cancel Request',
      'Are you sure you want to cancel this request?',
      [
        { text: 'Keep', style: 'cancel' },
        {
          text: 'Cancel Request',
          style: 'destructive',
          onPress: async () => {
            try {
              const { error } = await supabase
                .from('tickets')
                .update({ 
                  status: 'cancelled',
                  cancelled_at: new Date().toISOString(),
                })
                .eq('id', ticket.id);

              if (error) throw error;
              showSuccess('Cancelled', 'Your request has been cancelled');
              await fetchTicket();
            } catch (err: any) {
              showError('Error', err.message);
            }
          },
        },
      ]
    );
  };

  if (loading) {
    return (
      <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={Colors.primary} />
        </View>
      </SafeAreaView>
    );
  }

  if (!ticket) {
    return (
      <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
        <Text style={{ color: colors.textPrimary, textAlign: 'center', marginTop: 40 }}>
          Ticket not found
        </Text>
      </SafeAreaView>
    );
  }

  const isCompleted = ['completed', 'resolved'].includes(ticket.status);
  const canEdit = ['open', 'in_progress', 'on_hold'].includes(ticket.status) && !ticket.assigned_to;
  const canCancel = ['open', 'in_progress', 'on_hold'].includes(ticket.status);
  const canReassign = !['completed', 'resolved', 'cancelled'].includes(ticket.status);
  const userRole = membership?.org_role || membership?.properties?.[0]?.role;
  const isStaff = ['mst', 'staff', 'property_admin', 'org_admin'].includes(userRole || '');

  const filteredUsers = propertyUsers.filter(u => 
    u.full_name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    u.email.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={{ flex: 1 }}>
        <ScrollView
          ref={scrollViewRef}
          contentContainerStyle={styles.content}
          showsVerticalScrollIndicator={false}
          refreshControl={<RefreshControl refreshing={loading} onRefresh={fetchTicket} tintColor={Colors.primary} />}
        >
          {/* Header */}
          <View style={styles.header}>
            <TouchableOpacity style={styles.backBtn} onPress={() => router.back()}>
              <Ionicons name="arrow-back" size={24} color={colors.textPrimary} />
            </TouchableOpacity>
            <Text style={[styles.headerTitle, { color: colors.textPrimary }]}>
              #{ticket.ticket_number || ticket.id.slice(0, 8)}
            </Text>
            <View style={{ width: 40 }} />
          </View>

          {/* Status & Priority */}
          <View style={styles.badgeRow}>
            <View style={[styles.statusBadge, { backgroundColor: `${STATUS_COLORS[ticket.status]}20` }]}>
              <View style={[styles.statusDot, { backgroundColor: STATUS_COLORS[ticket.status] }]} />
              <Text style={[styles.statusText, { color: STATUS_COLORS[ticket.status] }]}>
                {ticket.status.replace('_', ' ')}
              </Text>
            </View>
            <View style={[styles.priorityBadge, { borderColor: PRIORITY_COLORS[ticket.priority] }]}>
              <Text style={[styles.priorityText, { color: PRIORITY_COLORS[ticket.priority] }]}>
                {ticket.priority}
              </Text>
            </View>
          </View>

          {/* Timer */}
          <View style={[styles.timerCard, { backgroundColor: isDark ? 'rgba(20, 26, 34, 0.55)' : colors.card }]}>
            <Ionicons name="time-outline" size={20} color={Colors.primary} />
            <Text style={[styles.timerLabel, { color: colors.textSecondary }]}>Elapsed</Text>
            <Text style={[styles.timerValue, { color: colors.textPrimary }]}>{elapsedTime}</Text>
          </View>

          {/* Title & Description */}
          {isEditing ? (
            <View style={styles.editContainer}>
              <Text style={[styles.editLabel, { color: colors.textTertiary }]}>Title</Text>
              <TextInput
                style={[styles.editInput, { color: colors.textPrimary, borderColor: colors.border, backgroundColor: isDark ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.03)' }]}
                value={editTitle}
                onChangeText={setEditTitle}
                maxLength={100}
              />
              <Text style={[styles.editLabel, { color: colors.textTertiary, marginTop: Spacing.sm }]}>Description</Text>
              <TextInput
                style={[styles.editInput, styles.editTextArea, { color: colors.textPrimary, borderColor: colors.border, backgroundColor: isDark ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.03)' }]}
                value={editDescription}
                onChangeText={setEditDescription}
                multiline
                maxLength={500}
              />
              <View style={styles.editButtons}>
                <TouchableOpacity
                  style={[styles.editButton, { borderColor: colors.border }]}
                  onPress={() => { setIsEditing(false); setEditTitle(ticket.title); setEditDescription(ticket.description || ''); }}
                >
                  <Text style={{ color: colors.textSecondary }}>Cancel</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.editButton, { backgroundColor: Colors.primary }]}
                  onPress={handleSaveEdit}
                  disabled={savingEdit}
                >
                  {savingEdit ? <ActivityIndicator size="small" color="#FFF" /> : <Text style={{ color: '#FFF' }}>Save</Text>}
                </TouchableOpacity>
              </View>
            </View>
          ) : (
            <>
              <View style={styles.titleRow}>
                <Text style={[styles.ticketTitle, { color: colors.textPrimary, flex: 1 }]}>{ticket.title}</Text>
                {canEdit && (
                  <TouchableOpacity
                    style={styles.editIconButton}
                    onPress={() => { setEditTitle(ticket.title); setEditDescription(ticket.description || ''); setIsEditing(true); }}
                  >
                    <Ionicons name="pencil" size={20} color={Colors.primary} />
                  </TouchableOpacity>
                )}
              </View>
              {ticket.description && <Text style={[styles.ticketDesc, { color: colors.textSecondary }]}>{ticket.description}</Text>}
            </>
          )}

          {/* Reassign Button (Staff only) */}
          {isStaff && canReassign && (
            <TouchableOpacity
              style={[styles.reassignButton, { backgroundColor: Colors.primary }]}
              onPress={() => { fetchPropertyUsers(); setShowReassignModal(true); }}
            >
              <Ionicons name="people-outline" size={18} color="#FFF" />
              <Text style={styles.reassignText}>Reassign Ticket</Text>
            </TouchableOpacity>
          )}

          {/* Cancel Button */}
          {canCancel && (
            <TouchableOpacity style={[styles.cancelButton, { borderColor: Colors.error }]} onPress={handleCancelTicket}>
              <Ionicons name="close-circle-outline" size={18} color={Colors.error} />
              <Text style={[styles.cancelText, { color: Colors.error }]}>Cancel Request</Text>
            </TouchableOpacity>
          )}

          {/* Comments Section */}
          <View style={styles.commentsSection}>
            <Text style={[styles.sectionTitle, { color: colors.textPrimary }]}>Updates ({comments.length})</Text>
            {comments.length > 0 ? (
              comments.map((c) => (
                <View key={c.id} style={[styles.commentCard, { backgroundColor: isDark ? 'rgba(20, 26, 34, 0.4)' : 'rgba(0,0,0,0.02)' }]}>
                  <Text style={{ color: colors.textPrimary }}>{c.comment}</Text>
                  <Text style={{ color: colors.textTertiary, fontSize: 12 }}>{new Date(c.created_at).toLocaleString()}</Text>
                </View>
              ))
            ) : (
              <Text style={{ color: colors.textSecondary, fontStyle: 'italic' }}>No updates yet</Text>
            )}
          </View>

          {/* Comment Input */}
          <View style={[styles.commentInputContainer, { backgroundColor: isDark ? 'rgba(20, 26, 34, 0.6)' : colors.card, borderColor: colors.border }]}>
            <TextInput
              style={[styles.commentInput, { color: colors.textPrimary }]}
              placeholder="Add an update..."
              placeholderTextColor={colors.textTertiary}
              value={commentText}
              onChangeText={setCommentText}
              multiline
              maxLength={500}
            />
            <TouchableOpacity
              style={[styles.sendButton, { backgroundColor: commentText.trim() ? Colors.primary : colors.border }]}
              onPress={handleAddComment}
              disabled={!commentText.trim() || submittingComment}
            >
              {submittingComment ? <ActivityIndicator size="small" color="#FFF" /> : <Ionicons name="send" size={20} color="#FFF" />}
            </TouchableOpacity>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>

      {/* Reassignment Modal */}
      <Modal
        visible={showReassignModal}
        animationType="slide"
        transparent
        onRequestClose={() => setShowReassignModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContent, { backgroundColor: colors.card }]}>
            <View style={styles.modalHeader}>
              <Text style={[styles.modalTitle, { color: colors.textPrimary }]}>Reassign Ticket</Text>
              <TouchableOpacity onPress={() => setShowReassignModal(false)}>
                <Ionicons name="close" size={24} color={colors.textPrimary} />
              </TouchableOpacity>
            </View>
            
            <TextInput
              style={[styles.searchInput, { color: colors.textPrimary, borderColor: colors.border, backgroundColor: isDark ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.03)' }]}
              placeholder="Search users..."
              placeholderTextColor={colors.textTertiary}
              value={searchQuery}
              onChangeText={setSearchQuery}
            />

            <FlatList
              data={filteredUsers}
              keyExtractor={(item) => item.id}
              renderItem={({ item }) => (
                <TouchableOpacity
                  style={[styles.userItem, { borderBottomColor: colors.border }]}
                  onPress={() => handleReassign(item.id, item.full_name)}
                  disabled={reassigning}
                >
                  <View>
                    <Text style={{ color: colors.textPrimary, fontWeight: '600' }}>{item.full_name}</Text>
                    <Text style={{ color: colors.textSecondary, fontSize: 12 }}>{item.email} • {item.role}</Text>
                  </View>
                  <Ionicons name="chevron-forward" size={20} color={colors.textTertiary} />
                </TouchableOpacity>
              )}
              ListEmptyComponent={
                <Text style={{ color: colors.textSecondary, textAlign: 'center', padding: Spacing.md }}>
                  No users found
                </Text>
              }
            />
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  loadingContainer: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: Spacing.md },
  backBtn: { width: 40, height: 40, justifyContent: 'center', alignItems: 'center' },
  headerTitle: { ...Typography.headlineMedium, flex: 1, textAlign: 'center' },
  content: { padding: Spacing.lg, paddingBottom: Spacing['3xl'] },
  badgeRow: { flexDirection: 'row', gap: Spacing.sm, marginBottom: Spacing.md },
  statusBadge: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 12, paddingVertical: 6, borderRadius: Radius.full },
  statusDot: { width: 8, height: 8, borderRadius: 4 },
  statusText: { ...Typography.labelMedium, textTransform: 'capitalize' },
  priorityBadge: { borderWidth: 1, paddingHorizontal: 12, paddingVertical: 6, borderRadius: Radius.full },
  priorityText: { ...Typography.labelMedium, textTransform: 'capitalize' },
  timerCard: { flexDirection: 'row', alignItems: 'center', gap: Spacing.sm, padding: Spacing.md, borderRadius: Radius.lg, marginBottom: Spacing.md },
  timerLabel: { ...Typography.bodyMedium },
  timerValue: { ...Typography.titleMedium, fontWeight: '700', marginLeft: 'auto' },
  titleRow: { flexDirection: 'row', alignItems: 'center', marginBottom: Spacing.sm },
  ticketTitle: { ...Typography.displaySmall, fontWeight: '600' },
  editIconButton: { width: 36, height: 36, borderRadius: 18, justifyContent: 'center', alignItems: 'center', backgroundColor: 'rgba(112, 143, 150, 0.1)' },
  ticketDesc: { ...Typography.bodyLarge, marginBottom: Spacing.lg, lineHeight: 24 },
  editContainer: { marginBottom: Spacing.md },
  editLabel: { ...Typography.labelMedium, marginBottom: 6 },
  editInput: { borderWidth: 1, borderRadius: Radius.md, padding: Spacing.sm, ...Typography.bodyMedium },
  editTextArea: { minHeight: 100, textAlignVertical: 'top' },
  editButtons: { flexDirection: 'row', justifyContent: 'flex-end', gap: Spacing.sm, marginTop: Spacing.md },
  editButton: { paddingVertical: 10, paddingHorizontal: 20, borderRadius: Radius.md, borderWidth: 1 },
  reassignButton: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', padding: Spacing.md, borderRadius: Radius.md, marginBottom: Spacing.md, gap: Spacing.sm },
  reassignText: { color: '#FFF', ...Typography.bodyMedium, fontWeight: '600' },
  cancelButton: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', padding: Spacing.md, borderRadius: Radius.md, borderWidth: 1, marginBottom: Spacing.lg, gap: Spacing.sm },
  cancelText: { ...Typography.bodyMedium, fontWeight: '600' },
  commentsSection: { marginBottom: Spacing.lg },
  sectionTitle: { ...Typography.titleMedium, marginBottom: Spacing.md },
  commentCard: { padding: Spacing.md, borderRadius: Radius.md, marginBottom: Spacing.sm },
  commentInputContainer: { flexDirection: 'row', alignItems: 'flex-end', padding: Spacing.sm, borderRadius: Radius.lg, borderWidth: 1 },
  commentInput: { flex: 1, ...Typography.bodyMedium, maxHeight: 100, paddingVertical: 8, paddingHorizontal: 12 },
  sendButton: { width: 40, height: 40, borderRadius: 20, justifyContent: 'center', alignItems: 'center', marginLeft: Spacing.sm },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'flex-end' },
  modalContent: { borderTopLeftRadius: Radius.lg, borderTopRightRadius: Radius.lg, padding: Spacing.lg, maxHeight: '80%' },
  modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: Spacing.md },
  modalTitle: { ...Typography.titleLarge },
  searchInput: { borderWidth: 1, borderRadius: Radius.md, padding: Spacing.md, marginBottom: Spacing.md },
  userItem: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: Spacing.md, borderBottomWidth: 1 },
});
