import "react-native-url-polyfill/auto";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { createClient } from "@supabase/supabase-js";
import { Memo } from "../types/memo";
import { normalizeCategory } from "../constants/categories";

// -------------------------------------------------------------
// [Supabase 환경변수 설정]
// 루트 폴더의 .env 파일에 EXPO_PUBLIC_SUPABASE_URL 과
// EXPO_PUBLIC_SUPABASE_ANON_KEY 를 설정하면 자동으로 로드됩니다.
// -------------------------------------------------------------
export const SUPABASE_URL = (process.env.EXPO_PUBLIC_SUPABASE_URL ?? "").trim();
export const SUPABASE_ANON_KEY = (
  process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY ?? ""
).trim();

export const isSupabaseConfigured =
  Boolean(SUPABASE_URL) &&
  Boolean(SUPABASE_ANON_KEY) &&
  !SUPABASE_URL.includes("your-project");

export const supabase = isSupabaseConfigured
  ? createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
      auth: {
        storage: AsyncStorage,
        autoRefreshToken: true,
        persistSession: true,
        detectSessionInUrl: false,
      },
    })
  : null;

const LOCAL_STORAGE_KEY = "@local_memos";

const SAMPLE_MEMOS: Memo[] = [
  {
    id: "sample-1",
    title: "🎉 리액트 네이티브 메모 앱에 오신 것을 환영합니다!",
    content:
      "이 앱은 React Native(Expo) + Supabase 백엔드로 구성된 풀스택 메모 앱입니다.\n\nSupabase 설정을 완료하면 클라우드 DB에 실시간 저장되며, 현재는 로컬 스토리지에 안전하게 보관됩니다.",
    category: "일상",
    created_at: new Date(Date.now() - 3600000 * 2).toISOString(),
  },
  {
    id: "sample-2",
    title: "📝 오늘 할 일",
    content:
      "1. Expo Go 앱으로 내 폰에서 실행해보기\n2. Supabase 프로젝트 만들고 URL/KEY 연결하기\n3. 클라우드에 메모 저장되는 것 확인하기",
    category: "할일",
    created_at: new Date(Date.now() - 3600000 * 1).toISOString(),
  },
];

function wrapCategoryColumnError(error: any): Error {
  const message = String(error?.message || "");
  if (
    (error?.code === "PGRST204" || error?.code === "42703") &&
    message.includes("category")
  ) {
    return new Error(
      "Supabase memos 테이블에 category 컬럼이 없습니다. SQL Editor에서 category 컬럼 추가 SQL을 실행해 주세요."
    );
  }
  return error;
}

// 메모 CRUD 통합 서비스 (Supabase가 설정되어 있으면 클라우드, 아니면 로컬 스토리지)
export const memoService = {
  async getMemos(): Promise<Memo[]> {
    if (isSupabaseConfigured && supabase) {
      const { data, error } = await supabase
        .from("memos")
        .select("*")
        .order("created_at", { ascending: false });

      if (error) {
        console.error("Supabase fetch error:", error);
        throw error;
      }
      return data || [];
    } else {
      const json = await AsyncStorage.getItem(LOCAL_STORAGE_KEY);
      if (!json) {
        await AsyncStorage.setItem(
          LOCAL_STORAGE_KEY,
          JSON.stringify(SAMPLE_MEMOS),
        );
        return SAMPLE_MEMOS;
      }
      return JSON.parse(json);
    }
  },

  async addMemo(title: string, content: string, category?: string): Promise<Memo> {
    const normalizedCategory = normalizeCategory(category);

    if (isSupabaseConfigured && supabase) {
      const {
        data: { user },
      } = await supabase.auth.getUser();

      const payload: Record<string, any> = {
        title,
        content,
        category: normalizedCategory,
      };
      if (user?.id) {
        payload.user_id = user.id;
      }

      const { data, error } = await supabase
        .from("memos")
        .insert([payload])
        .select()
        .single();

      if (error) {
        console.error("Supabase insert error:", error);
        throw wrapCategoryColumnError(error);
      }
      return data;
    } else {
      const newMemo: Memo = {
        id: Date.now().toString(),
        title,
        content,
        category: normalizedCategory,
        created_at: new Date().toISOString(),
      };
      const current = await this.getMemos();
      const updated = [newMemo, ...current];
      await AsyncStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(updated));
      return newMemo;
    }
  },

  async updateMemo(
    id: string,
    title: string,
    content: string,
    category?: string
  ): Promise<void> {
    const normalizedCategory = normalizeCategory(category);

    if (isSupabaseConfigured && supabase) {
      const { error } = await supabase
        .from("memos")
        .update({
          title,
          content,
          category: normalizedCategory,
          updated_at: new Date().toISOString(),
        })
        .eq("id", id);

      if (error) {
        console.error("Supabase update error:", error);
        throw wrapCategoryColumnError(error);
      }
    } else {
      const current = await this.getMemos();
      const updated = current.map((m) =>
        m.id === id
          ? {
              ...m,
              title,
              content,
              category: normalizedCategory,
              updated_at: new Date().toISOString(),
            }
          : m
      );
      await AsyncStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(updated));
    }
  },

  async deleteMemo(id: string): Promise<void> {
    if (isSupabaseConfigured && supabase) {
      const { error } = await supabase.from("memos").delete().eq("id", id);
      if (error) {
        console.error("Supabase delete error:", error);
        throw error;
      }
    } else {
      const current = await this.getMemos();
      const updated = current.filter((m) => m.id !== id);
      await AsyncStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(updated));
    }
  },
};
