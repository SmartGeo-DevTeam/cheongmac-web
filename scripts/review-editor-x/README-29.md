# 환자 후기 Editor X

htmujahid/shadcn-editor의 src/components/examples/editor-x.tsx 및 연결 소스 기반. MIT 원문과 의존성 고지를 포함한다. 편집기 코드만 public/review-editor-x/v29에 배치한다. 환자 데이터는 정적 파일에 포함하지 않는다. 등록·수정 화면이 같은 출처의 iframe에 Lexical JSON과 상태 변경 함수를 직접 전달한다. 관리자 전역 CSS 및 shadcn 설정을 보존하기 위해 별도 빌드를 사용한다. 앱에 레지스트리를 추가 설치할 필요가 없다.

## 재빌드

프로젝트 루트에서 임시 디렉터리로 소스를 풀어 빌드한다. 프로젝트 내부에 풀면 Next의 TypeScript 검사에 포함될 수 있다.

```bash
D="$(mktemp -d)"
tar xzf scripts/review-editor-x/source-29.tar.gz -C "$D"
(cd "$D" && npm ci && npm run build)
```

변경하는 경우 새 버전 디렉터리에 dist의 내용을 복사하고 editor.tsx에서 경로를 바꾼다. 소스 묶음, 잠금 파일과 라이선스 고지도 함께 관리한다. 원본 예시 문구를 제거했다. 코드 블록은 강조 엔진 없이 제공한다. 음성 입력과 자동 외부 임베드는 비활성화했다. 전용 첨부 이미지는 Azure로 전송하며, 본문 삽입 이미지는 본문 JSON에 포함된다. 본문에는 익명 처리한 작은 파일만 삽입하고 식별 정보 및 메타데이터가 포함된 원본 사진을 사용하지 않는다. 외부 이미지 URL은 허용하지 않는다.

## 본문 스타일

관리자 body의 계산된 글꼴, 크기, 행간, 자간, 색상과 굵기를 사용한다. 필요할 때 부모 body 또는 :root에서 --review-font-family, --review-font-size, --review-line-height, --review-letter-spacing, --review-color, --review-font-weight, --review-h1-size, --review-h2-size, --review-h3-size를 지정한다. 페이지를 새로 열면 적용된다. 제목은 줄 첫머리에서 #, ##, ### 다음에 공백을 입력한다. 본문 JSON의 기존 서식 데이터는 보존한다.
