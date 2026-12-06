import React from 'react';
import {
  Modal,
  View,
  Text,
  TouchableOpacity,
  ScrollView,
  StyleSheet,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';

interface SupabaseGuideModalProps {
  visible: boolean;
  onClose: () => void;
  isConfigured: boolean;
}

export const SupabaseGuideModal: React.FC<SupabaseGuideModalProps> = ({
  visible,
  onClose,
  isConfigured,
}) => {
  const sqlCode = `-- Supabase SQL Editor에서 실행할 테이블 생성 쿼리:
create table public.memos (
  id uuid default gen_random_uuid() primary key,
  title text not null,
  content text default '',
  created_at timestamp with time zone default timezone('utc'::text, now()) not null,
  updated_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- RLS 활성화 및 공용 접근 정책 허용
alter table public.memos enable row level security;

create policy "Allow all operations for everyone"
on public.memos for all
using (true)
with check (true);`;

  return (
    <Modal visible={visible} animationType="fade" transparent onRequestClose={onClose}>
      <View style={styles.overlay}>
        <View style={styles.modalBox}>
          <View style={styles.header}>
            <Text style={styles.title}>
              {isConfigured ? '🟢 Supabase 클라우드 연결됨' : '🟡 Supabase 백엔드 연동 가이드'}
            </Text>
            <TouchableOpacity onPress={onClose}>
              <Ionicons name="close" size={24} color="#64748B" />
            </TouchableOpacity>
          </View>

          <ScrollView style={styles.body} showsVerticalScrollIndicator={false}>
            <Text style={styles.description}>
              {isConfigured
                ? '현재 Supabase 클라우드 데이터베이스와 정상 연결되어 실시간 저장됩니다.'
                : '현재는 로컬 스토리지 모드로 동작 중입니다. 아래 3단계를 완료하면 Supabase 클라우드 DB에 메모가 자동 연동됩니다.'}
            </Text>

            <View style={styles.stepBox}>
              <Text style={styles.stepTitle}>1. Supabase 가입 및 무료 프로젝트 생성</Text>
              <Text style={styles.stepText}>
                https://supabase.com 에 접속하여 계정을 만들고 새 프로젝트(New Project)를 생성합니다.
              </Text>
            </View>

            <View style={styles.stepBox}>
              <Text style={styles.stepTitle}>2. SQL Editor에서 테이블 생성하기</Text>
              <Text style={styles.stepText}>
                좌측 [SQL Editor] 메뉴에서 [New query]를 누르고 아래 SQL을 붙여넣은 뒤 [Run]을 누르세요.
              </Text>
              <View style={styles.codeBlock}>
                <Text style={styles.codeText}>{sqlCode}</Text>
              </View>
            </View>

            <View style={styles.stepBox}>
              <Text style={styles.stepTitle}>3. URL & Anon Key (.env) 입력하기</Text>
              <Text style={styles.stepText}>
                Supabase 대시보드 [Project Settings] &gt; [API] 에서 Project URL과 Publishable key(anon key)를 복사한 뒤,
                {'\n'}
                <Text style={styles.bold}>.env.example</Text> 을 <Text style={styles.bold}>.env</Text> 로 복사해 값을 입력하면 끝납니다!
              </Text>
            </View>
          </ScrollView>

          <TouchableOpacity style={styles.closeBtn} onPress={onClose}>
            <Text style={styles.closeBtnText}>확인</Text>
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  modalBox: {
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    width: '100%',
    maxHeight: '80%',
    padding: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 12,
    elevation: 8,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 16,
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
  },
  title: {
    fontSize: 16,
    fontWeight: '700',
    color: '#0F172A',
  },
  body: {
    marginBottom: 16,
  },
  description: {
    fontSize: 14,
    color: '#475569',
    lineHeight: 22,
    marginBottom: 16,
  },
  stepBox: {
    marginBottom: 16,
    backgroundColor: '#F8FAFC',
    padding: 14,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  stepTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: '#1E293B',
    marginBottom: 6,
  },
  stepText: {
    fontSize: 13,
    color: '#475569',
    lineHeight: 20,
  },
  bold: {
    fontWeight: '700',
    color: '#2563EB',
  },
  codeBlock: {
    backgroundColor: '#0F172A',
    borderRadius: 8,
    padding: 12,
    marginTop: 8,
  },
  codeText: {
    fontFamily: 'monospace',
    fontSize: 11,
    color: '#38BDF8',
    lineHeight: 16,
  },
  closeBtn: {
    backgroundColor: '#2563EB',
    paddingVertical: 12,
    borderRadius: 10,
    alignItems: 'center',
  },
  closeBtnText: {
    color: '#FFFFFF',
    fontWeight: '600',
    fontSize: 15,
  },
});
