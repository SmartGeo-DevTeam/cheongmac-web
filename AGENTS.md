# CHEONGMAC AI 개발 지침 (Architecture v1)

> 새 파일 추가·컴포넌트 분리·네이밍·파일 이동을 시작하기 전에 `docs/ARCHITECTURE.md`를 먼저 읽습니다. 실제 파일과 import 관계를 확인하고, **이 문서가 현재 저장소 상태보다 오래되었다면 실제 파일을 우선**합니다.
>
> 이 지침은 사용자가 승인한 2026-11-09 1차 아키텍처를 설명합니다. 기존 UI 스타일·데이터 값·기능을 임의로 변경하지 않습니다.

## 반드시 준수할 규칙

1. **내부 구현은 모두 `src/app` 아래**의 `_components`, `_ui`, `_data`, `_types`, `_lib`, `_assets`, `_providers` 중 목적에 맞는 곳에 둡니다.
2. **URL을 만드는 페이지는 `src/app/(site)/`**, **API 라우트는 `src/app/(api)/api/`**에 둡니다. `(site)`·`(api)`는 URL에 포함되지 않습니다. `src/app/layout.tsx`, `globals.css`, `favicon.ico` 등 기존 루트 전역 파일은 유지합니다.
3. `_components`: **서로 다른 페이지 또는 전역 레이아웃에서 실제 공유하는 UI**만 둡니다. 같은 페이지 안에서 3번 사용한다는 이유만으로 승격하지 않습니다. `variant`가 복잡해지면 공통화하지 않습니다.
4. `_ui`: 개별 라우트 전용 섹션·카드·목록·보조 UI. **기존 라우트 경로를 따라갑니다**. 예: `_ui/guide/veterans/eligibility.tsx`. 다른 라우트 `_ui`를 직접 import하지 않습니다.
5. `_data`: 정적 콘텐츠·탭 정의·샘플 레코드 등 데이터. 기존 파일의 데이터 값을 유지합니다. UI 상태·이벤트·Tailwind 클래스는 데이터로 추출하지 않습니다. 새 UI에서는 데이터 조회를 페이지에서 수행하고 Props로 전달하는 방식을 우선 고려합니다.
6. `_types`: 서로 다른 파일이 공유하는 타입. **단일 컴포넌트 Props 타입은 컴포넌트 근처에서 정의**합니다. 정적 값에서 타입을 추론하고 있다면 이동 시 순환 참조 위험을 먼저 검사합니다.
7. `_lib`: UI가 아닌 기능별 유틸·검증·조회/서비스. 서버 비밀키 접근 로직을 Client Component에서 import하지 않습니다. 서버 전용 로직은 `server-only` 경계를 유지합니다.
8. `_assets`: `import`형 이미지·폰트·아이콘. `public/`은 루트에 그대로 유지하며 **기존 공개 URL은 변경하지 않습니다**. 폰트 선언 파일을 이동하면 상대 경로를 검증합니다.
9. `_providers`: 앱 전역 React Context/Provider; 클라이언트 경계를 확인합니다.
10. **최상위 내부 구현 폴더에만 `_` 접두사**. 하위는 `about`, `guide`, `veterans` 등 라우트/기능 이름 그대로. Route Group은 `(site)`, `(api)` 둘만 사용합니다(새 그룹은 별도 승인).
11. 단일 컴포넌트는 `index.tsx` 전용 폴더를 만들지 않고 **`kebab-case.tsx`**, export되는 컴포넌트 함수명은 **`PascalCase`**. 파일명이 구현 목적을 설명하도록 `clinic-closures`, `expense-claim`, `reason-card`처럼 의미를 분명히 합니다.
12. **라우트 `page.tsx`는 화면 조립과 라우트 책임에 집중합니다.** 페이지 전용 `<section>`, 목록 마크업, 이벤트·상태·Swiper 구현이 직접 들어 있다면 JSX 전체를 `_ui/<같은 라우트>/<의미 있는 이름>.tsx` 한 파일로 옮기고 `page.tsx`에서는 호출만 합니다. 이 과정에서 기존 UI를 더 작은 컴포넌트로 억지 분해하지 않습니다. `metadata`, `generateMetadata`, `generateStaticParams`, 경로 유효성 판단처럼 Next.js 라우트 전용 기능은 `page.tsx`에 유지하고, `use client`는 실제 UI 컴포넌트에 남깁니다. 이미 `page.tsx`가 UI 호출만 하고 있다면 불필요한 래퍼를 새로 만들지 않습니다.
13. 파일을 이동할 때 기존 JSX, Tailwind class, API 동작, 정적 데이터 값, URL을 바꾸지 않습니다. 미사용 파일 삭제·데이터 값 수정·함수 리팩토링은 **추가 승인** 후 수행합니다.

