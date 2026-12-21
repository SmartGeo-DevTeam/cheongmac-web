# CHEONGMAC 개발 로드맵

> 기준일: 2026-11-10. 사용자가 확정한 개발 순서이며, 진행하면서 수정 가능하다.

## 진행 순서 (사용자 확정)

1. **완료 — Architecture v1 및 페이지 조립 구조 정리**
   - `_components`/`_ui`/`_data`/`_types`/`_lib`/`_assets`/`_providers`, `(site)`/`(api)` 기준 확정.
   - 기존 페이지 UI/스타일을 유지한 1차 구조 정리.
2. **진행 — 신규 진료 메뉴와 빈 페이지 골격 구성**
   - 혈관중점진료 5개 2차 메뉴 + 18개 3차 메뉴, 종합진료 6개 2차 + 22개 3차 메뉴.
   - 상위 진입 2개까지 총 53개 라우트 골격. UI 본문은 비워 둠.
   - `isPublished: boolean`으로 메뉴별 공개 여부 지정. 기본 `false`, 미공개 직접 접근은 `notFound()`.
3. **우선 — 프론트엔드 페이지를 하나씩 구현**
   - 2·3차 메뉴별 콘텐츠·디자인·SEO·반응형 개발.
   - 완료된 페이지부터 상위 메뉴 및 해당 항목의 `isPublished`를 `true`로 변경.
   - 기존 정적 데이터는 `_data`로 유지. 새 페이지도 Architecture v1 규칙 적용.
4. **그다음 — Supabase DB 설계 및 연결**
   - UI가 어느 정도 완성된 뒤 DB 스키마·마이그레이션·권한(RLS)·서버 repository를 구축.
   - `_data`의 콘텐츠를 도메인별로 전환하되 UI Props 계약을 최대한 유지.
5. **이어서 — Azure 에셋 이전 및 관리**
   - 이미지·첨부파일의 공개/비공개 저장 정책, URL·메타데이터, 업로드·삭제 기능 구축.
   - 기존 `public/` URL은 일괄 변경하기 전에 이관·호환 방식을 검증.
6. **그다음 — 관리자 페이지 구축·연동**
   - Supabase Auth·관리자 권한과 콘텐츠 CRUD, Azure 미디어 관리 기능.
   - 실제 운영용 검수·게시·이력 관리.
7. **최종 — 통합 검증·운영 배포**
   - 타입·빌드·라우트·비공개 접근·검색·SEO·모바일·성능·보안·백업 점검.

## 작업 원칙

- 사용자 요청에 따라 **추가 페이지 UI를 먼저 개발하고**, DB/Azure/CMS의 본격 연동은 뒤로 미룬다.
- 다만 DB로 전환할 데이터 속성과 공개/비공개 요구사항은 UI 작업 중 기록해 재작업을 줄인다.
- 비공개 `isPublished` 플래그는 **콘텐츠 발행용 기능 플래그**이지 로그인/민감정보 접근 제어 수단이 아니다.
- 완료 단계·일정·명명 규칙이 바뀌면 이 파일을 업데이트하고 `docs/ARCHITECTURE.md`의 결정 기록에 사유를 남긴다.
- 기존 코드나 스타일은 현재 요청만으로 재설계하지 않는다.

## Admin Foundation STEP 02 (2026-12-21)

- 사용자 승인에 따라 `(admin)/admin` 및 그 내부 `(protected)` Route Group을 추가한다. 기존 `(site)`와 `(api)` URL은 유지한다. 이전 Route Group 제한 및 개발 순서와 충돌하는 규칙은 이 기록으로 대체한다.
- Root Layout은 HTML/body/폰트/공통 metadata/CSS만 담당한다. 기존 사이트 Provider, Header, Spacer, 예약 폼, 검색 레이어, main, Footer는 `(site)/layout.tsx`로 이동한다.
- `/admin/login`, `/admin/forbidden`은 보호 레이아웃 밖에 두고 `/admin` 및 향후 관리자 기능은 `(protected)` 안에 둔다. STEP 02는 fail-closed 상태이며 인증 구현 전 접근을 차단한다.
- shadcn UI는 `_components/shadcn`, 유틸은 `_lib/shadcn/utils.ts`, 훅은 `_lib/shadcn/hooks`에 배치한다. 기존 사이트 Tailwind 토큰을 덮어쓰지 않는다. `admin.css`는 범위 제한 스타일의 시작점이며 STEP 07에서 실제 shadcn 토큰과 CLI 설정을 검증한다. 그 전에는 shadcn CLI add를 실행하지 않는다.
- SidebarProvider/Sidebar/SidebarInset은 보호 레이아웃에 한 번만 배치하고 우측 children을 렌더링한다. 인증·인가 검증은 레이아웃뿐 아니라 데이터 접근 및 변경 경계에도 적용한다.
- 기존 UI 작업과 별개로 Admin Foundation을 우선 진행한다. 상세 요구사항은 `docs/ADMIN-FOUNDATION.md` 참조.

## Admin Foundation STEP 03 — Supabase environment (2026-12-21)

- Supabase browser/server clients: `src/app/_lib/supabase`; server-only boundary and async Next cookies. Public configuration uses NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY. Existing .env and image configuration remain unchanged.
- Install SDK separately with exact resolved versions. No auth routes, SQL, secret key or session refresh proxy in STEP 03. Keep STEP 02 fail-closed until authentication and authorization are implemented. See docs/SUPABASE-SETUP.md.


## Admin Foundation STEP 04 (2026-12-21)

- DB migration and manual SQL are in `supabase/`; see `docs/ADMIN-DATABASE.md`. No privileged client mutation or audit read until Google session provenance and server authorization are implemented. SQL is applied manually; existing login remains fail-closed.


## Admin Foundation STEP 05 (2026-12-21)

- Google OAuth PKCE callback and signed session-bound Google proof are implemented; see `docs/ADMIN-OAUTH.md`. Protected layout remains fail-closed. STEP 06 must implement proxy refresh and DB authorization at every protected boundary. STEP 07 replaces temporary login UI with shadcn.


## Admin Foundation STEP 05 UI follow-up

- User requested shadcn UI from login onward. Reusable Button, Card and Alert follow shadcn component patterns with admin-scoped CSS; use these instead of raw styled controls. STEP 07 expands the component library and Sidebar. Do not overwrite public-site tokens. Auth and authorization unchanged.


## Admin Foundation STEP 05 login fix

- Normalize nullable OAuth provider token without bypassing validation; group login actions with 8px spacing. Shared Card and Button remain unchanged.


## Admin Foundation STEP 06 — 관리자 접근 제어 (2026-12-21)

- Proxy는 관리자 경로 세션 갱신만 담당한다. Google 증명 및 활성 DB role을 보호 레이아웃, 페이지, 향후 Action/API에서 독립 검증한다. 기존 RLS와 일반 회원 정책을 유지한다. docs/ADMIN-ACCESS.md 참조.
- STEP 06 대시보드는 임시 shadcn Card 기반이며 Sidebar는 STEP 07~08에서 연결한다.


## Admin Foundation STEP 07 — shadcn UI
- Official Radix New York v4 registry, admin-scoped Neutral tokens and cm-prefixed semantic utilities. Sidebar shell composition remains STEP 08. See docs/ADMIN-UI.md.

## Admin Foundation STEP 08

Protected admin layout uses the official shadcn sidebar-07 composition; see docs/ADMIN-LAYOUT.md. Existing authorization boundaries remain mandatory.
