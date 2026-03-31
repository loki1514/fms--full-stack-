import React, { useEffect, useState, useCallback } from 'react';
import { 
  View, Text, StyleSheet, FlatList, TouchableOpacity, 
  RefreshControl, Alert, ActivityIndicator 
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import * as FileSystem from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import { useTheme } from '@/context/ThemeContext';
import { Colors } from '@/theme/colors';
import { Spacing, Radius, Typography } from '@/theme/theme';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/hooks/useAuth';
import { useToast } from '@/components/feedback';

interface Document {
  id: string;
  property_id: string;
  title: string;
  category: 'policy' | 'lease' | 'maintenance' | 'emergency' | 'general';
  file_url: string;
  file_name: string;
  file_size: number;
  mime_type: string;
  created_at: string;
  updated_at: string;
}

const CATEGORY_ICONS: Record<string, keyof typeof Ionicons.glyphMap> = {
  policy: 'shield-outline',
  lease: 'document-text-outline',
  maintenance: 'construct-outline',
  emergency: 'warning-outline',
  general: 'folder-outline',
};

const CATEGORY_COLORS: Record<string, string> = {
  policy: Colors.info,
  lease: Colors.primary,
  maintenance: Colors.warning,
  emergency: Colors.error,
  general: '#6B7280',
};

function formatFileSize(bytes: number): string {
  if (bytes === 0) return '0 Bytes';
  const k = 1024;
  const sizes = ['Bytes', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
}

function DocumentCard({ 
  document, 
  onPress,
  isDownloaded,
  onDownload,
  onShare,
}: { 
  document: Document; 
  onPress: () => void;
  isDownloaded: boolean;
  onDownload: () => void;
  onShare: () => void;
}) {
  const { colors } = useTheme();
  const icon = CATEGORY_ICONS[document.category] || 'document-outline';
  const color = CATEGORY_COLORS[document.category] || Colors.info;

  return (
    <TouchableOpacity 
      style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}
      onPress={onPress}
    >
      <View style={[styles.iconContainer, { backgroundColor: `${color}15` }]}>
        <Ionicons name={icon} size={28} color={color} />
      </View>

      <View style={styles.content}>
        <Text style={[styles.title, { color: colors.textPrimary }]} numberOfLines={1}>
          {document.title}
        </Text>
        <Text style={[styles.meta, { color: colors.textSecondary }}>
          {document.category} • {formatFileSize(document.file_size)}
        </Text>
        <Text style={[styles.date, { color: colors.textTertiary }}>
          Updated {new Date(document.updated_at).toLocaleDateString()}
        </Text>
      </View>

      <View style={styles.actions}>
        <TouchableOpacity style={styles.actionBtn} onPress={onDownload}>
          <Ionicons 
            name={isDownloaded ? "checkmark-circle" : "download-outline"} 
            size={22} 
            color={isDownloaded ? Colors.success : Colors.primary} 
          />
        </TouchableOpacity>
        <TouchableOpacity style={styles.actionBtn} onPress={onShare}>
          <Ionicons name="share-outline" size={22} color={colors.textSecondary} />
        </TouchableOpacity>
      </View>
    </TouchableOpacity>
  );
}

export default function DocumentsScreen() {
  const { colors, theme } = useTheme();
  const router = useRouter();
  const { showSuccess, showError } = useToast();
  const { membership } = useAuth();
  const [documents, setDocuments] = useState<Document[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  const [downloadedIds, setDownloadedIds] = useState<Set<string>>(new Set());

  const propertyId = membership?.properties?.[0]?.id;

  const fetchDocuments = useCallback(async () => {
    if (!propertyId) return;
    
    try {
      const { data, error } = await supabase
        .from('documents')
        .select('*')
        .eq('property_id', propertyId)
        .order('created_at', { ascending: false });

      if (error) throw error;
      setDocuments(data || []);

      // Check which documents are downloaded
      const downloaded = new Set<string>();
      for (const doc of data || []) {
        const localPath = `${FileSystem.documentDirectory}documents/${doc.id}_${doc.file_name}`;
        const fileInfo = await FileSystem.getInfoAsync(localPath);
        if (fileInfo.exists) {
          downloaded.add(doc.id);
        }
      }
      setDownloadedIds(downloaded);
    } catch (err) {
      console.error('Error fetching documents:', err);
      showError('Error', 'Failed to load documents');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [propertyId]);

  const handleDownload = async (document: Document) => {
    try {
      const localDir = `${FileSystem.documentDirectory}documents/`;
      await FileSystem.makeDirectoryAsync(localDir, { intermediates: true });
      
      const localPath = `${localDir}${document.id}_${document.file_name}`;
      
      // Download file
      const { uri } = await FileSystem.downloadAsync(document.file_url, localPath);
      
      setDownloadedIds(prev => new Set(prev).add(document.id));
      showSuccess('Downloaded', `${document.title} saved for offline`);
    } catch (err) {
      console.error('Error downloading document:', err);
      showError('Error', 'Failed to download document');
    }
  };

  const handleShare = async (document: Document) => {
    try {
      const localPath = `${FileSystem.documentDirectory}documents/${document.id}_${document.file_name}`;
      const fileInfo = await FileSystem.getInfoAsync(localPath);
      
      if (fileInfo.exists) {
        await Sharing.shareAsync(localPath);
      } else {
        // Download first then share
        await handleDownload(document);
        await Sharing.shareAsync(localPath);
      }
    } catch (err) {
      console.error('Error sharing document:', err);
      showError('Error', 'Failed to share document');
    }
  };

  const handleView = (document: Document) => {
    // Open in PDF viewer or browser
    router.push({
      pathname: '/document/[id]',
      params: { id: document.id, url: document.file_url, title: document.title },
    });
  };

  useEffect(() => {
    fetchDocuments();
  }, [fetchDocuments]);

  const categories = ['all', ...Array.from(new Set(documents.map(d => d.category)))];
  const filteredDocuments = selectedCategory && selectedCategory !== 'all'
    ? documents.filter(d => d.category === selectedCategory)
    : documents;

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
        <Text style={[styles.title, { color: colors.textPrimary }]}>Documents</Text>
      </View>

      {/* Category Filter */}
      <FlatList
        horizontal
        showsHorizontalScrollIndicator={false}
        data={categories}
        keyExtractor={(item) => item}
        contentContainerStyle={styles.filterList}
        renderItem={({ item }) => (
          <TouchableOpacity
            style={[
              styles.filterChip,
              {
                backgroundColor: (selectedCategory || 'all') === item 
                  ? Colors.primary 
                  : theme === 'dark' ? 'rgba(255,255,255,0.1)' : 'rgba(0,0,0,0.05)',
              },
            ]}
            onPress={() => setSelectedCategory(item === 'all' ? null : item)}
          >
            <Text style={[
              styles.filterText,
              { 
                color: (selectedCategory || 'all') === item 
                  ? '#FFF' 
                  : colors.textSecondary 
              }
            ]}>
              {item.charAt(0).toUpperCase() + item.slice(1)}
            </Text>
          </TouchableOpacity>
        )}
      />

      {/* Documents List */}
      <FlatList
        data={filteredDocuments}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => (
          <DocumentCard
            document={item}
            onPress={() => handleView(item)}
            isDownloaded={downloadedIds.has(item.id)}
            onDownload={() => handleDownload(item)}
            onShare={() => handleShare(item)}
          />
        )}
        contentContainerStyle={styles.list}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={fetchDocuments} tintColor={Colors.primary} />
        }
        ListEmptyComponent={
          <View style={styles.emptyState}>
            <Ionicons name="folder-open-outline" size={48} color={colors.textTertiary} />
            <Text style={[styles.emptyTitle, { color: colors.textPrimary }]}>No documents</Text>
            <Text style={[styles.emptySubtitle, { color: colors.textSecondary }]}>
              Documents shared by your property manager will appear here
            </Text>
          </View>
        }
      />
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
  filterList: { paddingHorizontal: Spacing.lg, paddingVertical: Spacing.sm, gap: Spacing.sm },
  filterChip: {
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    borderRadius: Radius.full,
  },
  filterText: { ...Typography.labelMedium },
  list: { padding: Spacing.lg },
  card: {
    flexDirection: 'row',
    padding: Spacing.md,
    borderRadius: Radius.lg,
    borderWidth: 1,
    marginBottom: Spacing.md,
  },
  iconContainer: {
    width: 56,
    height: 56,
    borderRadius: Radius.md,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: Spacing.md,
  },
  content: { flex: 1, justifyContent: 'center' },
  title: { ...Typography.bodyMedium, fontWeight: '600', marginBottom: 4 },
  meta: { ...Typography.bodySmall, marginBottom: 2 },
  date: { ...Typography.labelSmall },
  actions: { justifyContent: 'center', gap: Spacing.sm },
  actionBtn: { padding: Spacing.sm },
  emptyState: {
    alignItems: 'center',
    paddingTop: 80,
    paddingHorizontal: Spacing.xl,
  },
  emptyTitle: { ...Typography.headlineMedium, marginTop: Spacing.lg, marginBottom: Spacing.sm },
  emptySubtitle: { ...Typography.bodyMedium, textAlign: 'center' },
});
