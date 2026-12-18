import type { NonCoveredFeeGroup } from '@/app/_types/non-covered-fees/fee';

const columns = [
  { key: 'category', label: '중분류' },
  { key: 'subcategory', label: '소분류' },
  { key: 'code', label: '코드' },
  { key: 'name', label: '명칭' },
  { key: 'classification', label: '구분' },
  { key: 'price', label: '비용' },
  { key: 'materialIncluded', label: '치료재료대' },
  { key: 'medicationIncluded', label: '약제비' },
  { key: 'note', label: '특이사항' },
  { key: 'updatedAt', label: '최종변경일' },
] as const;

export default function NonCoveredFeeTable({
  groups,
}: {
  groups: NonCoveredFeeGroup[];
}) {
  return (
    <div
      role="region"
      aria-label="비급여진료비 표 (좌우 스크롤 가능)"
      tabIndex={0}
      className="w-full px-5 overflow-x-auto"
    >
      <table
        className="table-fixed border-collapse whitespace-nowrap break-keep
        [&_th]:p-2 [&_th]:font-semibold [&_th]:text-[15px] [&_th]:leading-[130%]
        [&_thead_th]:bg-brand [&_thead_th]:text-white
        [&_td]:px-2 [&_td]:py-3 [&_td]:text-[14px] [&_td]:leading-[130%] [&_td]:text-center
        [&_tr]:border-b [&_tr]:border-[#999999]
        xl:w-full xl:whitespace-normal
        "
      >
        <caption className="sr-only">
          비급여진료비 항목별 비용 (단위: 천원)
        </caption>
        <colgroup>
          {columns.map((column) => (
            <col key={column.key} />
          ))}
        </colgroup>
        <thead>
          <tr>
            {columns.map((column) => (
              <th key={column.key} scope="col">
                {column.label}
                {column.key === 'price' && (
                  <span className="block text-[11px] font-normal">
                    (단위: 천원)
                  </span>
                )}
                {(column.key === 'materialIncluded' ||
                  column.key === 'medicationIncluded') && (
                  <span className="block">포함여부</span>
                )}
              </th>
            ))}
          </tr>
        </thead>
        {groups.map((group) => (
          <tbody key={group.id}>
            {group.title && (
              <tr>
                <th
                  scope="rowgroup"
                  colSpan={columns.length}
                  className="bg-subtle"
                >
                  {group.title}
                </th>
              </tr>
            )}
            {group.rows.map((row, index) => (
              <tr key={`${group.id}-${row.code}-${index}`} className="h-10">
                {columns.map(({ key }) => (
                  <td
                    key={key}
                    className={
                      key === 'note'
                        ? 'text-[11px] break-keep'
                        : key === 'code' ||
                            key === 'price' ||
                            key === 'updatedAt'
                          ? 'whitespace-nowrap tabular-nums'
                          : 'wrap-break-word'
                    }
                  >
                    {row[key]}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        ))}
      </table>
    </div>
  );
}
