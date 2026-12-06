import React, { useState, useEffect, useMemo } from 'react';
import {
  Modal,
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ScrollView,
  StyleSheet,
  KeyboardAvoidingView,
  Platform,
  Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Memo } from '../types/memo';
import {
  DEFAULT_CATEGORY,
  getCategoryStyle,
  normalizeCategory,
} from '../constants/categories';

interface MemoModalProps {
  visible: boolean;
  memo: Memo | null;
  categories: string[];
  defaultCategory?: string;
  onClose: () => void;
  onSave: (title: string, content: string, category: string) => Promise<void>;
  onDelete?: (id: string) => Promise<void>;
}

export const MemoModal: React.FC<MemoModalProps> = ({
  visible,
  memo,
  categories,
  defaultCategory,
  onClose,
  onSave,
  onDelete,
}) => {
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [category, setCategory] = useState<string>(DEFAULT_CATEGORY);
  const [isAddingCustom, setIsAddingCustom] = useState(false);
  const [customCategoryInput, setCustomCategoryInput] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (memo) {
      setTitle(memo.title);
      setContent(memo.content);
      setCategory(normalizeCategory(memo.category));
    } else {
      setTitle('');
      setContent('');
      setCategory(defaultCategory ? normalizeCategory(defaultCategory) : DEFAULT_CATEGORY);
    }
    setIsAddingCustom(false);
    setCustomCategoryInput('');
  }, [memo, visible, defaultCategory]);

  const selectableCategories = useMemo(() => {
    if (categories.includes(category)) return categories;
    return [...categories, category];
  }, [categories, category]);

  const handleAddCustomCategory = () => {
    const trimmed = customCategoryInput.trim();
    if (!trimmed) {
      Alert.alert('알림', '새 카테고리 이름을 입력해주세요.');
      return;
    }
    setCategory(trimmed);
    setCustomCategoryInput('');
    setIsAddingCustom(false);
  };

  const handleSave = async () => {
    if (!title.trim()) {
      Alert.alert('알림', '제목을 입력해주세요.');
      return;
    }

    try {
      setIsSubmitting(true);
      await onSave(title.trim(), content.trim(), normalizeCategory(category));
      onClose();
    } catch (err: any) {
      Alert.alert('오류', err.message || '저장 중 오류가 발생했습니다.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDelete = () => {
    if (!memo || !onDelete) return;

    Alert.alert('메모 삭제', '정말 이 메모를 삭제하시겠습니까?', [
      { text: '취소', style: 'cancel' },
      {
        text: '삭제',
        style: 'destructive',
        onPress: async () => {
          try {
            setIsSubmitting(true);
            await onDelete(memo.id);
            onClose();
          } catch (err: any) {
            Alert.alert('오류', '삭제 중 오류가 발생했습니다.');
          } finally {
            setIsSubmitting(false);
          }
        },
      },
    ]);
  };

  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={onClose}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={styles.overlay}
      >
        <View style={styles.modalContent}>
          {/* Header */}
          <View style={styles.header}>
            <TouchableOpacity onPress={onClose} hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}>
              <Ionicons name="close" size={26} color="#64748B" />
            </TouchableOpacity>
            <Text style={styles.headerTitle}>{memo ? '메모 수정' : '새 메모 작성'}</Text>
            <View style={styles.headerActions}>
              {memo && onDelete && (
                <TouchableOpacity
                  onPress={handleDelete}
                  style={styles.iconButton}
                  disabled={isSubmitting}
                >
                  <Ionicons name="trash-outline" size={22} color="#EF4444" />
                </TouchableOpacity>
              )}
              <TouchableOpacity
                onPress={handleSave}
                style={[styles.saveButton, isSubmitting && styles.saveButtonDisabled]}
                disabled={isSubmitting}
              >
                <Text style={styles.saveButtonText}>{isSubmitting ? '저장중' : '저장'}</Text>
              </TouchableOpacity>
            </View>
          </View>

          {/* Category Selector */}
          <View style={styles.categorySection}>
            <Text style={styles.categoryLabel}>카테고리</Text>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.categoryChipList}
            >
              {selectableCategories.map((item) => {
                const isSelected = category === item;
                const itemStyle = getCategoryStyle(item);
                return (
                  <TouchableOpacity
                    key={item}
                    style={[
                      styles.categoryChip,
                      isSelected && {
                        backgroundColor: itemStyle.bg,
                        borderColor: itemStyle.text,
                      },
                    ]}
                    onPress={() => setCategory(item)}
                  >
                    <Text
                      style={[
                        styles.categoryChipText,
                        isSelected && { color: itemStyle.text, fontWeight: '700' },
                      ]}
                    >
                      {item}
                    </Text>
                  </TouchableOpacity>
                );
              })}

              <TouchableOpacity
                style={styles.addCategoryChip}
                onPress={() => setIsAddingCustom((prev) => !prev)}
              >
                <Ionicons name={isAddingCustom ? 'close' : 'add'} size={14} color="#2563EB" />
                <Text style={styles.addCategoryChipText}>
                  {isAddingCustom ? '취소' : '직접 입력'}
                </Text>
              </TouchableOpacity>
            </ScrollView>

            {isAddingCustom && (
              <View style={styles.customInputRow}>
                <TextInput
                  style={styles.customInput}
                  placeholder="새 카테고리 (예: 여행, 가계부)"
                  placeholderTextColor="#94A3B8"
                  value={customCategoryInput}
                  onChangeText={setCustomCategoryInput}
                  maxLength={20}
                  onSubmitEditing={handleAddCustomCategory}
                />
                <TouchableOpacity style={styles.customAddBtn} onPress={handleAddCustomCategory}>
                  <Text style={styles.customAddBtnText}>적용</Text>
                </TouchableOpacity>
              </View>
            )}
          </View>

          {/* Form Fields */}
          <TextInput
            style={styles.titleInput}
            placeholder="제목을 입력하세요"
            placeholderTextColor="#94A3B8"
            value={title}
            onChangeText={setTitle}
            maxLength={100}
          />

          <TextInput
            style={styles.contentInput}
            placeholder="메모 내용을 입력하세요..."
            placeholderTextColor="#94A3B8"
            value={content}
            onChangeText={setContent}
            multiline
            textAlignVertical="top"
          />
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.45)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    height: '85%',
    padding: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -3 },
    shadowOpacity: 0.1,
    shadowRadius: 10,
    elevation: 8,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingBottom: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#0F172A',
  },
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  iconButton: {
    padding: 6,
  },
  saveButton: {
    backgroundColor: '#2563EB',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 8,
  },
  saveButtonDisabled: {
    backgroundColor: '#93C5FD',
  },
  saveButtonText: {
    color: '#FFFFFF',
    fontWeight: '600',
    fontSize: 14,
  },
  categorySection: {
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
  },
  categoryLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: '#64748B',
    marginBottom: 8,
  },
  categoryChipList: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  categoryChip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  categoryChipText: {
    fontSize: 13,
    color: '#475569',
    fontWeight: '500',
  },
  addCategoryChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
    backgroundColor: '#EFF6FF',
    borderWidth: 1,
    borderColor: '#BFDBFE',
  },
  addCategoryChipText: {
    fontSize: 13,
    color: '#2563EB',
    fontWeight: '600',
  },
  customInputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 10,
  },
  customInput: {
    flex: 1,
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 8,
    fontSize: 14,
    color: '#0F172A',
  },
  customAddBtn: {
    backgroundColor: '#2563EB',
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: 10,
  },
  customAddBtnText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '600',
  },
  titleInput: {
    fontSize: 20,
    fontWeight: '600',
    color: '#0F172A',
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
  },
  contentInput: {
    flex: 1,
    fontSize: 16,
    color: '#334155',
    lineHeight: 24,
    paddingTop: 16,
  },
});
