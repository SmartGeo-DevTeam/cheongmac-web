'use client';
import { createContext, useContext, type ReactNode } from 'react';
import type { NavigationItem } from '@/app/_types/site/navigation';
const NavigationContext = createContext<NavigationItem[] | null>(null);
export function NavigationProvider({ navigation, children }: { navigation: NavigationItem[]; children: ReactNode }) {
  return <NavigationContext.Provider value={navigation}>{children}</NavigationContext.Provider>;
}
export function useSiteNavigation() {
  const navigation = useContext(NavigationContext);
  if (navigation === null) throw new Error('NavigationProvider is missing');
  return navigation;
}
