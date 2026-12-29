'use client';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/app/_components/shadcn/tabs';
import { Toaster } from '@/app/_components/shadcn/sonner';
import type { DoctorLookup } from '@/app/_types/admin/doctor-lookup';
import type { Doctor } from '@/app/_types/admin/doctor';
import CareerItems from '../career-items/section';
import type { ManagedCareerItem } from '@/app/_types/admin/career-item';

import type { ManagedPresentation, RelatedDoctor } from '@/app/_types/clinic/presentation';
import DoctorTable from './doctor-table';
import LookupTable from './lookup-table';
export default function DoctorSection({
  directory,
  presentations,
  positions,
  qualifications,
  doctors,
  specialties,
  careers,
  initialTab = 'doctors',
}: {
  directory: RelatedDoctor[];
  presentations: ManagedPresentation[];
  careers: ManagedCareerItem[];
  initialTab?: string;
  positions: DoctorLookup[];
  qualifications: DoctorLookup[];
  doctors: Doctor[];
  specialties: import('@/app/_types/admin/doctor-relations').SpecialtyOption[];
}) {
  return (
    <section className="min-w-0 space-y-4">
      <Toaster />
      <h1 className="text-2xl font-semibold">의료진</h1>
      <Tabs defaultValue={initialTab}>
        <TabsList className="max-w-full h-auto! flex-wrap">
          <TabsTrigger value="doctors">의료진 목록</TabsTrigger>
          <TabsTrigger value="position">직책</TabsTrigger>
          <TabsTrigger value="qualification">전문의 자격</TabsTrigger>
          <TabsTrigger value="career">약력</TabsTrigger>
        </TabsList>
        <TabsContent value="doctors">
          <DoctorTable
            presentations={presentations}
            rows={doctors}
            positions={positions}
            qualifications={qualifications}
            specialties={specialties}
          />
        </TabsContent>
        <TabsContent value="position">
          <LookupTable directory={directory} kind="position" rows={positions} />
        </TabsContent>
        <TabsContent value="qualification">
          <LookupTable directory={directory} kind="qualification" rows={qualifications} />
        </TabsContent>
        <TabsContent value="career">
          <CareerItems rows={careers} doctors={directory} />
        </TabsContent>
      </Tabs>
    </section>
  );
}
