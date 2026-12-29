'use client';

import { openMacGptSearch } from '@/app/_components/site/mac-gpt-search';
import { useViewport } from '@/app/_providers/viewport-provider';
import type { CoverPopup, CoverSlide } from '@/app/_types/home/hero';
import { AnimatePresence, motion } from 'framer-motion';
import Image from 'next/image';
import Link from 'next/link';
import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import type { Swiper as SwiperType } from 'swiper';
import 'swiper/css';
import 'swiper/css/pagination';
import { Autoplay, Pagination } from 'swiper/modules';
import { Swiper, SwiperSlide } from 'swiper/react';

const HOME_POPUP_HIDE_KEY = 'home-cover-popups-hidden';

const MOBILE_CARD_GAP = 16;
const MOBILE_STACK_OFFSET = 14;
const MOBILE_STACK_SCALE_STEP = 0.07;
const MOBILE_POPUP_COUNTDOWN_SECONDS = 3;
const MOBILE_STACK_BOTTOM_OFFSET = 8;

const mobileStackTransition = {
  type: 'spring',
  stiffness: 170,
  damping: 24,
  mass: 0.9,
} as const;

function getLocalDateKey() {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const date = String(now.getDate()).padStart(2, '0');

  return `${year}-${month}-${date}`;
}

function getOrderedPopups(
  popups: CoverPopup[],
  dismissedIds: string[],
  mode: 'desktop' | 'mobile',
) {
  const dismissedSet = new Set(dismissedIds);
  const orderKey = mode === 'desktop' ? 'desktopOrder' : 'mobileOrder';

  return [...popups]
    .filter((popup) => !dismissedSet.has(popup.id))
    .sort((a, b) => a[orderKey] - b[orderKey])
    .slice(0, 3);
}

function PopupCard({
  popup,
  variant,
  onClose,
}: {
  popup: CoverPopup;
  variant: 'desktop' | 'mobile';
  onClose: () => void;
}) {
  return (
    <Link
      target="_blank"
      href={popup.linkUrl}
      rel="noopener noreferrer"
      style={{ backgroundColor: popup.backgroundColor }}
      className={[
        'relative pl-3.5 pr-8.5 py-3.5 rounded-[20px] flex items-center gap-5',
        'xl:pl-5 xl:pr-16 xl:py-5 xl:gap-8',
      ].join(' ')}
    >
      <span
        className="text-5xl
      xl:text-6xl"
      >
        {popup.icon}
      </span>

      <div
        className="space-y-1 text-white
      xl:space-y-1.25"
      >
        <p
          className={`font-bold text-xl
        xl:text-2xl`}
        >
          {popup.title}
        </p>
        <div
          className={`font-medium text-xs
        xl:text-lg`}
        >
          {popup.lines.map((line) => (
            <p key={line}>{line}</p>
          ))}
        </div>
      </div>

      <button
        type="button"
        aria-label={`${popup.title} 닫기`}
        onClick={(event) => {
          event.preventDefault();
          event.stopPropagation();
          onClose();
        }}
        className="absolute right-3.5 top-3.5 w-10 h-10 text-3xl text-white"
      >
        ×
      </button>
    </Link>
  );
}