## import 방향 (권장)

- `(site)/page.tsx` → `_ui`, `_components`, `_data`, `_lib`, `_types`
- `_ui` → `_components`, `_data`(필요 시), `_lib`, `_types`
- `_components` → `_lib`, `_types` (특정 페이지 `_ui`에 의존하지 않음)
- `_data` → `_types`; 데이터 조회·변환 로직은 `_lib`
- `_types` → 가급적 타입만; 런타임 컴포넌트·정적 레코드에 의존하지 않음
- `(api)/api/.../route.ts` → 서버 전용 `_lib`, `_types`

## ChatGPT 신규 작업 절차

1. 요청된 파일과 사용처, import 그래프를 먼저 확인합니다.
2. 새 컴포넌트가 실제 여러 라우트에서 재사용되는지 확인합니다.
3. 파일 이름과 위치를 위 구조로 결정하되 임의로 과도한 공통화는 하지 않습니다.
4. 코드 패치 시 이전 경로 → 새 경로와 영향받는 모듈을 확인합니다.
5. TS/TSX 구문·타입·상대경로·import export·라우트 중복·기존 UI 동작을 검증하고 결과를 명시합니다.
6. 새 규칙/예외가 사용자에게 승인되면 `docs/ARCHITECTURE.md`의 **변경 기록**을 추가합니다. 기존 결정은 조용히 덮어쓰지 않습니다.
7. ChatGPT가 문서를 자동으로 읽을 수 없는 대화에서는 사용자가 프로젝트 지침/파일로 이 문서를 전달해야 합니다. **대화 간 기억을 전제로 하지 않습니다**.

## 현재 리팩토링 진행 상태

- Architecture v1: 경로 중앙화, `(site)`/`(api)` Route Group 도입, 컴포넌트 선언명·파일명 정리, 내비게이션 데이터/타입 분리.
- **후속 작업:** TSX 안의 인라인 배열 전체 추출, `_data`에 남은 공유 타입의 단계적 중앙화, 미사용 코드 삭제 여부 검토, DB repository 도입.
- 자세한 이력: `docs/MIGRATION-ARCHITECTURE-V1.md`.

## 페이지 JSX 정리 이력 (2026-11-10)

- JSX가 직접 들어간 10개 라우트 페이지의 기존 구현 전체를 `_ui` 파일 하나씩으로 이동하고, `page.tsx`는 UI 호출만 담당하도록 정리했습니다.
- `(site)/about/introduction/page.tsx`, `(site)/about/tour/page.tsx`는 다른 라우트의 `page.tsx`를 import하지 않도록 고쳤습니다.
- 기존 컴포넌트 분할, 기능 변경, CSS/JSX 스타일 변경, 데이터 추출은 수행하지 않았습니다.


## 신규 진료 페이지 골격 및 공개 플래그 (2026-11-10)

- 작업 우선순위는 `docs/ROADMAP.md`, 진료 메뉴 전체 표는 `docs/NAVIGATION-CLINICS.md`를 참조합니다.
- `src/app/_data/site/navigation.ts`의 모든 메뉴는 `isPublished` boolean으로 관리하며 최초 `false`입니다.
- 자식 중 하나라도 공개되면 상위 메뉴가 자동으로 표시됩니다. 비공개 직접 URL은 404입니다. 실제 의료정보/민감정보 보안은 별도 인증·권한 체크를 적용해야 합니다.
- 새 `page.tsx`는 구조만 제공하고 `return null`을 유지합니다. 디자인 구현 요청을 받으면 기존 규칙대로 `_ui/<라우트>/*.tsx`를 추가하고 페이지에서 조립합니다.
- 추가 진료 페이지 UI를 먼저 완료하고 이후 Supabase DB, Azure 에셋, 관리자 페이지를 단계적으로 진행합니다.

