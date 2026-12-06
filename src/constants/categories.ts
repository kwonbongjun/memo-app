export const ALL_CATEGORY = '전체';
export const DEFAULT_CATEGORY = '기타';

export const PRESET_CATEGORIES = ['일상', '업무', '아이디어', '할일', '기타'] as const;

export interface CategoryStyle {
  bg: string;
  text: string;
  border: string;
}

const CATEGORY_STYLE_MAP: Record<string, CategoryStyle> = {
  일상: { bg: '#ECFDF5', text: '#047857', border: '#A7F3D0' },
  업무: { bg: '#EFF6FF', text: '#1D4ED8', border: '#BFDBFE' },
  아이디어: { bg: '#FEF3C7', text: '#B45309', border: '#FDE68A' },
  할일: { bg: '#FDF2F8', text: '#BE185D', border: '#FBCFE8' },
  기타: { bg: '#F1F5F9', text: '#475569', border: '#E2E8F0' },
};

const CUSTOM_CATEGORY_STYLE: CategoryStyle = {
  bg: '#F3E8FF',
  text: '#7E22CE',
  border: '#E9D5FF',
};

/** 기존 메모 등 category 값이 비어 있는 경우 기본 카테고리('기타')로 정규화 */
export function normalizeCategory(category?: string | null): string {
  const trimmed = category?.trim();
  return trimmed ? trimmed : DEFAULT_CATEGORY;
}

/** 카테고리 이름에 맞는 배지 색상 반환 */
export function getCategoryStyle(category?: string | null): CategoryStyle {
  const normalized = normalizeCategory(category);
  return CATEGORY_STYLE_MAP[normalized] ?? CUSTOM_CATEGORY_STYLE;
}

/** 기본 카테고리와 기존 메모들의 커스텀 카테고리를 중복 없이 병합 */
export function buildCategoryList(memos: { category?: string | null }[]): string[] {
  const extras: string[] = [];
  const seen = new Set<string>(PRESET_CATEGORIES);

  for (const memo of memos) {
    const normalized = normalizeCategory(memo.category);
    if (!seen.has(normalized)) {
      seen.add(normalized);
      extras.push(normalized);
    }
  }

  return [...PRESET_CATEGORIES, ...extras];
}
