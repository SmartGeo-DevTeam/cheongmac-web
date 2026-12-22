export type CoverPopup = { id: string; title: string; lines: string[]; backgroundColor: string; icon: string; desktopOrder: number; mobileOrder: number; linkUrl: string };
export type CoverSlide = { id: string; title: string; titleHighlight: string; lines: string[]; desktopUrl: string; mobileUrl: string; actionType: 'macgpt' | 'link'; actionLabel: string; linkUrl: string };
