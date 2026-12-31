import Inner from '@/app/_components/common/inner';
import {feeList} from '@/app/_lib/admin/common/catalog/queries.server';
import NonCoveredFeeTable from './fee-table';

export default async function NonCoveredFeesContent() {
  const nonCoveredFeeGroups=await feeList();
  return (
    <section
      id="non-covered-fees-content"
      className="mt-10
      xl:mt-15"
    >
      <Inner>
        <div className="break-keep text-center">
          <p
            className="text-[15px] text-gray-900
          xl:text-pc-body-2"
          >
            의료법 제 45조 제1항 및 제2항과 동법 시행규칙 제42조의 제1항 및
            제2항에 의하여 비급여 진료비용을 고지합니다.
            <br className="hidden xl:block" />
            고지된 금액은 1회 기준이며, 진료 범위 및 약제 포함 여부에 따라
            달라질 수 있습니다.
          </p>
          <p
            className="mt-5 font-semibold text-[14px] text-gray-500
            xl:text-[16px]"
          >
            ※ 초음파 검사료 항목은 급여 인정기준 외 실시한 경우 비급여로
            적용됩니다.
          </p>
        </div>
      </Inner>

      <div
        className="mt-10
        xl:mx-auto xl:max-w-7xl xl:w-full"
      >
        <NonCoveredFeeTable groups={nonCoveredFeeGroups} />
      </div>
    </section>
  );
}
