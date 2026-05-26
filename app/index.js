import React, { useState, useEffect, useCallback } from 'react';
import {
  StyleSheet,
  View,
  Text,
  FlatList,
  TouchableOpacity,
  Alert,
  RefreshControl,
  Platform,
  Modal,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect, useRouter } from 'expo-router';
import { useResponsive, CONTENT_MAX_WIDTH } from '../src/utils/responsive';
import { Plus, Trash2, FileText, Music, Clock, Settings, MoreVertical, Share2 } from 'lucide-react-native';
import { getTests, deleteTest } from '../src/utils/storage';
import { exportTestAsHtml } from '../src/utils/exportTest';
import { LinearGradient } from 'expo-linear-gradient';

export default function HomeScreen() {
  const router = useRouter();
  const { horizontalPadding, width, fabBottom, titleSize, isCompact } = useResponsive();
  const contentWidth = Math.min(width, CONTENT_MAX_WIDTH);
  const [tests, setTests] = useState([]);
  const [refreshing, setRefreshing] = useState(false);
  const [selectedTest, setSelectedTest] = useState(null);
  const [showMenu, setShowMenu] = useState(false);

  const loadTests = async () => {
    const data = await getTests();
    setTests(data);
  };

  useEffect(() => {
    loadTests();
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadTests();
    }, [])
  );

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await loadTests();
    setRefreshing(false);
  }, []);

  const handleExport = async (test) => {
    if (!test) return;
    await exportTestAsHtml(test);
  };

  const handleDelete = (id) => {
    Alert.alert(
      'Delete',
      'Are you sure you want to delete this test?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            await deleteTest(id);
            loadTests();
          },
        },
      ]
    );
  };

  const showAppInfo = () => {
    Alert.alert(
      'ListenCraft',
      'Create listening tests, attach audio, add questions, and export as a standalone interactive HTML test.'
    );
  };

  const renderItem = ({ item }) => (
    <TouchableOpacity
      activeOpacity={0.7}
      style={[styles.card, { maxWidth: contentWidth, alignSelf: 'center', width: '100%' }]}
      onPress={() => router.push({
        pathname: '/builder/[id]',
        params: { id: item.id }
      })}
    >
      <View style={styles.cardHeader}>
        <View style={styles.cardTitleContainer}>
          <Text style={styles.cardTitle} numberOfLines={2}>
            {item.title || 'Untitled Test'}
          </Text>
          <Text style={styles.dateText}>
            {new Date(item.id).toLocaleDateString()}
          </Text>
        </View>
        <TouchableOpacity
          style={styles.moreBtn} 
          onPress={(event) => {
            event.stopPropagation();
            setSelectedTest(item);
            setShowMenu(true);
          }}
        >
          <MoreVertical size={20} color="#7a9cc8" />
        </TouchableOpacity>
      </View>

      <View style={styles.cardFooter}>
        <View style={styles.badge}>
          <FileText size={14} color="#3d7fff" style={styles.badgeIcon} />
          <Text style={styles.badgeText}>{item.questions?.length || 0} questions</Text>
        </View>
        <View style={[styles.badge, { backgroundColor: 'rgba(0,214,143,0.1)' }]}>
          <Text style={[styles.badgeText, { color: '#00d68f' }]}>
            {item.questions?.reduce((a, b) => a + (parseInt(b.points) || 0), 0)} points
          </Text>
        </View>
        {item.audioName && (
          <View style={[styles.badge, { backgroundColor: 'rgba(255,170,0,0.1)' }]}>
            <Music size={14} color="#ffaa00" style={styles.badgeIcon} />
            <Text style={[styles.badgeText, { color: '#ffaa00' }]} numberOfLines={1}>
              Audio
            </Text>
          </View>
        )}
      </View>
    </TouchableOpacity>
  );

  return (
    <View style={styles.container}>
      <SafeAreaView style={{ flex: 1 }} edges={['top', 'left', 'right']}>
        <FlatList
          data={tests}
          renderItem={renderItem}
          keyExtractor={(item) => item.id.toString()}
          contentContainerStyle={[
            styles.list,
            {
              paddingHorizontal: horizontalPadding,
              paddingBottom: 160 + fabBottom,
              maxWidth: contentWidth,
              alignSelf: 'center',
              width: '100%',
            },
          ]}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={onRefresh}
              tintColor="#3d7fff"
            />
          }
          ListHeaderComponent={
            <View style={[styles.header, { paddingHorizontal: 0, paddingTop: isCompact ? 16 : 24, paddingBottom: isCompact ? 20 : 32 }]}>
              <View style={{ flex: 1, marginRight: 12 }}>
                <Text style={[styles.welcomeText, { fontSize: titleSize }]}>ListenCraft</Text>
                <Text style={styles.subtitle}>Manage your listening tests</Text>
              </View>
              <TouchableOpacity style={styles.headerIcon} onPress={showAppInfo}>
                <Settings color="#7a9cc8" size={24} />
              </TouchableOpacity>
            </View>
          }
          ListEmptyComponent={
            <View style={styles.emptyState}>
              <View style={styles.emptyIconContainer}>
                <Clock size={48} color="rgba(61, 127, 255, 0.3)" />
              </View>
              <Text style={styles.emptyText}>No tests yet</Text>
              <Text style={styles.emptySubtext}>
                Click the button below to create your first listening test.
              </Text>
            </View>
          }
        />

        <TouchableOpacity
          activeOpacity={0.9}
          style={[
            styles.fabContainer,
            {
              left: horizontalPadding,
              right: horizontalPadding,
              bottom: fabBottom,
              maxWidth: Math.min(400, contentWidth),
              alignSelf: 'center',
            },
          ]}
          onPress={() => router.push({
            pathname: '/builder/[id]',
            params: { id: 'new' }
          })}
        >
          <LinearGradient
            colors={['#3d7fff', '#1e3260']}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.fab}
          >
            <Plus size={28} color="white" />
            <Text style={styles.fabText}>NEW TEST</Text>
          </LinearGradient>
        </TouchableOpacity>

        {/* Action Menu Modal */}
        <Modal
          visible={showMenu}
          transparent
          animationType="fade"
          onRequestClose={() => setShowMenu(false)}
        >
          <TouchableOpacity 
            style={styles.modalOverlay} 
            activeOpacity={1} 
            onPress={() => setShowMenu(false)}
          >
            <View style={styles.menuContent}>
              <Text style={styles.menuTitle} numberOfLines={1}>
                {selectedTest?.title || 'Test Actions'}
              </Text>

              <TouchableOpacity 
                style={styles.menuItem} 
                onPress={() => {
                  setShowMenu(false);
                  handleExport(selectedTest);
                }}
              >
                <Share2 size={20} color="#3d7fff" />
                <Text style={styles.menuItemText}>Export (HTML)</Text>
              </TouchableOpacity>

              <TouchableOpacity 
                style={styles.menuItem} 
                onPress={() => {
                  setShowMenu(false);
                  router.push({
                    pathname: '/builder/[id]',
                    params: { id: selectedTest?.id }
                  });
                }}
              >
                <FileText size={20} color="#e2ecff" />
                <Text style={styles.menuItemText}>Edit Test</Text>
              </TouchableOpacity>

              <TouchableOpacity 
                style={[styles.menuItem, { borderBottomWidth: 0 }]} 
                onPress={() => {
                  setShowMenu(false);
                  handleDelete(selectedTest?.id);
                }}
              >
                <Trash2 size={20} color="#ff4757" />
                <Text style={[styles.menuItemText, { color: '#ff4757' }]}>Delete</Text>
              </TouchableOpacity>
            </View>
          </TouchableOpacity>
        </Modal>
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#070c1a',
  },
  header: {
    paddingTop: 24,
    paddingBottom: 32,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  welcomeText: {
    fontSize: 28,
    fontWeight: '900',
    color: '#ffffff',
    letterSpacing: -0.5,
  },
  subtitle: {
    fontSize: 16,
    color: '#7a9cc8',
    marginTop: 4,
  },
  headerIcon: {
    width: 48,
    height: 48,
    borderRadius: 14,
    backgroundColor: 'rgba(30, 50, 96, 0.3)',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: 'rgba(61, 127, 255, 0.1)',
  },
  list: {
    paddingBottom: 160,
  },
  card: {
    backgroundColor: '#142040',
    borderRadius: 24,
    padding: 20,
    marginBottom: 16,
    borderWidth: 1.5,
    borderColor: 'rgba(61, 127, 255, 0.15)',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.3,
    shadowRadius: 12,
    elevation: 8,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 20,
  },
  cardTitleContainer: {
    flex: 1,
    marginRight: 16,
  },
  cardTitle: {
    fontSize: 20,
    fontWeight: '800',
    color: '#ffffff',
    lineHeight: 28,
  },
  dateText: {
    fontSize: 12,
    color: '#7a9cc8',
    marginTop: 6,
    fontWeight: '600',
    textTransform: 'uppercase',
  },
  moreBtn: {
    padding: 10,
    backgroundColor: 'rgba(30, 50, 96, 0.4)',
    borderRadius: 14,
  },
  cardFooter: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  badge: {
    backgroundColor: 'rgba(61, 127, 255, 0.12)',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 12,
    flexDirection: 'row',
    alignItems: 'center',
  },
  badgeIcon: {
    marginRight: 6,
  },
  badgeText: {
    color: '#3d7fff',
    fontSize: 13,
    fontWeight: '700',
  },
  emptyState: {
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 100,
    paddingHorizontal: 48,
  },
  emptyIconContainer: {
    width: 96,
    height: 96,
    borderRadius: 48,
    backgroundColor: 'rgba(30, 50, 96, 0.2)',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 24,
    borderWidth: 1,
    borderColor: 'rgba(61, 127, 255, 0.1)',
  },
  emptyText: {
    color: '#ffffff',
    fontSize: 22,
    fontWeight: '800',
    textAlign: 'center',
  },
  emptySubtext: {
    color: '#7a9cc8',
    fontSize: 15,
    textAlign: 'center',
    marginTop: 12,
    lineHeight: 22,
  },
  fabContainer: {
    position: 'absolute',
    bottom: 32,
    left: 24,
    right: 24,
    borderRadius: 20,
    overflow: 'hidden',
    elevation: 12,
    shadowColor: '#3d7fff',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.5,
    shadowRadius: 15,
  },
  fab: {
    height: 68,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
  },
  fabText: {
    color: 'white',
    fontSize: 18,
    fontWeight: '900',
    letterSpacing: 1.5,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.6)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  menuContent: {
    backgroundColor: '#142040',
    borderRadius: 24,
    width: '100%',
    maxWidth: 340,
    padding: 8,
    borderWidth: 1,
    borderColor: 'rgba(61, 127, 255, 0.2)',
  },
  menuTitle: {
    color: '#7a9cc8',
    fontSize: 14,
    fontWeight: '800',
    padding: 16,
    textTransform: 'uppercase',
    letterSpacing: 1,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(61, 127, 255, 0.1)',
  },
  menuItem: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    gap: 14,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(61, 127, 255, 0.05)',
  },
  menuItemText: {
    color: '#e2ecff',
    fontSize: 16,
    fontWeight: '700',
  },
});
