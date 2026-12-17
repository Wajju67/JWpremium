import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useStore } from '../context/StoreContext';
import type { HeroSlide } from '../types';

export const Hero: React.FC = () => {
  const { hero, jumpToCategory } = useStore();

  const slides: HeroSlide[] = useMemo(() => {
    if (Array.isArray(hero.banners) && hero.banners.length > 0) {
      return hero.banners;
    }
    return [
      {
        id: 'hero-1',
        eyebrow: hero.eyebrow,
        titleLine1: hero.titleLine1,
        titleLine2: hero.titleLine2,
        subtitle: hero.subtitle,
        image: hero.image,
        imageAlt: hero.imageAlt,
        primaryCtaLabel: hero.primaryCtaLabel,
        primaryCtaCategory: hero.primaryCtaCategory,
        secondaryCtaLabel: hero.secondaryCtaLabel,
        secondaryCtaCategory: hero.secondaryCtaCategory,
      },
    ];
  }, [hero]);

  const hasMultiple = slides.length > 1;

  // For endless forward/backward transitions, surround the real slides with trailing/leading clones:
  // [cloneLast, slide0, slide1, ..., slide(N-1), cloneFirst]
  const loopTrackItems = useMemo(() => {
    if (!hasMultiple) {
      return slides.map((slide, idx) => ({ slide, realIdx: idx, isClone: false, key: slide.id }));
    }
    const lastIdx = slides.length - 1;
    return [
      { slide: slides[lastIdx], realIdx: lastIdx, isClone: true, key: `${slides[lastIdx].id}-clone-prev` },
      ...slides.map((slide, idx) => ({
        slide,
        realIdx: idx,
        isClone: false,
        key: slide.id || `slide-${idx}`,
      })),
      { slide: slides[0], realIdx: 0, isClone: true, key: `${slides[0].id}-clone-next` },
    ];
  }, [slides, hasMultiple]);

  const trackRef = useRef<HTMLDivElement | null>(null);
  const activeIndexRef = useRef(0);
  const animatingRef = useRef(false);
  const settleTimerRef = useRef<number | null>(null);
  const scrollRafRef = useRef<number | null>(null);

  const [activeIndex, setActiveIndex] = useState(0);
  const [userPaused, setUserPaused] = useState(false);
  const [navHovered, setNavHovered] = useState(false);
  const [liveStatus, setLiveStatus] = useState('');

  const instantJumpToTrackPos = useCallback((trackPos: number) => {
    const track = trackRef.current;
    if (!track || track.clientWidth <= 0) return;
    track.style.scrollSnapType = 'none';
    track.style.scrollBehavior = 'auto';
    track.scrollLeft = trackPos * track.clientWidth;
    void track.offsetWidth;
    window.requestAnimationFrame(() => {
      if (!trackRef.current) return;
      trackRef.current.style.scrollSnapType = '';
      trackRef.current.style.scrollBehavior = '';
    });
  }, []);

  // Initialize starting position on slide 0 (track index 1 when looping) & handle slide count edits
  useEffect(() => {
    if (!hasMultiple) {
      activeIndexRef.current = 0;
      setActiveIndex(0);
      return;
    }
    const safeIdx = activeIndexRef.current >= slides.length ? 0 : activeIndexRef.current;
    activeIndexRef.current = safeIdx;
    setActiveIndex(safeIdx);
    instantJumpToTrackPos(safeIdx + 1);
  }, [hasMultiple, slides.length, instantJumpToTrackPos]);

  // Keep snapped position aligned cleanly on viewport resize
  useEffect(() => {
    if (!hasMultiple) return;
    const onResize = () => {
      instantJumpToTrackPos(activeIndexRef.current + 1);
    };
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, [hasMultiple, instantJumpToTrackPos]);

  // Wrap silently when scroll rests on a leading (0) or trailing (N+1) clone
  const settleTrackPosition = useCallback(() => {
    if (settleTimerRef.current !== null) {
      window.clearTimeout(settleTimerRef.current);
      settleTimerRef.current = null;
    }
    animatingRef.current = false;

    const track = trackRef.current;
    if (!hasMultiple || !track || track.clientWidth <= 0) return;

    const pos = Math.round(track.scrollLeft / track.clientWidth);
    if (pos <= 0) {
      const lastReal = slides.length - 1;
      activeIndexRef.current = lastReal;
      setActiveIndex(lastReal);
      instantJumpToTrackPos(slides.length);
    } else if (pos >= slides.length + 1) {
      activeIndexRef.current = 0;
      setActiveIndex(0);
      instantJumpToTrackPos(1);
    } else {
      const real = Math.max(0, Math.min(slides.length - 1, pos - 1));
      activeIndexRef.current = real;
      setActiveIndex(real);
    }
  }, [hasMultiple, slides.length, instantJumpToTrackPos]);

  const animateToTrackPos = useCallback(
    (targetTrackPos: number, realIdx: number, announce: boolean) => {
      const track = trackRef.current;
      activeIndexRef.current = realIdx;
      setActiveIndex(realIdx);
      if (announce) {
        setLiveStatus(`Slide ${realIdx + 1} of ${slides.length}: ${slides[realIdx]?.titleLine1 || ''}`);
      }
      if (!track || track.clientWidth <= 0) return;

      const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      if (reduced) {
        const finalRealPos = realIdx + 1;
        instantJumpToTrackPos(finalRealPos);
        return;
      }

      // If currently resting on a clone edge before next click, re-anchor silently first
      const currentPos = Math.round(track.scrollLeft / track.clientWidth);
      if (currentPos <= 0 || currentPos >= slides.length + 1) {
        instantJumpToTrackPos(realIdx + 1);
      }

      animatingRef.current = true;
      if (settleTimerRef.current !== null) {
        window.clearTimeout(settleTimerRef.current);
      }
      settleTimerRef.current = window.setTimeout(settleTrackPosition, 750);

      track.scrollTo({
        left: targetTrackPos * track.clientWidth,
        behavior: 'smooth',
      });
    },
    [slides, instantJumpToTrackPos, settleTrackPosition]
  );

  const stepSlide = useCallback(
    (delta: 1 | -1, announce = true) => {
      if (!hasMultiple) return;
      const currentReal = activeIndexRef.current;
      const nextReal = (currentReal + delta + slides.length) % slides.length;
      // Wrapping forward from last -> first animates to trailing clone (slides.length + 1)
      // Wrapping backward from first -> last animates to leading clone (0)
      const targetTrackPos =
        delta === 1 && currentReal === slides.length - 1
          ? slides.length + 1
          : delta === -1 && currentReal === 0
            ? 0
            : nextReal + 1;

      animateToTrackPos(targetTrackPos, nextReal, announce);
    },
    [hasMultiple, slides.length, animateToTrackPos]
  );

  const jumpToSlide = useCallback(
    (targetRealIdx: number) => {
      if (!hasMultiple) return;
      const clamped = ((targetRealIdx % slides.length) + slides.length) % slides.length;
      animateToTrackPos(clamped + 1, clamped, true);
    },
    [hasMultiple, slides.length, animateToTrackPos]
  );

  // Track manual touch/mouse scrolling + settle clone snaps
  const handleTrackScroll = () => {
    if (animatingRef.current) {
      if (settleTimerRef.current !== null) {
        window.clearTimeout(settleTimerRef.current);
      }
      settleTimerRef.current = window.setTimeout(settleTrackPosition, 160);
      return;
    }

    if (scrollRafRef.current !== null) return;
    scrollRafRef.current = window.requestAnimationFrame(() => {
      scrollRafRef.current = null;
      const track = trackRef.current;
      if (!track || track.clientWidth <= 0) return;
      const pos = Math.round(track.scrollLeft / track.clientWidth);
      const mappedReal =
        pos <= 0 ? slides.length - 1 : pos >= slides.length + 1 ? 0 : pos - 1;
      if (mappedReal !== activeIndexRef.current) {
        activeIndexRef.current = mappedReal;
        setActiveIndex(mappedReal);
      }
      if (settleTimerRef.current !== null) {
        window.clearTimeout(settleTimerRef.current);
      }
      settleTimerRef.current = window.setTimeout(settleTrackPosition, 160);
    });
  };

  useEffect(() => {
    const track = trackRef.current;
    if (!track || !hasMultiple) return;
    const onScrollEnd = () => settleTrackPosition();
    track.addEventListener('scrollend', onScrollEnd);
    return () => track.removeEventListener('scrollend', onScrollEnd);
  }, [hasMultiple, settleTrackPosition]);

  // Continuous forward loop slideshow
  useEffect(() => {
    if (!hasMultiple || userPaused || navHovered) return;
    const intervalSec =
      typeof hero.autoRotateSeconds === 'number' ? hero.autoRotateSeconds : 4;
    if (intervalSec <= 0) return;

    const timer = window.setInterval(() => {
      stepSlide(1, false);
    }, intervalSec * 1000);

    return () => window.clearInterval(timer);
  }, [hasMultiple, userPaused, navHovered, hero.autoRotateSeconds, stepSlide]);

  useEffect(() => {
    return () => {
      if (scrollRafRef.current !== null) window.cancelAnimationFrame(scrollRafRef.current);
      if (settleTimerRef.current !== null) window.clearTimeout(settleTimerRef.current);
    };
  }, []);

  const autoEnabled =
    hasMultiple && (typeof hero.autoRotateSeconds !== 'number' || hero.autoRotateSeconds > 0);

  return (
    <section
      className="hero-editorial"
      aria-roledescription={hasMultiple ? 'carousel' : undefined}
      aria-label={hasMultiple ? 'Featured atelier releases' : 'Featured atelier release'}
    >
      <div
        ref={trackRef}
        className={hasMultiple ? 'hero-carousel-track' : undefined}
        onScroll={hasMultiple ? handleTrackScroll : undefined}
        tabIndex={hasMultiple ? 0 : undefined}
        role={hasMultiple ? 'group' : undefined}
        aria-label={hasMultiple ? 'Hero banner slides' : undefined}
      >
        {loopTrackItems.map(({ slide, realIdx, isClone, key }) => (
          <div
            key={key}
            className="hero-slide"
            role={hasMultiple && !isClone ? 'group' : undefined}
            aria-roledescription={hasMultiple && !isClone ? 'slide' : undefined}
            aria-label={hasMultiple && !isClone ? `${realIdx + 1} of ${slides.length}` : undefined}
            aria-hidden={isClone ? true : undefined}
            {...(isClone ? ({ inert: '' } as Record<string, string>) : {})}
          >
            <div className="container hero-split">
              <div className="hero-copy-col">
                <div className="hero-copy-inner">
                  {slide.eyebrow ? <span className="kicker">{slide.eyebrow}</span> : null}
                  {realIdx === 0 && !isClone ? (
                    <h1 className="hero-serif-title">
                      {slide.titleLine1}
                      {slide.titleLine2 ? (
                        <>
                          <br />
                          <em>{slide.titleLine2}</em>
                        </>
                      ) : null}
                    </h1>
                  ) : (
                    <h2 className="hero-serif-title">
                      {slide.titleLine1}
                      {slide.titleLine2 ? (
                        <>
                          <br />
                          <em>{slide.titleLine2}</em>
                        </>
                      ) : null}
                    </h2>
                  )}
                  {slide.subtitle ? <p className="hero-editorial-sub">{slide.subtitle}</p> : null}

                  <div className="cta-row">
                    <button
                      type="button"
                      className="btn btn-primary"
                      onClick={() => jumpToCategory(slide.primaryCtaCategory)}
                    >
                      {slide.primaryCtaLabel || 'Shop Jackets'}
                    </button>
                    {slide.secondaryCtaLabel ? (
                      <button
                        type="button"
                        className="btn btn-outline"
                        onClick={() => jumpToCategory(slide.secondaryCtaCategory)}
                      >
                        {slide.secondaryCtaLabel}
                      </button>
                    ) : null}
                  </div>
                </div>

                <div className="hero-index-strip">
                  <button type="button" onClick={() => jumpToCategory('jackets')}>
                    <span className="hero-index-num">01</span>
                    <span>Tailored Jackets</span>
                  </button>
                  <button type="button" onClick={() => jumpToCategory('watches')}>
                    <span className="hero-index-num">02</span>
                    <span>Mechanical Watches</span>
                  </button>
                </div>
              </div>

              <div className="hero-frame-col">
                <div className="hero-frame">
                  <img
                    src={slide.image || 'images/jw-hero-banner.jpg'}
                    alt={isClone ? '' : slide.imageAlt || 'J&W outerwear and timepiece showcase'}
                    width={1600}
                    height={900}
                    fetchPriority={realIdx === 0 && !isClone ? 'high' : 'auto'}
                    loading="eager"
                  />
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>

      {hasMultiple ? (
        <>
          <div
            className="container hero-carousel-nav"
            onPointerEnter={() => setNavHovered(true)}
            onPointerLeave={() => setNavHovered(false)}
          >
            <button
              type="button"
              className="hero-nav-btn"
              aria-label="Previous hero banner"
              onClick={() => stepSlide(-1)}
            >
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" aria-hidden="true">
                <polyline points="15 18 9 12 15 6" />
              </svg>
            </button>

            <div className="hero-markers" role="group" aria-label="Choose hero banner slide">
              {slides.map((slide, idx) => (
                <button
                  key={slide.id || `marker-${idx}`}
                  type="button"
                  className="hero-marker"
                  aria-label={`Go to banner ${idx + 1}: ${slide.titleLine1}`}
                  aria-current={idx === activeIndex ? 'true' : undefined}
                  onClick={() => jumpToSlide(idx)}
                />
              ))}
            </div>

            <button
              type="button"
              className="hero-nav-btn"
              aria-label="Next hero banner"
              onClick={() => stepSlide(1)}
            >
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" aria-hidden="true">
                <polyline points="9 18 15 12 9 6" />
              </svg>
            </button>

            {autoEnabled ? (
              <button
                type="button"
                className="hero-nav-btn"
                aria-label={userPaused ? 'Play hero slideshow' : 'Pause hero slideshow'}
                aria-pressed={userPaused}
                onClick={() => setUserPaused((p) => !p)}
              >
                {userPaused ? (
                  <svg viewBox="0 0 24 24" fill="currentColor" stroke="none" aria-hidden="true">
                    <polygon points="8 5 19 12 8 19 8 5" />
                  </svg>
                ) : (
                  <svg viewBox="0 0 24 24" fill="currentColor" stroke="none" aria-hidden="true">
                    <rect x="6" y="5" width="4" height="14" rx="1" />
                    <rect x="14" y="5" width="4" height="14" rx="1" />
                  </svg>
                )}
              </button>
            ) : null}
          </div>
          <p className="visually-hidden" role="status" aria-live="polite">
            {liveStatus}
          </p>
        </>
      ) : null}
    </section>
  );
};
