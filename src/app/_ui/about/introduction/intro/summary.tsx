import {hospital} from '@/app/_lib/hospital/queries.server';
import {fullAddress} from '@/app/_lib/hospital/model';
import Inner from '@/app/_components/common/inner';
import Image from 'next/image';

export default async function IntroductionIntroSummary() {
  const h=await hospital();
  return (
    <section id="about-introduction-summary">
      <div
        className="mt-15
        xl:mt-30"
      >
        <Inner>
          <h2
            className="text-mo-title-1
          xl:text-center xl:text-pc-title-1"
          >
            {h.name} 개요
          </h2>
          <div
            className="mt-5 grid grid-cols-1
          xl:mt-12 xl:grid-cols-[4.5fr_5.5fr] xl:gap-21.5"
          >
            <div
              className="relative min-w-0 w-full aspect-600/337 rounded-lg overflow-clip
            xl:rounded-xl
            "
            >
              <Image
                src={`/introduction/intro/summary.png`}
                alt="summary"
                fill
              />
            </div>

            <table
              className="mt-5 min-w-0 w-full table-fixed border-collapse border-y-[1.5px] border-y-gray-900 text-left text-mo-body-2
            xl:m-0 xl:text-pc-body-2"
            >
              <colgroup>
                <col
                  className="w-1/3
                xl:w-35"
                />
                <col
                  className="w-2/3
                xl:w-auto"
                />
              </colgroup>

              <thead className="bg-bg-subtle">
                <tr className="border-y border-strong">
                  <th
                    className="border-r border-strong px-4 py-2
                  xl:px-5 xl:py-3"
                  >
                    구분
                  </th>
                  <th
                    className="px-4 py-2
                  xl:px-5 xl:py-3"
                  >
                    내용
                  </th>
                </tr>
              </thead>

              <tbody className="[&_tr]:border-b [&_tr]:border-strong">
                <tr>
                  <th
                    className="border-r border-strong px-4 py-3 align-top
                  xl:px-5 xl:py-3"
                  >
                    개원
                  </th>
                  <td
                    className="break-keep px-4 py-3 align-top
                  xl:px-5 xl:py-3"
                  ><span className="whitespace-pre-line">{h.opened}</span></td>
                </tr>

                <tr>
                  <th
                    className="border-r border-strong px-4 py-3 align-top
                  xl:px-5 xl:py-3"
                  >
                    진료과
                  </th>
                  <td
                    className="break-keep px-4 py-3 align-top
                  xl:px-5 xl:py-3"
                  ><span className="whitespace-pre-line">{h.departments}</span></td>
                </tr>

                <tr>
                  <th
                    className="border-r border-strong px-4 py-3 align-top
                  xl:px-5 xl:py-3"
                  >
                    전문진료 영역
                  </th>
                  <td
                    className="break-keep px-4 py-3 align-top
                  xl:px-5 xl:py-3"
                  ><span className="whitespace-pre-line">{h.specialty}</span></td>
                </tr>

                <tr>
                  <th
                    className="border-r border-strong px-4 py-3 align-top
                  xl:px-5 xl:py-3"
                  >
                    주소
                  </th>
                  <td
                    className="break-keep px-4 py-3 align-top
                  xl:px-5 xl:py-3"
                  >{fullAddress(h)}</td>
                </tr>

                <tr>
                  <th
                    className="border-r border-strong px-4 py-3 align-top
                  xl:px-5 xl:py-3"
                  >
                    규모
                  </th>
                  <td
                    className="break-keep px-4 py-3 align-top
                  xl:px-5 xl:py-3"
                  ><span className="whitespace-pre-line">{h.scale}</span></td>
                </tr>

                <tr>
                  <th
                    className="border-r border-strong px-4 py-3 align-top
                  xl:px-5 xl:py-3"
                  >
                    대표전화
                  </th>
                  <td
                    className="break-keep px-4 py-3 align-top
                  xl:px-5 xl:py-3"
                  ><a href={'tel:'+h.phone.replace(/[^+0-9]/g,'')}>{h.phone}</a><br />(FAX {h.fax})</td>
                </tr>

                <tr>
                  <th
                    className="border-r border-strong px-4 py-3 align-top
                  xl:px-5 xl:py-3"
                  >
                    진료시간
                  </th>
                  <td
                    className="break-keep px-4 py-3 align-top
                  xl:px-5 xl:py-3"
                  >평일 {h.weekday}<br />(점심시간 {h.lunch})<br />토요일 {h.saturday}<br />{h.closed}</td>
                </tr>
              </tbody>
            </table>
          </div>
        </Inner>
      </div>
    </section>
  );
}
