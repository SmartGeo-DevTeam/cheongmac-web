'use client';
import { createContext, useContext, useMemo, type ReactNode } from 'react';
import type { NavigationItem } from '@/app/_types/site/navigation';
import { medicalFields } from '@/app/_lib/navigation/medical-fields';
const NavigationContext = createContext<NavigationItem[] | null>(null);
export function NavigationProvider({ navigation, children }: { navigation: NavigationItem[]; children: ReactNode }) {
  return <NavigationContext.Provider value={navigation}>{children}</NavigationContext.Provider>;
}
export function useSiteNavigation() {
  const navigation = useContext(NavigationContext);
  if (navigation === null) throw new Error('NavigationProvider is missing');
  return navigation;
}

export function useMedicalFields() {
  const navigation = useSiteNavigation();
  return useMemo(() => medicalFields(navigation), [navigation]);
}
