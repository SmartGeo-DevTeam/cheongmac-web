# Admin Foundation — STEP 01

기준: 2026-12-21 / main `04bd957a1d29d5c71c8af513a014514a9eee24ac`

## 조사 결과

- GitHub main 파일 트리에서 admin, auth, login, OAuth, Supabase SDK 구현, proxy/middleware, SQL 파일을 발견하지 못했다. package.json에도 Supabase SDK가 없다. 삭제할 관리자 구현 파일은 현재 확인되지 않는다.
- next.config.ts의 SUPABASE_URL 기반 Storage 이미지 허용 설정은 향후 사용 가능성이 있으므로 유지한다. Azure rewrite 및 기존 API는 변경하지 않는다.
- components.json은 기존 src/app 구조와 alias가 불일치한다. STEP 02에서 수정하고 STEP 07에서 shadcn 설치를 검증한다.
- globals.css의 기존 Figma 토큰은 보존한다. shadcn 토큰은 관리자 영역에 격리한다.
- 로컬 미추적 파일, 환경변수 및 전체 소스의 미사용 참조는 이번 원격 조사로 검증하지 못했다. 자동 삭제하지 않는다.

## 사용자 확정 요구사항

- 신규 Supabase 프로젝트, 공통 auth.users, 일반 회원 Google/Kakao/Naver 로그인. Naver 연동은 지원 여부 및 안전한 연동 방식을 별도 검증한다.
- 관리자 로그인은 Google만 허용. Google identity 보유 여부만으로 현재 인증 세션의 Google 로그인 여부를 판단하지 않는다. 다른 공급자로 로그인한 기존 세션을 관리자 세션으로 허용하지 않는다. 서버에서 검증 가능한 Google 인증 증거 및 세션 결합 방식을 STEP 05에서 확정한다.
- super_admin / admin 역할, 활성 상태, 최초 Google 가입 계정에 Supabase SQL로 최고 관리자 권한 부여. 이후 최고 관리자만 기존 가입 회원을 검색하여 권한을 부여한다. 공개 관리자 가입은 없다.
- 권한의 기준은 DB이며 사용자 수정 가능 metadata를 신뢰하지 않는다. RLS 및 서버 권한 검증, 권한 변경 감사 기록, 마지막 활성 최고 관리자 보호를 설계한다.
- 회원 검색은 최고 관리자 전용 서버 기능으로 최소 필드만 제공한다. Auth 관리용 비밀키는 필요한 서버 경계에서만 사용하고 일반 DB 요청에는 사용하지 않는다.
- /admin, shadcn Neutral, 보호된 공통 Sidebar와 우측 children. 로그인 및 접근 거부 화면은 Sidebar 밖에 둔다. 운영 배포 전 MFA 적용.

## 단계별 계획

1. 기존 코드 조사 및 기준 기록 (이번 단계: 삭제 없음).
2. Route Group 예외 승인 기록, Root/Site Layout 분리, shadcn alias 정비. 기존 URL/디자인 유지.
3. Supabase 프로젝트 생성 안내, SDK/SSR 및 환경변수 설정.
4. 관리자 테이블, RLS, 최초 최고 관리자 등록 SQL 및 감사 정책.
5. Google OAuth, callback, 세션 갱신, 로그아웃, 관리자 Google 인증 검증. 일반 회원 공급자 연동은 별도 작업.
6. 서버 권한 검사, Proxy, 보호 페이지 및 API/Action 접근 검증.
7. shadcn 컴포넌트 및 관리자 전용 토큰.
8. 공통 Sidebar/Header/children, 최고 관리자 전용 회원 검색 및 권한 관리 기반.
9. 권한 우회, 세션, RLS, 기존 홈페이지 회귀, lint/type/build 및 운영 전 MFA 검증.
10. 콘텐츠 관리 기능.

## 적용 범위

이번 패치는 이 문서만 추가한다. 런타임 코드, 의존성, 기존 문서, DB 및 Git index는 변경하지 않는다. 기존 아키텍처 문서의 변경은 STEP 02에서 실제 구조 변경과 함께 수행한다. 빌드 및 DB 테스트는 실행하지 않았다.