## 내비게이션 단일 데이터 원칙 (2026-11-10)

- 사이트 전체 GNB·LNB·Breadcrumb 1~3차 메뉴는 `src/app/_data/site/navigation.ts`의 `NAVIGATION` 배열 하나에서 정의합니다.
- 노드 공통 타입은 `src/app/_types/site/navigation.ts`의 `NavigationItem` 하나만 사용합니다.
- 진료 영역별 별도 `vascularNavigation`·`generalNavigation` 상수 또는 별도의 navigation.ts를 만들지 않습니다.
- `isPublished`와 부모의 공개 상태를 활용하는 기존 필터·직접 URL 접근 제어는 유지합니다.
- 새 메뉴를 추가할 때는 `NAVIGATION`에 직접 추가하고, `docs/NAVIGATION-CLINICS.md` 등 해당 메뉴 문서를 갱신합니다.

## 부모 메뉴 클릭 URL 규칙 (2026-11-10)

- 모든 사이트 NAVIGATION 데이터는 `src/app/_data/site/navigation.ts` 한 파일에서 관리합니다.
- PC GNB/LNB, 모바일 내비게이션, Breadcrumb 드롭다운에서 부모 메뉴 링크를 만들 때는 `getNavigationHref(item)`을 사용합니다.
- `getNavigationHref()`는 공개된 트리에서 첫 번째 공개 자식을 재귀적으로 선택합니다. 자식이 없으면 자신의 `href`를 사용합니다.
- 원본 `NAVIGATION[].href`는 덮어쓰지 않습니다. 메뉴 계층 인식·현재 경로 판별은 기존 로직을 유지합니다.
- 모바일 1차 메뉴의 `<summary>`는 펼침/접힘 기능을 유지합니다. 모바일 2차·3차 `<Link>`부터 이동 규칙이 적용됩니다.
- 이 규칙은 **클릭 시 이동 URL**에 관한 것이며, 브라우저 주소창에 부모 URL을 직접 입력한 경우의 서버 리다이렉트는 별도로 다룹니다.

## 내비게이션 공개 규칙: 최하위 페이지만 설정 (2026-11-10 확정)

- 전체 메뉴 트리는 `src/app/_data/site/navigation.ts`의 `NAVIGATION` 한 곳에서 관리합니다.
- `children`이 없는 진료 2·3차처럼 독립 콘텐츠가 있는 메뉴에는 `isPublished: true | false`를 지정합니다.
- 부모는 한 개 이상의 공개된 자손(손자 포함)이 있을 때 자동 노출됩니다. 공개된 자손이 없으면 숨깁니다.
- GNB, 모바일 LNB, Breadcrumb의 옵션은 `getPrimaryNavigation()`으로 공개된 트리만 사용합니다.
- 링크는 해당 메뉴 자체의 공개 페이지가 있으면 해당 href, 없으면 첫 공개 하위 페이지를 선택합니다.
- 신규 진료 페이지의 직접 URL 접근 검사는 `isPublishedNavigationPath()`를 사용합니다. 비공개 최하위 페이지는 404입니다.
- 향후 Supabase 관리자에서도 독립 콘텐츠가 있는 각 페이지의 공개 상태를 수정합니다.
- 이전 문서의 '부모까지 isPublished 지정', '상위가 false이면 자식도 숨김' 설명은 이 규칙으로 대체합니다.

## 2차 진료 루트 페이지 및 메뉴 공개 규칙 (2026-11-10)

