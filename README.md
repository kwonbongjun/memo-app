# 🔒 비밀메모장 (React Native + Supabase 풀스택 메모 앱)

React Native (Expo, TypeScript)와 Supabase (PostgreSQL + Auth + RLS)를 연동한 개인 보안 메모 앱 프로젝트입니다.

---

## ✨ 주요 기능

- **이메일 회원가입 / 로그인**: Supabase Auth 기반 세션 유지 및 로그아웃 (`src/components/AuthScreen.tsx`)
- **개인별 데이터 격리 (RLS)**: 로그인한 본인(`auth.uid() = user_id`)의 메모만 조회·작성·수정·삭제 가능
- **메모 CRUD & 검색**: 메모 작성, 수정, 삭제, 제목/내용 실시간 검색, 당겨서 새로고침
- **카테고리 분류 & 필터**: 기본 카테고리(`일상`, `업무`, `아이디어`, `할일`, `기타`) + 사용자 직접 추가, 카테고리별 개수 표시 및 필터링
- **하이브리드 동작 모드**:
  - **개인 보안 모드**: Supabase URL/Key 연결 시 클라우드 DB 연동
  - **로컬 모드**: Supabase 미설정 시 기기 내부 저장소(`AsyncStorage`) 사용

---

## 📂 프로젝트 구조

```text
memo-app/
├── App.tsx                             # 메인 화면 (인증 분기, 검색, 메모 목록, FAB)
├── app.json                            # Expo 앱 설정 (앱 이름, Android 패키지 등)
├── eas.json                            # EAS Build 설정 (Android preview APK)
└── src/
    ├── components/
    │   ├── AuthScreen.tsx              # 이메일 로그인 / 회원가입 화면
    │   ├── MemoCard.tsx                # 메모 카드 UI (카테고리 배지 포함)
    │   ├── MemoModal.tsx               # 메모 작성 / 수정 모달 (카테고리 선택/추가)
    │   └── SupabaseGuideModal.tsx      # 연동 상태 확인 모달
    ├── constants/
    │   └── categories.ts               # 카테고리 목록·색상·정규화 유틸
    ├── lib/
    │   └── supabase.ts                 # Supabase 클라이언트 및 CRUD 서비스
    └── types/
        └── memo.ts                     # Memo 타입 정의
```

---

## 🚀 앱 실행 방법

반드시 `memo-app` 폴더 안에서 실행해야 합니다.

```bash
cd D:\Develop\app_devlop\memo-app
npx expo start
```

### 1) 스마트폰(실기기)에서 실행하기

1. 스마트폰에 **Expo Go** 앱을 설치합니다.
2. 터미널에 표시된 **QR 코드**를 스캔합니다.
   - **Android**: `Expo Go` 앱 내 `Scan QR code`로 스캔
   - **iPhone**: 기본 카메라 앱으로 QR 코드 스캔 후 `Expo Go에서 열기`

### 2) PC에서 실행하기

- **Android 에뮬레이터**: Android Studio에서 가상 기기(AVD)를 실행한 뒤 `npm run android`
- **웹 브라우저**: 웹 실행용 패키지를 먼저 설치한 뒤 `npm run web` 실행
  ```bash
  npx expo install react-dom react-native-web
  npm run web
  ```
  > 참고: 현재 삭제·로그아웃 확인창 등에 React Native의 `Alert.alert`를 사용하고 있어, 웹 브라우저에서는 해당 팝업이 표시되지 않습니다.

---

## ☁️ Supabase 백엔드 설정 가이드

### 1단계: 프로젝트 생성

