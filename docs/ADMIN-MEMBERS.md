# 회원 관리

최고 관리자만 접근 및 변경 가능. 일반 관리자는 활성 admin_users, 사용자는 나머지 auth.users. Google identity가 없는 계정은 권한 부여 불가. 최고 관리자 역할은 변경 불가. 회수는 비활성화이며 Auth 계정은 삭제하지 않는다.

1. Supabase SQL Editor에서 supabase/migrations/202612210002_admin_members.sql 실행.
2. 서버 .env에 SUPABASE_SECRET_KEY=sb_secret_... 추가 (Dashboard API Keys). NEXT_PUBLIC 금지, Git/채팅 공유 금지.
3. 두 번째 Google 계정으로 로그인 시도 후 최고 관리자로 다시 로그인. 사용자 목록에서 부여, 관리자 목록에서 회수. 각 이동 및 감사 actor 확인. 일반 관리자 직접 URL 접근 및 RPC 호출 차단 확인.

기존 RLS 및 trigger 유지. service_role 전용 RPC는 서버에서 Google proof 검증 후 호출하며 DB에서도 actor 역할 검증. 운영 전 SQL 및 권한 테스트 필수.
