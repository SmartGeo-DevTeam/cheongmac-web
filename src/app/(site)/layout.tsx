import { signedIn } from '@/app/_lib/auth/member.server';
import { Toaster } from '@/app/_components/shadcn/sonner';
import { getSiteNavigation } from '@/app/_lib/navigation/navigation.server';
import { NavigationProvider } from '@/app/_providers/navigation-provider';
import SiteFooter from '@/app/_components/site/footer/section';
import SiteHeader from '@/app/_components/site/header';
import MacGptSearchLayer from '@/app/_components/site/mac-gpt-search';
import { ScrollDirectionProvider } from '@/app/_providers/scroll-direction-provider';
import { ViewportProvider } from '@/app/_providers/viewport-provider';
import Spacer from '@/app/_components/common/spacer';
// import QuickReservationForm from '@/app/_components/site/quick-reservation-form';

export default async function SiteLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  const [navigation, member] = await Promise.all([getSiteNavigation(), signedIn()]);
  return (
    <NavigationProvider navigation={navigation}>
    <ViewportProvider>
      <ScrollDirectionProvider>
        <SiteHeader member={member} />
        <Spacer type="mobile-content-header" />
        {/* <QuickReservationForm /> */}
      </ScrollDirectionProvider>
      <MacGptSearchLayer />
      <main>{children}</main>
      <SiteFooter />
      <Toaster style={{ "--normal-bg": "#fff", "--normal-text": "#171717", "--normal-border": "#e5e5e5", "--border-radius": "8px" } as React.CSSProperties} />
    </ViewportProvider>
    </NavigationProvider>
  );
}