1. [https://supabase.com](https://supabase.com) 에서 프로젝트 생성 (Region: `Seoul` 권장)

### 2단계: 테이블 및 보안 정책(RLS) 생성

Supabase 대시보드 **[SQL Editor]** > **[New Query]**에서 아래 SQL을 실행합니다:

```sql
-- 1. 메모 테이블 생성 (작성자 user_id, 카테고리 포함)
create table if not exists public.memos (
  id uuid default gen_random_uuid() primary key,
  user_id uuid references auth.users(id) on delete cascade,
  title text not null,
  content text default '',
  category text default '기타',
  created_at timestamp with time zone default timezone('utc'::text, now()) not null,
  updated_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- (기존 테이블에 컬럼이 없다면 아래 구문으로 추가)
-- alter table public.memos add column if not exists user_id uuid references auth.users(id) on delete cascade;
-- alter table public.memos add column if not exists category text default '기타';

-- 2. Row Level Security(RLS) 활성화
alter table public.memos enable row level security;

-- 3. 기존 공용 정책 제거 (있을 경우)
drop policy if exists "Allow all operations for everyone" on public.memos;
drop policy if exists "Users can only access their own memos" on public.memos;

-- 4. 로그인한 본인 메모만 접근 가능한 보안 정책 적용
create policy "Users can only access their own memos"
on public.memos for all
to authenticated
using (auth.uid() = user_id)
with check (auth.uid() = user_id);
```

> **💡 이메일 인증 없이 바로 가입/로그인 테스트하기**:  
> Supabase 좌측 **[Authentication]** > **[Providers]** > **[Email]**에서 `Confirm email` 옵션을 비활성화(OFF) 후 저장하면 메일 인증 없이 즉시 로그인됩니다.

### 3단계: API 키 연결 (.env 환경변수)

1. Supabase **[Project Settings]** > **[API]**(또는 **[Data API]**)에서 값을 확인합니다:
   - **URL**: `Project URL` 또는 `https://[Project ID].supabase.co`
   - **Key**: `Publishable key` (구 UI에서는 `anon` / `public` 키) — ⚠️ `Secret keys` / `service_role` 키는 절대 앱 코드에 넣지 마세요.
2. 프로젝트 루트의 [`.env.example`](.env.example) 파일을 복사해 `.env` 파일을 만들고 값을 입력합니다 (`.env`는 `.gitignore`에 포함되어 Git에 올라가지 않습니다):
   ```env
   EXPO_PUBLIC_SUPABASE_URL=https://your-project-id.supabase.co
   EXPO_PUBLIC_SUPABASE_ANON_KEY=your-publishable-or-anon-key
   ```
3. 정상 연결되면 앱 실행 시 로그인 화면이 나타나며, 로그인 후 상단 우측 배지가 **`개인 보안 모드`**로 표시됩니다.

---

## 📦 Android APK 직접 빌드 및 폰 설치 (EAS Build)

스토어 출시 없이 내 안드로이드폰에 설치 파일(`.apk`)을 직접 설치할 때 사용합니다. ([eas.json](eas.json)의 `preview` 프로필이 APK 빌드로 설정되어 있습니다.)

1. [https://expo.dev](https://expo.dev) 로그인 후 [Access Tokens](https://expo.dev/settings/access-tokens)에서 토큰 생성 (구글 소셜 로그인 사용 시 비밀번호 대신 토큰 로그인 권장)
2. PowerShell에서 토큰 설정 후 APK 빌드 실행:
   ```powershell
   cd D:\Develop\app_devlop\memo-app
   $env:EXPO_TOKEN="여기에_토큰_붙여넣기"
   npx eas-cli build -p android --profile preview (저번에 30분가량걸림)
   ```
3. **중요 (EAS 환경변수 설정)**: `.env` 파일은 Git에서 제외되므로, 클라우드 APK 빌드 시 Supabase가 연결되려면 [expo.dev](https://expo.dev) 프로젝트 설정 > **Environment variables**에 `EXPO_PUBLIC_SUPABASE_URL`과 `EXPO_PUBLIC_SUPABASE_ANON_KEY`를 등록해 두어야 합니다.
4. 빌드 완료 후 터미널 또는 [expo.dev](https://expo.dev) **Builds** 메뉴에서 QR 코드/다운로드 링크로 `.apk` 파일을 받아 스마트폰에 설치합니다.
