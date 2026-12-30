import { Spinner } from '@/app/_components/shadcn/spinner';

export default function AdminLoading() {
  return (
    <div role="status" className="absolute inset-0 grid place-items-center">
      <Spinner className="size-6" aria-hidden="true" />
      <span className="sr-only">불러오는 중</span>
    </div>
  );
}
