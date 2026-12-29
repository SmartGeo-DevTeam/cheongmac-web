'use client';
import { useEffect, useRef, useState } from 'react';
import { ImageIcon, XIcon } from 'lucide-react';
import { Input } from '@/app/_components/shadcn/input';
import { Label } from '@/app/_components/shadcn/label';
import {
  Attachment,
  AttachmentMedia,
  AttachmentContent,
  AttachmentTitle,
  AttachmentDescription,
  AttachmentActions,
  AttachmentAction,
} from '@/app/_components/shadcn/attachment';
export default function ImageFileField({
  kind,
  path,
  label,
}: {
  kind: 'desktop' | 'mobile' | 'specialty' | 'presentation';
  path: string;
  label: string;
}) {
  const input = useRef<HTMLInputElement>(null);
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState('');
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    setFailed(false);
    if (!file) {
      setPreview(path ? `/api/admin/resources/${path}` : '');
      return;
    }
    const url = URL.createObjectURL(file);
    setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [file, path]);
  const filename = file?.name ?? path.split('/').pop() ?? '';
  const invalid =
    !!file &&
    (file.size > 10 * 1024 * 1024 || !['image/png', 'image/jpeg', 'image/webp'].includes(file.type));
  return (
    <div className="grid min-w-0 gap-2">
      <Label htmlFor={`${kind}_file`}>{label}</Label>
      <input type="hidden" name={`${kind}_asset_path`} value={path} />
      <Input
        ref={input}
        id={`${kind}_file`}
        name={`${kind}_file`}
        type="file"
        accept="image/png,image/jpeg,image/webp"
        required={kind !== 'presentation' && !path}
        onChange={(e) => {
          const f = e.target.files?.[0] ?? null;
          const target = e.target;
          const invalid =
            !!f && (f.size > 10 * 1024 * 1024 || !['image/png', 'image/jpeg', 'image/webp'].includes(f.type));
          target.setCustomValidity(
            invalid ? 'PNG, JPEG, WebP 10MB 이하만 가능합니다.' : f ? '이미지 확인 중입니다.' : '',
          );
          setFile(f);
          if (f && !invalid) {
            void createImageBitmap(f).then(
              (bitmap) => {
                const ok = bitmap.width * bitmap.height <= 40000000;
                bitmap.close();
                if (target.files?.[0] !== f) return;
                target.setCustomValidity(ok ? '' : '이미지 해상도가 너무 큽니다.');
                target.dispatchEvent(new Event('input', { bubbles: true }));
              },
              () => {
                if (target.files?.[0] !== f) return;
                target.setCustomValidity('이미지를 읽을 수 없습니다.');
                target.dispatchEvent(new Event('input', { bubbles: true }));
              },
            );
          }
        }}
      />
      {(file || path) && (
        <Attachment data-state={invalid || failed ? 'error' : file ? 'idle' : 'done'}>
          <AttachmentMedia>
            {preview && !failed && !invalid ? (
              <a
                href={preview}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={`${label} 원본 이미지 새 탭에서 열기`}
                title="원본 이미지 열기"
                className="block size-full cursor-zoom-in focus-visible:outline-2 focus-visible:outline-cm-ring"
              >
                <img
                  src={preview}
                  alt={`${label} 미리보기`}
                  className="size-full object-cover"
                  onError={() => setFailed(true)}
                />
              </a>
            ) : (
              <ImageIcon />
            )}
          </AttachmentMedia>
          <AttachmentContent>
            <AttachmentTitle title={filename}>{filename}</AttachmentTitle>
            <AttachmentDescription>
              {invalid
                ? '지원하지 않는 파일 또는 10MB 초과'
                : failed
                  ? '이미지를 불러올 수 없습니다.'
                  : file
                    ? `${(file.size / 1024).toFixed(1)} KB · 원본 · 저장 시 WebP 변환`
                    : '저장된 이미지'}
            </AttachmentDescription>
          </AttachmentContent>
          {file && (
            <AttachmentActions>
              <AttachmentAction
                aria-label={`${label} 선택 취소`}
                onClick={() => {
                  if (input.current) {
                    input.current.value = '';
                    input.current.setCustomValidity('');
                    input.current.dispatchEvent(new Event('input', { bubbles: true }));
                  }
                  setFile(null);
                }}
              >
                <XIcon />
              </AttachmentAction>
            </AttachmentActions>
          )}
        </Attachment>
      )}
      <p className="text-xs text-cm-muted-foreground">PNG, JPEG, WebP · 최대 10MB · 저장 시 WebP 최적화</p>
    </div>
  );
}
