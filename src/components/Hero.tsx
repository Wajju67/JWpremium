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

  const trackRef = useRef<HTMLDivElement | null>(null);
  const scrollRafRef = useRef<number | null>(null);
  const programmaticTargetRef = useRef<number | null>(null);
  const programmaticTimerRef = useRef<number | null>(null);

  const [activeIndex, setActiveIndex] = useState(0);
  const [userPaused, setUserPaused] = useState(false);
  const [navHovered, setNavHovered] = useState(false);
  const [liveStatus, setLiveStatus] = useState('');

  useEffect(() => {
    if (activeIndex >= slides.length) {
      setActiveIndex(0);
      if (trackRef.current) {
        trackRef.current.scrollTo({ left: 0, behavior: 'auto' });
      }
    }
  }, [slides.length, activeIndex]);

  const scrollToSlide = useCallback(
    (targetIdx: number, announce = true) => {
      const clamped = ((targetIdx % slides.length) + slides.length) % slides.length;
      setActiveIndex(clamped);
      if (announce) {
        setLiveStatus(`Slide ${clamped + 1} of ${slides.length}: ${slides[clamped]?.titleLine1 || ''}`);
      }
      const track = trackRef.current;
      if (!track) return;

      programmaticTargetRef.current = clamped;
      if (programmaticTimerRef.current !== null) {
        window.clearTimeout(programmaticTimerRef.current);
      }
      programmaticTimerRef.current = window.setTimeout(() => {
        programmaticTargetRef.current = null;
      }, 650);

      track.scrollTo({
        left: clamped * track.clientWidth,
        behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth',
      });
    },
    [slides]
  );

  // Sync active slide marker cleanly on manual swipe/scroll
  const handleTrackScroll = () => {
    if (programmaticTargetRef.current !== null) return;
    if (scrollRafRef.current !== null) return;
    scrollRafRef.current = window.requestAnimationFrame(() => {
      scrollRafRef.current = null;
      const track = trackRef.current;
      if (!track || track.clientWidth <= 0) return;
      const nearest = Math.round(track.scrollLeft / track.clientWidth);
      const clamped = Math.max(0, Math.min(slides.length - 1, nearest));
      setActiveIndex((prev) => {
        if (prev !== clamped) {
          setLiveStatus(
            `Slide ${clamped + 1} of ${slides.length}: ${slides[clamped]?.titleLine1 || ''}`
          );
        }
        return clamped;
      });
    });
  };

  // Automatic slideshow rotation (pauses only when user clicks Pause or hovers controls)
  useEffect(() => {
    if (slides.length <= 1 || userPaused || navHovered) return;
    const intervalSec =
      typeof hero.autoRotateSeconds === 'number' ? hero.autoRotateSeconds : 4;
    if (intervalSec <= 0) return;

    const timer = window.setInterval(() => {
      setActiveIndex((prev) => {
        const next = (prev + 1) % slides.length;
        const track = trackRef.current;
        if (track) {
          programmaticTargetRef.current = next;
          if (programmaticTimerRef.current !== null) {
            window.clearTimeout(programmaticTimerRef.current);
          }
          programmaticTimerRef.current = window.setTimeout(() => {
            programmaticTargetRef.current = null;
          }, 650);
          track.scrollTo({
            left: next * track.clientWidth,
            behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches
              ? 'auto'
              : 'smooth',
          });
        }
        return next;
      });
    }, intervalSec * 1000);

    return () => window.clearInterval(timer);
  }, [slides.length, userPaused, navHovered, hero.autoRotateSeconds]);

  useEffect(() => {
    return () => {
      if (scrollRafRef.current !== null) window.cancelAnimationFrame(scrollRafRef.current);
      if (programmaticTimerRef.current !== null) window.clearTimeout(programmaticTimerRef.current);
    };
  }, []);

  const hasMultiple = slides.length > 1;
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
        {slides.map((slide, idx) => (
          <div
            key={slide.id || `slide-${idx}`}
            className="hero-slide"
            role={hasMultiple ? 'group' : undefined}
            aria-roledescription={hasMultiple ? 'slide' : undefined}
            aria-label={hasMultiple ? `${idx + 1} of ${slides.length}` : undefined}
          >
            <div className="container hero-split">
              <div className="hero-copy-col">
                <div className="hero-copy-inner">
                  {slide.eyebrow ? <span className="kicker">{slide.eyebrow}</span> : null}
                  {idx === 0 ? (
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
                    alt={slide.imageAlt || 'J&W outerwear and timepiece showcase'}
                    width={1600}
                    height={900}
                    fetchPriority={idx === 0 ? 'high' : 'auto'}
                    loading={idx === 0 ? 'eager' : 'lazy'}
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
              onClick={() => scrollToSlide(activeIndex - 1)}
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
                  onClick={() => scrollToSlide(idx)}
                />
              ))}
            </div>

            <button
              type="button"
              className="hero-nav-btn"
              aria-label="Next hero banner"
              onClick={() => scrollToSlide(activeIndex + 1)}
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
