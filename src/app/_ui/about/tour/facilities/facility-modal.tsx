import { X } from 'lucide-react';
import { FacilityType } from '@/app/_data/about/tour/facilities/facilities';

type Props = {
  facility: FacilityType;
  onClose: () => void;
};

export default function TourFacilityModal({ facility, onClose }: Props) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center px-5">
      {/* 배경 영역 */}
      <button
        type="button"
        onClick={onClose}
        className="absolute inset-0 bg-black/60"
        aria-label="팝업 닫기"
      />

      {/* 팝업 콘텐츠 */}
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="facility-modal-title"
        className="relative z-10 max-h-[90dvh] overflow-y-auto w-full max-w-3xl rounded-2xl bg-white p-5"
      >
        <div className="flex items-center justify-between">
          <h2 id="facility-modal-title">
            {facility.floor.code} {facility.detail?.title ?? facility.name}
          </h2>

          <button type="button" onClick={onClose} aria-label="닫기">
            <X className="size-6" />
          </button>
        </div>

        <div className="mt-4 flex snap-x snap-mandatory gap-3 overflow-x-auto">
          {facility.detail?.images.map((src,i)=><img key={i} src={src} alt={facility.name+' '+(i+1)} className="max-h-[48dvh] w-full shrink-0 snap-center rounded-xl object-contain"/>)}
        </div>
        <div className="mt-5">
          <p className="whitespace-pre-line">{facility.detail?.description}</p>
          {facility.detail?.info?.map((info,i)=><dl key={i} className="mt-4 grid grid-cols-[auto_1fr] gap-4 border-t pt-4">
            <dt className="font-semibold">{info.label}</dt><dd>{info.values.map((v,j)=><p key={j}>{v}</p>)}</dd>
          </dl>)}
        </div>
      </div>
    </div>
  );
}