- `src/app/_data/site/navigation.ts`에 전체 메뉴를 유지하며 데이터를 별도 분리하지 않습니다.
- 1차 `vascular`, `general`은 별도 콘텐츠를 갖지 않으므로 `isPublished`를 두지 않습니다. 클릭 및 직접 접근 시 첫 공개된 하위 페이지로 이동합니다.
- 2차 진료 메뉴(`arterial`, `venous`, `special`, `dialysis`, `hyperbaric`, `gynecology`, `andrology`, `urinary`, `chronic`, `wellness`, `checkup`)에는 각각 독립된 `page.tsx` 루트 페이지가 있습니다. 자기 페이지의 `isPublished: true | false`를 반드시 지정합니다.
- 3차 진료 메뉴에도 자기 페이지의 `isPublished`를 지정합니다. 현재 신규 진료 페이지들은 초기 `false`입니다.
- 메뉴 노출 조건은 `자기 isPublished === true` 또는 `공개 자손 존재`입니다. 공개된 자손이 있다면 부모는 자동으로 노출됩니다.
- 링크는 `getNavigationHref`: 자기 페이지가 공개면 자기 href를 사용하고, 비공개/미지정이면 첫 공개 자손 href를 사용합니다.
- 직접 URL 접근은 `isPublishedNavigationPath`에서 **그 URL의 자기 페이지**가 `isPublished: true`인지 확인합니다. 단순히 공개 자손이 있다는 이유로 비공개 부모 콘텐츠 페이지를 허용하지 않습니다.
- `src/app/(site)/vascular/page.tsx`, `src/app/(site)/general/page.tsx`는 첫 공개 하위 URL로 리다이렉트합니다.
- 2차의 `false`와 3차의 `true`가 공존할 수 있습니다. 이때 2차 메뉴는 보이지만 2차 루트 페이지는 비공개이며 클릭 시 공개 3차로 이동합니다.
- 이전의 "최하위 메뉴에만 isPublished", "부모 클릭 시 무조건 최하위 페이지" 규칙은 이 규칙으로 대체합니다.

## 동맥질환 개요 및 향후 섹션 구성 규칙 (2026-11-11)
- `_ui/<라우트>/overview.tsx`는 섹션 호출만 조립합니다. 진료분야의 여러 페이지에서 공유하는 제목은 `_components/clinic/section-heading.tsx`에 둡니다.
- 하위 아이템/지도/카드가 있는 섹션은 `_ui/<라우트>/<기능>/section.tsx`, `item.tsx`, `map.tsx`, `card.tsx`로 기능 폴더 안에 배치합니다. 루트에 `*-item.tsx`, `*-map.tsx`를 나열하지 않습니다.
- 정적 데이터는 `_data/<라우트>/<기능>/questions.ts`, `map.ts`, `cards.ts`, `steps.ts`처럼 같은 기능 폴더에 둡니다.
- 사용 중인 공개 이미지 원본은 `public/<라우트>/<기능>/<의미 있는 파일명>.png`에 둡니다. `/temp/`를 신규 콘텐츠의 최종 이미지 경로로 사용하지 않습니다.
- `/vascular/arterial`에서는 `self-diagnosis`, `diseases`, `progression`이 이 규칙의 기준입니다. 새 섹션에도 적용하되 불필요한 추상화는 하지 않습니다.

## 진료분야 공통 제목 및 동맥질환 전문성 이미지 (CHEONGMAC_CLINIC_SECTION_HEADING_MOVE_2026_11_12)

- `src/app/_components/clinic/section-heading.tsx`는 기존 `SectionHeading` 코드를 변경하지 않고 이동한 공통 제목입니다.
- `src/app/_components/clinic/split-heading.tsx`는 2열 레이아웃 전용 제목으로 별도 유지합니다.
- `src/app/_ui/vascular/arterial/expertise/{section,item}.tsx`는 기존 JSX/스타일을 유지합니다. 콘텐츠는 `src/app/_data/vascular/arterial/expertise/items.ts`에 둡니다.
- 전문성 섹션의 공개 이미지는 `public/vascular/arterial/expertise/`에 의미 있는 파일명으로 보관합니다. 이 섹션에서만 사용하던 `public/________temp/temp-1~3.png`는 이전 후 제거합니다.

## 혈관 진료 페이지 조립 예외 (2026-11-24 승인)

- 동맥질환, 정맥질환, 하지동맥폐색증, 하지정맥류 네 페이지는 `page.tsx`에서 공통 및 개별 섹션을 직접 조립한다. 단순 Props 래퍼는 만들지 않는다.
- 공통 섹션은 페이지에서 데이터·ID를 Props로 전달하며 페이지별 여백은 필요 시 `className` Props를 사용한다. 다른 페이지의 기본 구조는 그대로 유지한다.
- `_ui`에는 독립적인 페이지 전용 구현을 유지한다. `_services`는 의료진 등 표시 데이터 조회/결합에 사용하고 `_utils`는 순수 변환에 사용한다.
- 자세한 승인 범위는 `docs/ARCHITECTURE.md`의 2026-11-24 후속 기록을 따른다.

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

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->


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