function HomeCoverPopups({
  popups,
  isMobile,
  onMobilePopupsClosed,
}: {
  popups: CoverPopup[];
  isMobile: boolean;
  onMobilePopupsClosed: () => void;
}) {
  const mobileLayerRef = useRef<HTMLDivElement | null>(null);
  const mobileCardRefs = useRef<Record<string, HTMLDivElement | null>>({});
  const hasStartedMobileTimerRef = useRef(false);
  const hasPreparedInitialMobileLayoutRef = useRef(false);

  const [dismissedIds, setDismissedIds] = useState<string[]>([]);
  const [isStacked, setIsStacked] = useState(false);
  const [countdown, setCountdown] = useState(MOBILE_POPUP_COUNTDOWN_SECONDS);
  const [mobileLayerHeight, setMobileLayerHeight] = useState(0);
  const [mobileCardHeights, setMobileCardHeights] = useState<
    Record<string, number>
  >({});
  const [isInitialMobileLayoutReady, setIsInitialMobileLayoutReady] =
    useState(false);

  const desktopPopups = useMemo(
    () => getOrderedPopups(popups, dismissedIds, 'desktop'),
    [popups, dismissedIds],
  );

  const mobilePopups = useMemo(
    () => getOrderedPopups(popups, dismissedIds, 'mobile'),
    [popups, dismissedIds],
  );

  useEffect(() => {
    if (!isMobile || mobilePopups.length > 0) return;

    onMobilePopupsClosed();
  }, [isMobile, mobilePopups.length, onMobilePopupsClosed]);

  const getMobileCardHeight = (id: string) => mobileCardHeights[id] ?? 0;

  const mobileExpandedHeight = mobilePopups.reduce(
    (total, popup, index) =>
      total + getMobileCardHeight(popup.id) + (index > 0 ? MOBILE_CARD_GAP : 0),
    0,
  );

  const mobileStackedHeight = mobilePopups.reduce(
    (maxHeight, popup, index) =>
      Math.max(
        maxHeight,
        getMobileCardHeight(popup.id) + index * MOBILE_STACK_OFFSET,
      ),
    0,
  );

  const mobileCenteredY = -mobileExpandedHeight / 2;

  const mobileStackedY =
    mobileLayerHeight > 0
      ? mobileLayerHeight / 2 - MOBILE_STACK_BOTTOM_OFFSET - mobileStackedHeight
      : mobileCenteredY;

  useEffect(() => {
    const hiddenDate = window.localStorage.getItem(HOME_POPUP_HIDE_KEY);

    if (hiddenDate === getLocalDateKey()) {
      setDismissedIds(popups.map((popup) => popup.id));
    }
  }, [popups]);

  useEffect(() => {
    if (
      !isMobile ||
      mobilePopups.length === 0 ||
      !isInitialMobileLayoutReady ||
      isStacked
    ) {
      hasStartedMobileTimerRef.current = false;
      setCountdown(MOBILE_POPUP_COUNTDOWN_SECONDS);
      return;
    }

    if (hasStartedMobileTimerRef.current) {
      return;
    }

    hasStartedMobileTimerRef.current = true;

    setCountdown(MOBILE_POPUP_COUNTDOWN_SECONDS);

    const countdownTimer = window.setInterval(() => {
      setCountdown((prev) => {
        if (prev <= 1) return 1;

        return prev - 1;
      });
    }, 1000);

    const closeTimer = window.setTimeout(() => {
      setIsStacked(true);
      onMobilePopupsClosed();
    }, MOBILE_POPUP_COUNTDOWN_SECONDS * 1000);

    return () => {
      hasStartedMobileTimerRef.current = false;
      window.clearInterval(countdownTimer);
      window.clearTimeout(closeTimer);
    };
  }, [
    isMobile,
    mobilePopups.length,
    isInitialMobileLayoutReady,
    isStacked,
    onMobilePopupsClosed,
  ]);

  useEffect(() => {
    const node = mobileLayerRef.current;

    if (!node) return;

    const updateHeight = () => {
      setMobileLayerHeight(node.getBoundingClientRect().height);
    };

    updateHeight();

    const resizeObserver = new ResizeObserver(updateHeight);
    resizeObserver.observe(node);

    window.addEventListener('resize', updateHeight);

    return () => {
      resizeObserver.disconnect();
      window.removeEventListener('resize', updateHeight);
    };
  }, []);

  useLayoutEffect(() => {
    if (!isMobile || mobilePopups.length === 0) {
      hasPreparedInitialMobileLayoutRef.current = false;
      setIsInitialMobileLayoutReady(false);
      return;
    }

    let frameId = 0;
    let readyFrameId = 0;

    const measureCardHeights = () => {
      const nextHeights = mobilePopups.reduce<Record<string, number>>(
        (acc, popup) => {
          acc[popup.id] = mobileCardRefs.current[popup.id]?.offsetHeight ?? 0;
          return acc;
        },
        {},
      );

      const hasMeasuredAllCards = mobilePopups.every(
        (popup) => nextHeights[popup.id] > 0,
      );

      setMobileCardHeights((prev) => {
        const hasChanged = mobilePopups.some(
          (popup) => prev[popup.id] !== nextHeights[popup.id],
        );

        return hasChanged ? nextHeights : prev;
      });

      if (hasMeasuredAllCards && !hasPreparedInitialMobileLayoutRef.current) {
        hasPreparedInitialMobileLayoutRef.current = true;

        readyFrameId = window.requestAnimationFrame(() => {
          setIsInitialMobileLayoutReady(true);
        });
      }
    };

    measureCardHeights();

    const resizeObserver = new ResizeObserver(() => {
      window.cancelAnimationFrame(frameId);
      frameId = window.requestAnimationFrame(measureCardHeights);
    });

    mobilePopups.forEach((popup) => {
      const node = mobileCardRefs.current[popup.id];

      if (node) {
        resizeObserver.observe(node);
      }
    });

    window.addEventListener('resize', measureCardHeights);

    return () => {
      // React Strict Mode(dev)에서는 layout effect가 setup → cleanup → setup 순서로
      // 한 번 더 실행될 수 있습니다. 첫 setup에서 예약한 readyFrame을 cleanup이
      // 취소하므로, 준비 완료 여부 ref도 반드시 함께 되돌려야 다음 setup에서
      // 다시 isInitialMobileLayoutReady를 활성화할 수 있습니다.
      hasPreparedInitialMobileLayoutRef.current = false;

      window.cancelAnimationFrame(frameId);
      window.cancelAnimationFrame(readyFrameId);
      resizeObserver.disconnect();
      window.removeEventListener('resize', measureCardHeights);
    };
  }, [isMobile, mobilePopups]);

  const handleClose = (id: string) => {
    setDismissedIds((prev) => (prev.includes(id) ? prev : [...prev, id]));
  };

  const handleCloseMobilePopups = () => {
    setIsStacked(true);
    onMobilePopupsClosed();
  };

  const handleHideToday = () => {
    window.localStorage.setItem(HOME_POPUP_HIDE_KEY, getLocalDateKey());
    setDismissedIds(popups.map((popup) => popup.id));
  };

  if (desktopPopups.length === 0 && mobilePopups.length === 0) {
    return null;
  }

  return (
    <>
      {/* Desktop popup layer */}
      {desktopPopups.length > 0 && (
        <div
          className={`hidden
          absolute inset-x-0 bottom-36 px-5 pointer-events-none  z-20  justify-center xl:flex`}
        >
          <motion.div className="w-full flex justify-center gap-4">
            <AnimatePresence initial={false}>
              {desktopPopups.map((popup) => (
                <motion.div
                  key={popup.id}
                  layout
                  initial={{ opacity: 0, y: 28, scale: 0.96 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: 24, scale: 0.92 }}
                  transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
                  className="pointer-events-auto"
                >
                  <PopupCard
                    popup={popup}
                    variant="desktop"
                    onClose={() => handleClose(popup.id)}
                  />
                </motion.div>
              ))}
            </AnimatePresence>
          </motion.div>
        </div>
      )}

      {/* Mobile dimmed backdrop */}
      <AnimatePresence>
        {isMobile && mobilePopups.length > 0 && !isStacked && (
          <motion.div
            key="mobile-popup-backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.25, ease: 'easeOut' }}
            className="absolute inset-0 left-1/2 -translate-x-1/2 w-[calc(100vw-var(--spacing)-var(--spacing)-var(--spacing)-var(--spacing))] rounded-[20px] bg-black/50 z-20
            xl:hidden"
          />
        )}
      </AnimatePresence>

      {/* Mobile popup layer */}
      {mobilePopups.length > 0 && (
        <div
          ref={mobileLayerRef}
          className="pointer-events-none absolute inset-0 z-30 xl:hidden"
        >
          <div className="absolute left-1/2 top-1/2 w-[calc(100vw-var(--spacing)-var(--spacing)-var(--spacing)-var(--spacing)-var(--spacing)-var(--spacing)-var(--spacing)-var(--spacing)-var(--spacing)-var(--spacing))] -translate-x-1/2">
            <motion.div
              initial={false}
              animate={{
                y: isStacked ? mobileStackedY : mobileCenteredY,
                opacity: isInitialMobileLayoutReady ? 1 : 0,
              }}
              transition={{
                y: isInitialMobileLayoutReady
                  ? mobileStackTransition
                  : { duration: 0 },
                opacity: {
                  duration: 0.25,
                  ease: 'easeOut',
                },
              }}
              className="pointer-events-auto relative overflow-visible"
            >
              <AnimatePresence initial={false}>
                {mobilePopups.map((popup, index) => {
                  const expandedY = mobilePopups
                    .slice(0, index)
                    .reduce(
                      (total, prevPopup) =>
                        total +
                        getMobileCardHeight(prevPopup.id) +
                        MOBILE_CARD_GAP,
                      0,
                    );

                  const stackedY = index * MOBILE_STACK_OFFSET;

                  const stackedScale = 1 - index * MOBILE_STACK_SCALE_STEP;
                  const stackedOpacity = 1 - index * 0.08;

                  return (
                    <motion.div
                      key={popup.id}
                      ref={(node) => {
                        mobileCardRefs.current[popup.id] = node;
                      }}
                      initial={false}
                      animate={{
                        y: isStacked ? stackedY : expandedY,
                        scale: isStacked ? stackedScale : 1,
                        opacity: isStacked ? stackedOpacity : 1,
                      }}
                      exit={{
                        opacity: 0,
                        x: 32,
                        scale: 0.94,
                      }}
                      transition={
                        isInitialMobileLayoutReady
                          ? mobileStackTransition
                          : { duration: 0 }
                      }
                      style={{
                        zIndex: mobilePopups.length - index,
                        transformOrigin: 'center top',
                      }}
                      className="absolute inset-x-0 top-0 will-change-[transform,opacity]"
                    >
                      <PopupCard
                        popup={popup}
                        variant="mobile"
                        onClose={() => handleClose(popup.id)}
                      />
                    </motion.div>
                  );
                })}
              </AnimatePresence>

              <AnimatePresence initial={false}>
                {!isStacked && (
                  <motion.div
                    key="mobile-popup-countdown-area"
                    initial={false}
                    animate={{
                      opacity: 1,
                      y: 0,
                    }}
                    exit={{
                      opacity: 0,
                      y: 8,
                    }}
                    transition={{
                      duration: 0.25,
                      ease: 'easeOut',
                    }}
                    className="absolute inset-x-0 flex flex-col items-center gap-3 text-white"
                    style={{
                      top: mobileExpandedHeight + 20,
                    }}
                  >
                    <p className="text-[15px] font-medium text-white/80">
                      {countdown}초 후 팝업이 닫힙니다.
                    </p>

                    <div className="flex items-center justify-center gap-2">
                      <button
                        type="button"
                        onClick={handleCloseMobilePopups}
                        className="rounded-full bg-white px-4 py-2 text-[14px] font-bold text-neutral-900"
                      >
                        바로 닫기
                      </button>

                      <button
                        type="button"
                        onClick={handleHideToday}
                        className="rounded-full bg-white/15 px-4 py-2 text-[14px] font-semibold text-white backdrop-blur-sm"
                      >
                        오늘 하루 보지 않기
                      </button>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </motion.div>
          </div>
        </div>
      )}
    </>
  );
}

export default function HomeHero({
  popups,
  slides,
}: {
  popups: CoverPopup[];
  slides: CoverSlide[];
}) {
  const { isMobile } = useViewport();

  const swiperRef = useRef<SwiperType | null>(null);
  const [canStartSwiperAutoplay, setCanStartSwiperAutoplay] = useState(false);

  const [initialCoverHeight, setInitialCoverHeight] = useState<number | null>(
    null,
  );

  const handleMobilePopupsClosed = useCallback(() => {
    setCanStartSwiperAutoplay(true);
  }, []);

  useLayoutEffect(() => {
    const initialViewportHeight = window.innerHeight;

    setInitialCoverHeight(Math.round(initialViewportHeight * 0.78));
  }, []);

  useEffect(() => {
    if (!isMobile) {
      setCanStartSwiperAutoplay(true);
      return;
    }

    setCanStartSwiperAutoplay(popups.length === 0);
  }, [isMobile, popups.length]);

  useEffect(() => {
    const swiper = swiperRef.current;

    if (!swiper?.autoplay || slides.length < 2) return;

    if (canStartSwiperAutoplay) {
      swiper.autoplay.start();
      return;
    }

    swiper.autoplay.stop();
  }, [canStartSwiperAutoplay, slides.length]);

  return (
    <section
      className="relative overflow-hidden px-2 xl:px-0"
      style={{
        height:
          initialCoverHeight === null ? '78vh' : `${initialCoverHeight}px`,
      }}
    >
      {slides.length > 0 ? (
        <Swiper
          modules={[Autoplay, Pagination]}
          spaceBetween={isMobile ? 8 : 0}
          slidesPerView={1}
          loop={slides.length > 1}
          pagination={{
            clickable: true,
            enabled: slides.length > 1,
          }}
          autoplay={
            slides.length > 1
              ? {
                  delay: 5000,
                  disableOnInteraction: false,
                }
              : false
          }
          onSwiper={(swiper) => {
            swiperRef.current = swiper;

            if (isMobile) {
              swiper.autoplay.stop();
            }
          }}
          className="h-full w-full
        [&_.swiper-pagination]:absolute!
        [&_.swiper-pagination]:bottom-15!
        [&_.swiper-pagination]:top-auto!
        [&_.swiper-pagination]:z-10!
        [&_.swiper-pagination-bullet]:bg-white!
        [&_.swiper-pagination-bullet]:opacity-40!
        [&_.swiper-pagination-bullet-active]:opacity-100!
        [&_.swiper-pagination-bullet]:mx-1.5!
        [&_.swiper-pagination-bullet]:w-3!
        [&_.swiper-pagination-bullet]:h-3!
        "
        >
          {slides.map((slide, index) => {
            const macgpt = slide.actionType === 'macgpt';
            return (
              <SwiperSlide key={slide.id}>
                <div
                  className={`relative px-5 pb-[5%] flex h-full w-full flex-col items-center justify-center rounded-[20px] isolate overflow-hidden bg-[#192742] xl:rounded-none ${macgpt ? 'xl:pb-[6%]' : 'xl:pb-[3%]'}`}
                >
                  <picture
                    className="pointer-events-none absolute inset-0 -z-10"
                    aria-hidden="true"
                  >
                    <source
                      media="(min-width: 1280px)"
                      srcSet={slide.desktopUrl}
                    />
                    {/* Already optimized WebP; keep the publication-aware resource URL. */}
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={slide.mobileUrl}
                      alt=""
                      className="size-full object-cover object-center"
                      loading="eager"
                      fetchPriority={index === 0 ? 'high' : 'low'}
                      decoding="async"
                    />
                  </picture>
                  <div
                    className={`flex flex-col items-center text-4xl leading-[125%] text-white [text-shadow:0_1px_5px_rgba(25,39,66,0.6)] xl:flex-row xl:gap-1.75 xl:text-6xl ${macgpt ? 'order-1 xl:order-2 xl:mt-14' : ''}`}
                  >
                    <p>{slide.title}</p>
                    <p className="font-extrabold">{slide.titleHighlight}</p>
                  </div>
                  <div
                    className={`mt-5 flex flex-col items-center leading-[150%] break-keep text-center text-[15px] text-white [text-shadow:0_1px_5px_rgba(25,39,66,0.6)] xl:text-2xl ${macgpt ? 'order-2 xl:order-3 xl:gap-1' : ''}`}
                  >
                    {slide.lines.map((line, index) => (
                      <p key={index}>{line}</p>
                    ))}
                  </div>
                  {macgpt ? (
                    <button
                      type="button"
                      onClick={() => openMacGptSearch()}
                      className="order-3 mt-5 px-3 py-[4.5px] flex items-center gap-1.5 rounded-full bg-white border border-white font-semibold text-[15px] text-black shadow-[0_0_20px_2px_#FF7740] xl:order-1 xl:mt-0 xl:text-lg"
                    >
                      <Image
                        src="/assets/effects/sparkle.gif"
                        alt="sparkle"
                        width={22}
                        height={22}
                        unoptimized
                      />
                      <span>{slide.actionLabel}</span>
                    </button>
                  ) : (
                    <Link
                      target="_blank"
                      rel="noopener noreferrer"
                      href={slide.linkUrl}
                      className="mt-3 rounded-full border border-white px-4 py-1 text-[15px] text-white [text-shadow:0_1px_5px_rgba(25,39,66,0.6)] xl:mt-6 xl:text-lg"
                    >
                      {slide.actionLabel}
                    </Link>
                  )}
                </div>
              </SwiperSlide>
            );
          })}
        </Swiper>
      ) : (
        <div className="h-full w-full rounded-[20px] bg-[#192742] xl:rounded-none" />
      )}

      {popups.length > 0 && <HomeCoverPopups
        popups={popups}
        isMobile={isMobile}
        onMobilePopupsClosed={handleMobilePopupsClosed}
      />}
    </section>
  );
}
