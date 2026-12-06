import React, { useState, useEffect, useCallback, useMemo } from 'react';
import {
  StyleSheet,
  Text,
  View,
  FlatList,
  ScrollView,
  TextInput,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
  RefreshControl,
} from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { Session } from '@supabase/supabase-js';
import { Memo } from './src/types/memo';
import {
  ALL_CATEGORY,
  buildCategoryList,
  normalizeCategory,
} from './src/constants/categories';
import { memoService, isSupabaseConfigured, supabase } from './src/lib/supabase';
import { MemoCard } from './src/components/MemoCard';
import { MemoModal } from './src/components/MemoModal';
import { SupabaseGuideModal } from './src/components/SupabaseGuideModal';
import { AuthScreen } from './src/components/AuthScreen';

export default function App() {
  const [session, setSession] = useState<Session | null>(null);
  const [authChecking, setAuthChecking] = useState(true);
  const [memos, setMemos] = useState<Memo[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>(ALL_CATEGORY);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  // Modals state
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedMemo, setSelectedMemo] = useState<Memo | null>(null);
  const [isGuideOpen, setIsGuideOpen] = useState(false);

  // Check auth session
  useEffect(() => {
    if (!supabase || !isSupabaseConfigured) {
      setAuthChecking(false);
      return;
    }

    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session);
      setAuthChecking(false);
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, newSession) => {
      setSession(newSession);
      if (newSession) {
        loadMemos();
      } else {
        setMemos([]);
      }
    });

    return () => subscription.unsubscribe();
  }, []);

  // Fetch memos
  const loadMemos = useCallback(async () => {
    try {
      const data = await memoService.getMemos();
      setMemos(data);
    } catch (err: any) {
      Alert.alert('데이터 로드 실패', err.message || '메모를 불러오지 못했습니다.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    if (!authChecking) {
      loadMemos();
    }
  }, [authChecking, loadMemos]);

  const onRefresh = () => {
    setRefreshing(true);
    loadMemos();
  };

  // Category list & counts
  const categories = useMemo(() => buildCategoryList(memos), [memos]);

  const categoryCounts = useMemo(() => {
    const counts: Record<string, number> = { [ALL_CATEGORY]: memos.length };
    for (const memo of memos) {
      const cat = normalizeCategory(memo.category);
      counts[cat] = (counts[cat] || 0) + 1;
    }
    return counts;
  }, [memos]);

  useEffect(() => {
    if (selectedCategory !== ALL_CATEGORY && !categories.includes(selectedCategory)) {
      setSelectedCategory(ALL_CATEGORY);
    }
  }, [categories, selectedCategory]);

  // Filtered memos
  const filteredMemos = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    return memos.filter((m) => {
      const matchesCategory =
        selectedCategory === ALL_CATEGORY ||
        normalizeCategory(m.category) === selectedCategory;
      if (!matchesCategory) return false;

      if (!query) return true;
      return (
        m.title.toLowerCase().includes(query) ||
        m.content.toLowerCase().includes(query)
      );
    });
  }, [memos, searchQuery, selectedCategory]);

  // Handle Save
  const handleSaveMemo = async (title: string, content: string, category: string) => {
    if (selectedMemo) {
      await memoService.updateMemo(selectedMemo.id, title, content, category);
    } else {
      await memoService.addMemo(title, content, category);
    }
    await loadMemos();
  };

  // Handle Delete
  const handleDeleteMemo = async (id: string) => {
    await memoService.deleteMemo(id);
    await loadMemos();
  };

  // Handle Sign Out
  const handleSignOut = () => {
    Alert.alert('로그아웃', '정말 로그아웃 하시겠습니까?', [
      { text: '취소', style: 'cancel' },
      {
        text: '로그아웃',
        style: 'destructive',
        onPress: async () => {
          if (supabase) {
            await supabase.auth.signOut();
          }
        },
      },
    ]);
  };

  const openCreateModal = () => {
    setSelectedMemo(null);
    setIsModalOpen(true);
  };

  const openEditModal = (memo: Memo) => {
    setSelectedMemo(memo);
    setIsModalOpen(true);
  };

  // Loading initial auth
  if (authChecking) {
    return (
      <View style={styles.centered}>
        <ActivityIndicator size="large" color="#2563EB" />
        <Text style={styles.loadingText}>보안 세션 확인 중...</Text>
      </View>
    );
  }

  // If Supabase is configured and not logged in, show Auth Screen
  if (isSupabaseConfigured && !session) {
    return (
      <SafeAreaProvider>
        <SafeAreaView style={styles.container} edges={['top', 'left', 'right']}>
          <StatusBar style="dark" />
          <AuthScreen />
        </SafeAreaView>
      </SafeAreaProvider>
    );
  }

  return (
    <SafeAreaProvider>
      <SafeAreaView style={styles.container} edges={['top', 'left', 'right']}>
        <StatusBar style="dark" />

        {/* Top Header */}
        <View style={styles.header}>
          <View>
            <Text style={styles.appTitle}>내 비밀 메모장</Text>
            <Text style={styles.subTitle}>
              {session?.user?.email
                ? `${session.user.email} (총 ${memos.length}개)`
                : `총 ${memos.length}개의 메모`}
            </Text>
          </View>

          <View style={styles.headerRightActions}>
            <TouchableOpacity
              style={[
                styles.statusBadge,
                isSupabaseConfigured ? styles.statusBadgeConnected : styles.statusBadgeLocal,
              ]}
              onPress={() => setIsGuideOpen(true)}
            >
              <Ionicons
                name={isSupabaseConfigured ? 'lock-closed' : 'cloud-offline'}
                size={13}
                color={isSupabaseConfigured ? '#16A34A' : '#D97706'}
              />
              <Text
                style={[
                  styles.statusText,
                  isSupabaseConfigured ? styles.statusTextConnected : styles.statusTextLocal,
                ]}
              >
                {isSupabaseConfigured ? '개인 보안 모드' : '로컬 모드'}
              </Text>
            </TouchableOpacity>

            {session && (
              <TouchableOpacity
                style={styles.logoutButton}
                onPress={handleSignOut}
                hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
              >
                <Ionicons name="log-out-outline" size={22} color="#64748B" />
              </TouchableOpacity>
            )}
          </View>
        </View>

        {/* Search Bar */}
        <View style={styles.searchContainer}>
          <Ionicons name="search" size={18} color="#94A3B8" style={styles.searchIcon} />
          <TextInput
            style={styles.searchInput}
            placeholder="메모 제목 또는 내용 검색..."
            placeholderTextColor="#94A3B8"
            value={searchQuery}
            onChangeText={setSearchQuery}
          />
          {searchQuery.length > 0 && (
            <TouchableOpacity onPress={() => setSearchQuery('')}>
              <Ionicons name="close-circle" size={18} color="#94A3B8" />
            </TouchableOpacity>
          )}
        </View>

        {/* Category Filter Tabs */}
        <View style={styles.filterBarWrapper}>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.filterBarContent}
          >
            {[ALL_CATEGORY, ...categories].map((cat) => {
              const isActive = selectedCategory === cat;
              const count = categoryCounts[cat] || 0;
              return (
                <TouchableOpacity
                  key={cat}
                  style={[styles.filterChip, isActive && styles.filterChipActive]}
                  onPress={() => setSelectedCategory(cat)}
                >
                  <Text
                    style={[
                      styles.filterChipText,
                      isActive && styles.filterChipTextActive,
                    ]}
                  >
                    {cat} ({count})
                  </Text>
                </TouchableOpacity>
              );
            })}
          </ScrollView>
        </View>

        {/* Memo List */}
        {loading ? (
          <View style={styles.centered}>
            <ActivityIndicator size="large" color="#2563EB" />
            <Text style={styles.loadingText}>안전하게 메모 불러오는 중...</Text>
          </View>
        ) : (
          <FlatList
            data={filteredMemos}
            keyExtractor={(item) => item.id}
            renderItem={({ item }) => (
              <MemoCard
                memo={item}
                onPress={() => openEditModal(item)}
                onDelete={() => {
                  Alert.alert('삭제 확인', '정말 이 메모를 삭제하시겠습니까?', [
                    { text: '취소', style: 'cancel' },
                    {
                      text: '삭제',
                      style: 'destructive',
                      onPress: () => handleDeleteMemo(item.id),
                    },
                  ]);
                }}
              />
            )}
            contentContainerStyle={styles.listContainer}
            refreshControl={
              <RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={['#2563EB']} />
            }
            ListEmptyComponent={
              <View style={styles.emptyContainer}>
                <Ionicons name="shield-checkmark-outline" size={56} color="#CBD5E1" />
                <Text style={styles.emptyTitle}>
                  {searchQuery || selectedCategory !== ALL_CATEGORY
                    ? '조건에 맞는 메모가 없습니다'
                    : '작성된 비밀 메모가 없습니다'}
                </Text>
                <Text style={styles.emptySub}>
                  {searchQuery || selectedCategory !== ALL_CATEGORY
                    ? '검색어나 카테고리를 변경해보세요.'
                    : '우측 하단의 [+] 버튼을 눌러 나만의 첫 비밀 메모를 작성해보세요.\n본인 계정 외에는 절대 열람할 수 없습니다.'}
                </Text>
              </View>
            }
          />
        )}

        {/* Floating Action Button (FAB) */}
        <TouchableOpacity
          style={styles.fab}
          onPress={openCreateModal}
          activeOpacity={0.8}
        >
          <Ionicons name="add" size={30} color="#FFFFFF" />
        </TouchableOpacity>

        {/* Modals */}
        <MemoModal
          visible={isModalOpen}
          memo={selectedMemo}
          categories={categories}
          defaultCategory={
            selectedCategory !== ALL_CATEGORY ? selectedCategory : undefined
          }
          onClose={() => setIsModalOpen(false)}
          onSave={handleSaveMemo}
          onDelete={handleDeleteMemo}
        />

        <SupabaseGuideModal
          visible={isGuideOpen}
          onClose={() => setIsGuideOpen(false)}
          isConfigured={isSupabaseConfigured}
        />
      </SafeAreaView>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F8FAFC',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingTop: 12,
    paddingBottom: 16,
  },
  headerRightActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  appTitle: {
    fontSize: 24,
    fontWeight: '800',
    color: '#0F172A',
    letterSpacing: -0.5,
  },
  subTitle: {
    fontSize: 12,
    color: '#64748B',
    marginTop: 2,
  },
  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 20,
    gap: 4,
  },
  statusBadgeConnected: {
    backgroundColor: '#DCFCE7',
  },
  statusBadgeLocal: {
    backgroundColor: '#FEF3C7',
  },
  statusText: {
    fontSize: 11,
    fontWeight: '600',
  },
  statusTextConnected: {
    color: '#15803D',
  },
  statusTextLocal: {
    color: '#B45309',
  },
  logoutButton: {
    padding: 6,
    backgroundColor: '#F1F5F9',
    borderRadius: 8,
  },
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    marginHorizontal: 20,
    marginBottom: 12,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  filterBarWrapper: {
    marginBottom: 14,
  },
  filterBarContent: {
    paddingHorizontal: 20,
    gap: 8,
  },
  filterChip: {
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 20,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  filterChipActive: {
    backgroundColor: '#2563EB',
    borderColor: '#2563EB',
  },
  filterChipText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#64748B',
  },
  filterChipTextActive: {
    color: '#FFFFFF',
  },
  searchIcon: {
    marginRight: 8,
  },
  searchInput: {
    flex: 1,
    fontSize: 15,
    color: '#0F172A',
  },
  listContainer: {
    paddingHorizontal: 20,
    paddingBottom: 90,
  },
  centered: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    marginTop: 12,
    color: '#64748B',
    fontSize: 14,
  },
  emptyContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 60,
    paddingHorizontal: 20,
  },
  emptyTitle: {
    fontSize: 17,
    fontWeight: '700',
    color: '#475569',
    marginTop: 16,
  },
  emptySub: {
    fontSize: 13,
    color: '#94A3B8',
    marginTop: 6,
    textAlign: 'center',
    lineHeight: 18,
  },
  fab: {
    position: 'absolute',
    right: 20,
    bottom: 28,
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: '#2563EB',
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#2563EB',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.35,
    shadowRadius: 10,
    elevation: 6,
  },
});
