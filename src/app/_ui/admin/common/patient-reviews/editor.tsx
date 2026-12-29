'use client';
import { useEffect, useState } from 'react';
type Frame = Window & {
  startReviewEditor?: (
    initial: string | undefined,
    update: (body: string | null) => void,
    ready: () => void,
  ) => void;
};
export default function Editor({ initial, onReady }: { initial?: string; onReady: (ok: boolean) => void }) {
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  const [body, setBody] = useState(initial ?? '');
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading');
  function mount(frame: HTMLIFrameElement) {
    const win = frame.contentWindow as Frame | null;
    function fail() {
      setStatus('error');
      onReady(false);
    }
    onReady(false);
    if (!win?.startReviewEditor) return fail();
    win.addEventListener('error', fail, { once: true });
    try {
      const original = body;
      win.startReviewEditor(
        original || undefined,
        (next) => setBody(next ?? original),
        () => {
          setStatus('ready');
          onReady(true);
        },
      );
    } catch {
      fail();
    }
  }
  return (
    <div className="min-w-0 space-y-2">
      {mounted && (
        <iframe
          title="후기 본문 편집기"
          src="/review-editor-x/v29/index.html"
          className="block w-full border-0"
          style={{ height: 'clamp(400px, 62dvh, 720px)' }}
          onLoad={(e) => mount(e.currentTarget)}
        />
      )}
      {status === 'loading' && <p role="status">편집기를 불러오는 중입니다.</p>}
      {status === 'error' && (
        <p role="alert" className="text-cm-destructive">
          편집기를 실행할 수 없습니다. 입력한 내용을 복사한 뒤 새로고침해 주세요.
        </p>
      )}
      <p className="text-sm text-cm-muted-foreground">
        본문은 서식 포함 420KB까지 저장됩니다. 큰 사진은 아래 이미지 항목에 첨부해 주세요.
      </p>
      <input type="hidden" name="body" value={body} />
    </div>
  );
}
