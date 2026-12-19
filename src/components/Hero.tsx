import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useCatalog } from '../hooks/useCatalog';
import { useStore } from '../context/StoreContext';
import type { HeroSlide } from '../types';

export const Hero: React.FC = () => {
  const { hero } = useCatalog();
  const { jumpToCategory } = useStore();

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

  // Endless loop track: [cloneLast, slide0, slide1, ..., slide(N-1), cloneFirst]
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
  const trackPosRef = useRef(hasMultiple ? 1 : 0);
  const swipeStartXRef = useRef<number | null>(null);
  const reenableRaf1Ref = useRef<number | null>(null);
  const reenableRaf2Ref = useRef<number | null>(null);

  const [trackPos, setTrackPos] = useState(() => (hasMultiple ? 1 : 0));
  const [isTransitioning, setIsTransitioning] = useState(false);
  const [userPaused, setUserPaused] = useState(false);
  const [navHovered, setNavHovered] = useState(false);
  const [liveStatus, setLiveStatus] = useState('');

  // Derive active real slide index immediately for crisp marker highlight
  const activeIndex = !hasMultiple
    ? 0
    : trackPos <= 0
      ? slides.length - 1
      : trackPos >= slides.length + 1
        ? 0
        : trackPos - 1;

  // Reset track position cleanly if banners are added/removed
  useEffect(() => {
    const startPos = hasMultiple ? 1 : 0;
    trackPosRef.current = startPos;
    setIsTransitioning(false);
    setTrackPos(startPos);
  }, [hasMultiple, slides.length]);

  const clearReenableRafs = useCallback(() => {
    if (reenableRaf1Ref.current !== null) {
      window.cancelAnimationFrame(reenableRaf1Ref.current);
      reenableRaf1Ref.current = null;
    }
    if (reenableRaf2Ref.current !== null) {
      window.cancelAnimationFrame(reenableRaf2Ref.current);
      reenableRaf2Ref.current = null;
    }
  }, []);

  const snapSilentlyTo = useCallback(
    (realPos: number) => {
      clearReenableRafs();
      trackPosRef.current = realPos;
      setIsTransitioning(false);
      setTrackPos(realPos);
      // Force reflow before re-enabling transition two frames later so browser never animates the snap
      reenableRaf1Ref.current = window.requestAnimationFrame(() => {
        if (trackRef.current) {
          void trackRef.current.offsetWidth;
        }
        reenableRaf2Ref.current = window.requestAnimationFrame(() => {
          setIsTransitioning(true);
        });
      });
    },
    [clearReenableRafs]
  );

  // If resting on a clone edge (pos 0 or slides.length + 1), silently wrap back to real mirror slide
  const wrapIfOnClone = useCallback(() => {
    if (!hasMultiple) return;
    const pos = trackPosRef.current;
    if (pos <= 0) {
      snapSilentlyTo(slides.length);
    } else if (pos >= slides.length + 1) {
      snapSilentlyTo(1);
    }
  }, [hasMultiple, slides.length, snapSilentlyTo]);

  // Safety fallback if transitionend didn't fire (e.g. backgrounded browser tab)
  useEffect(() => {
    if (!hasMultiple) return;
    if (trackPos !== 0 && trackPos !== slides.length + 1) return;
    const timer = window.setTimeout(() => {
      wrapIfOnClone();
    }, 680);
    return () => window.clearTimeout(timer);
  }, [hasMultiple, trackPos, slides.length, wrapIfOnClone]);

  const stepSlide = useCallback(
    (delta: 1 | -1, announce = true) => {
      if (!hasMultiple) return;
      clearReenableRafs();
      const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

      let base = trackPosRef.current;
      if (base <= 0) base = slides.length;
      else if (base >= slides.length + 1) base = 1;

      const targetPos = reduced
        ? ((base - 1 + delta + slides.length) % slides.length) + 1
        : Math.max(0, Math.min(slides.length + 1, base + delta));

      const targetReal =
        targetPos <= 0
          ? slides.length - 1
          : targetPos >= slides.length + 1
            ? 0
            : targetPos - 1;

      if (announce) {
        setLiveStatus(
          `Slide ${targetReal + 1} of ${slides.length}: ${slides[targetReal]?.titleLine1 || ''}`
        );
      }

      // If starting right off a clone edge, commit the mirrored start pos synchronously first
      if (trackPosRef.current !== base && trackRef.current) {
        trackRef.current.style.transition = 'none';
        trackRef.current.style.transform = `translate3d(-${base * 100}%, 0, 0)`;
        void trackRef.current.offsetWidth;
        trackRef.current.style.transition = '';
        trackRef.current.style.transform = '';
      }

      trackPosRef.current = targetPos;
      setIsTransitioning(!reduced);
      setTrackPos(targetPos);
    },
    [hasMultiple, slides, clearReenableRafs]
  );

  const jumpToSlide = useCallback(
    (targetRealIdx: number) => {
      if (!hasMultiple) return;
      clearReenableRafs();
      const clamped = ((targetRealIdx % slides.length) + slides.length) % slides.length;
      const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      const targetPos = clamped + 1;
      trackPosRef.current = targetPos;
      setIsTransitioning(!reduced);
      setTrackPos(targetPos);
      setLiveStatus(`Slide ${clamped + 1} of ${slides.length}: ${slides[clamped]?.titleLine1 || ''}`);
    },
    [hasMultiple, slides, clearReenableRafs]
  );

  // Automatic continuous forward slideshow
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
    return () => clearReenableRafs();
  }, [clearReenableRafs]);

  const handleTransitionEnd = (e: React.TransitionEvent<HTMLDivElement>) => {
    if (e.target !== trackRef.current || e.propertyName !== 'transform') return;
    wrapIfOnClone();
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!hasMultiple || e.button !== 0) return;
    swipeStartXRef.current = e.clientX;
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!hasMultiple || swipeStartXRef.current === null) return;
    const diff = e.clientX - swipeStartXRef.current;
    swipeStartXRef.current = null;
    if (Math.abs(diff) >= 48) {
      stepSlide(diff < 0 ? 1 : -1);
    }
  };

  const autoEnabled =
    hasMultiple && (typeof hero.autoRotateSeconds !== 'number' || hero.autoRotateSeconds > 0);

  return (
    <section
      className="hero-editorial"
      aria-roledescription={hasMultiple ? 'carousel' : undefined}
      aria-label={hasMultiple ? 'Featured atelier releases' : 'Featured atelier release'}
    >
      <div
        className={hasMultiple ? 'hero-carousel-viewport' : undefined}
        onPointerDown={handlePointerDown}
        onPointerUp={handlePointerUp}
      >
        <div
          ref={trackRef}
          className={
            hasMultiple
              ? `hero-carousel-track ${isTransitioning ? 'is-animating' : ''}`
              : undefined
          }
          style={
            hasMultiple
              ? { transform: `translate3d(-${trackPos * 100}%, 0, 0)` }
              : undefined
          }
          onTransitionEnd={hasMultiple ? handleTransitionEnd : undefined}
          tabIndex={hasMultiple ? 0 : undefined}
          role={hasMultiple ? 'group' : undefined}
          aria-label={hasMultiple ? 'Hero banner slides' : undefined}
          onKeyDown={
            hasMultiple
              ? (e) => {
                  if (e.key === 'ArrowRight') {
                    e.preventDefault();
                    stepSlide(1);
                  } else if (e.key === 'ArrowLeft') {
                    e.preventDefault();
                    stepSlide(-1);
                  }
                }
              : undefined
          }
        >
          {loopTrackItems.map(({ slide, realIdx, isClone, key }) => (
            <div
              key={key}
              className="hero-slide"
              role={hasMultiple && !isClone ? 'group' : undefined}
              aria-roledescription={hasMultiple && !isClone ? 'slide' : undefined}
              aria-label={hasMultiple && !isClone ? `${realIdx + 1} of ${slides.length}` : undefined}
              aria-hidden={isClone ? true : undefined}
              inert={isClone}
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
                      src={slide.image || 'images/jw-hero-banner.webp'}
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
