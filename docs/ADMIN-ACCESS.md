# STEP 06 관리자 접근 제어

Proxy는 관리자 경로의 Supabase 세션 갱신만 담당한다. Google 증명은 STEP 05의 서명된 8시간 쿠키 및 사용자/세션 ID 검증을 유지한다. DB role은 매 경계에서 다시 조회한다. 일반 회원 세션이나 Google identity 연결만으로 관리자 권한을 인정하지 않는다.

새 SQL, 환경 변수, 의존성 없음. 기존 RLS 유지. 향후 Server Action은 함수 시작 시 requireAdmin(), 최고 관리자 전용 작업은 requireAdmin('super_admin') 호출. API는 authorizeAdminApi() 결과의 response가 있으면 즉시 반환. 실제 데이터 변경은 해당 데이터의 RLS/트랜잭션 권한 검증도 별도로 구현한다. 현재 신규 API나 권한 변경 RPC는 제공하지 않는다.

검증: npm run build, npx tsc --noEmit, npm audit --omit=dev. 로그인/로그아웃, 시크릿 창, 일반 Google 회원, 비활성 관리자, 세션 만료, DB 오류 확인. 최고 관리자 비활성화 테스트는 별도 테스트 계정 사용. 운영 전 MFA 및 실제 데이터 RLS 검증 필수.
