'use client';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/app/_components/shadcn/tabs';
import { Toaster } from '@/app/_components/shadcn/sonner';
import type { ReactNode } from 'react';
export default function ActivitySection({
  initialTab,
  history,
  types,
  places,
}: {
  initialTab: string;
  history: ReactNode;
  types: ReactNode;
  places: ReactNode;
}) {
  return (
    <section className="min-w-0 space-y-4">
      <Toaster />
      <h1 className="text-2xl font-semibold">학술·외부 활동</h1>
      <Tabs defaultValue={initialTab}>
        <TabsList aria-label="학술·외부 활동" className="max-w-full h-auto! flex-wrap">
          <TabsTrigger value="history">활동 이력</TabsTrigger>
          <TabsTrigger value="types">활동 유형</TabsTrigger>
          <TabsTrigger value="places">활동 장소</TabsTrigger>
        </TabsList>
        <TabsContent value="history">{history}</TabsContent>
        <TabsContent value="types">{types}</TabsContent>
        <TabsContent value="places">{places}</TabsContent>
      </Tabs>
    </section>
  );
}
