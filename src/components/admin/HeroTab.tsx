import React, { useEffect, useState } from 'react';
import { DEFAULT_HERO, DEFAULT_HERO_SLIDES } from '../../data/starterProducts';
import {
  formatFirebaseError,
  resetHeroContent,
  saveHeroContent,
  uploadMediaImage,
} from '../../lib/firebase';
import type { HeroCategory, HeroContent, HeroSlide } from '../../types';

interface HeroTabProps {
  hero: HeroContent;
  showToast: (msg: string) => void;
}

function extractSlides(hero: HeroContent): HeroSlide[] {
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
}

function getHeroAutoSeconds(hero: HeroContent): number {
  return typeof hero.autoRotateSeconds === 'number'
    ? hero.autoRotateSeconds
    : (DEFAULT_HERO.autoRotateSeconds ?? 4);
}

export const HeroTab: React.FC<HeroTabProps> = ({ hero, showToast }) => {
  const [heroSlides, setHeroSlides] = useState<HeroSlide[]>(() => extractSlides(hero));
  const [selectedSlideIdx, setSelectedSlideIdx] = useState(0);
  const [heroAutoSeconds, setHeroAutoSeconds] = useState(() => getHeroAutoSeconds(hero));
  const [dirty, setDirty] = useState(false);
  const [remoteOutOfSync, setRemoteOutOfSync] = useState(false);
  const [savingHero, setSavingHero] = useState(false);
  const [uploadingHero, setUploadingHero] = useState(false);
  const [resettingHero, setResettingHero] = useState(false);

  const heroSignature = JSON.stringify({
    banners: extractSlides(hero),
    autoRotateSeconds: getHeroAutoSeconds(hero),
  });

  useEffect(() => {
    const incomingSlides = extractSlides(hero);
    const incomingSeconds = getHeroAutoSeconds(hero);
    if (!dirty) {
      setHeroSlides(incomingSlides);
      setSelectedSlideIdx((prev) => Math.min(prev, Math.max(0, incomingSlides.length - 1)));
      setHeroAutoSeconds(incomingSeconds);
      setRemoteOutOfSync(false);
      return;
    }
    setRemoteOutOfSync(true);
  }, [heroSignature]); // eslint-disable-line react-hooks/exhaustive-deps

  const activeHeroSlide = heroSlides[selectedSlideIdx] || heroSlides[0] || DEFAULT_HERO_SLIDES[0];

  const updateActiveSlide = (patch: Partial<HeroSlide>) => {
    setDirty(true);
    setHeroSlides((prev) =>
      prev.map((slide, idx) => (idx === selectedSlideIdx ? { ...slide, ...patch } : slide))
    );
  };

  const addHeroBanner = () => {
    if (heroSlides.length >= 8) {
      showToast('Maximum of 8 hero banners reached.');
      return;
    }
    const nextIndex = heroSlides.length + 1;
    const newSlide: HeroSlide = {
      id: `hero-${Date.now()}`,
      eyebrow: `Release 0${nextIndex} · Editorial Edit`,
      titleLine1: 'New Season.',
      titleLine2: 'Crafted Detail.',
      subtitle: 'Limited-run outerwear and mechanical timepieces curated at J&W Atelier.',
      image: 'images/jw-hero-banner-2.webp',
      imageAlt: 'J&W editorial outerwear and mechanical watch showcase',
      primaryCtaLabel: 'Shop Collection',
      primaryCtaCategory: 'all',
      secondaryCtaLabel: 'Explore Watches',
      secondaryCtaCategory: 'watches',
    };
    setDirty(true);
    setHeroSlides((prev) => [...prev, newSlide]);
    setSelectedSlideIdx(heroSlides.length);
  };

  const removeHeroBanner = (index: number) => {
    if (heroSlides.length <= 1) return;
    setDirty(true);
    setHeroSlides((prev) => prev.filter((_, idx) => idx !== index));
    setSelectedSlideIdx((prev) => {
      if (prev > index) return prev - 1;
      if (prev === index) return Math.max(0, index - 1);
      return prev;
    });
  };

  const moveHeroBanner = (index: number, delta: -1 | 1) => {
    const target = index + delta;
    if (target < 0 || target >= heroSlides.length) return;
    setDirty(true);
    setHeroSlides((prev) => {
      const copy = [...prev];
      const [moved] = copy.splice(index, 1);
      copy.splice(target, 0, moved);
      return copy;
    });
    setSelectedSlideIdx(target);
  };

  const handleUploadHeroPhoto = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingHero(true);
    try {
      const { src, storage } = await uploadMediaImage('hero', file, {
        maxWidth: 1400,
        fallbackMaxWidth: 1200,
        fallbackMaxBytes: 120000,
      });
      updateActiveSlide({ image: src });
      showToast(
        storage === 'r2'
          ? 'Hero WebP uploaded to Cloudflare R2'
          : 'Hero image compressed and ready to save'
      );
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Could not process hero image.');
    } finally {
      setUploadingHero(false);
      e.target.value = '';
    }
  };

  const handleSyncFromLive = () => {
    const incomingSlides = extractSlides(hero);
    setHeroSlides(incomingSlides);
    setSelectedSlideIdx((prev) => Math.min(prev, Math.max(0, incomingSlides.length - 1)));
    setHeroAutoSeconds(getHeroAutoSeconds(hero));
    setDirty(false);
    setRemoteOutOfSync(false);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingHero(true);
    try {
      const primary = heroSlides[0] || DEFAULT_HERO_SLIDES[0];
      const saved = await saveHeroContent({
        eyebrow: primary.eyebrow,
        titleLine1: primary.titleLine1,
        titleLine2: primary.titleLine2,
        subtitle: primary.subtitle,
        image: primary.image,
        imageAlt: primary.imageAlt,
        primaryCtaLabel: primary.primaryCtaLabel,
        primaryCtaCategory: primary.primaryCtaCategory,
        secondaryCtaLabel: primary.secondaryCtaLabel,
        secondaryCtaCategory: primary.secondaryCtaCategory,
        autoRotateSeconds: heroAutoSeconds,
        banners: heroSlides,
      });
      setHeroSlides(saved.banners || heroSlides);
      setDirty(false);
      setRemoteOutOfSync(false);
      showToast('Hero banners updated live!');
    } catch (err) {
      showToast(formatFirebaseError(err));
    } finally {
      setSavingHero(false);
    }
  };

  const handleReset = async () => {
    setResettingHero(true);
    try {
      await resetHeroContent();
      setHeroSlides(DEFAULT_HERO_SLIDES);
      setSelectedSlideIdx(0);
      setHeroAutoSeconds(DEFAULT_HERO.autoRotateSeconds ?? 4);
      setDirty(false);
      setRemoteOutOfSync(false);
      showToast('Hero banners reset to default');
    } catch (err) {
      showToast(formatFirebaseError(err));
    } finally {
      setResettingHero(false);
    }
  };

  return (
    <form className="form-grid" style={{ maxWidth: '780px' }} onSubmit={handleSave}>
      <div className="hero-banners-bar">
        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: '12px',
          }}
        >
          <div>
            <span className="kicker" style={{ marginBottom: '2px' }}>
              Hero Carousel ({heroSlides.length}/8)
            </span>
            <p className="product-sub" style={{ margin: 0 }}>
              Select a slide to edit, reorder, or add a new hero banner.
              {dirty ? ' (Unsaved changes)' : ''}
            </p>
          </div>
          <div className="cta-row" style={{ gap: '8px' }}>
            <label htmlFor="hero-auto-sec" className="visually-hidden">
              Auto-rotate interval
            </label>
            <select
              id="hero-auto-sec"
              className="field-select"
              style={{ width: 'auto', minHeight: '38px', paddingBlock: '6px' }}
              value={heroAutoSeconds}
              onChange={(e) => {
                setDirty(true);
                setHeroAutoSeconds(Number(e.target.value));
              }}
              aria-label="Auto-rotate interval"
            >
              <option value={0}>Manual only</option>
              <option value={3}>Auto: Every 3s</option>
              <option value={4}>Auto: Every 4s</option>
              <option value={6}>Auto: Every 6s</option>
              <option value={8}>Auto: Every 8s</option>
              <option value={12}>Auto: Every 12s</option>
            </select>
            <button
              type="button"
              className="btn btn-primary btn-sm"
              disabled={heroSlides.length >= 8}
              onClick={addHeroBanner}
            >
              + Add Banner
            </button>
          </div>
        </div>

        <div className="hero-banners-list" role="tablist" aria-label="Select hero banner slide">
          {heroSlides.map((slide, idx) => (
            <button
              key={slide.id || `slide-${idx}`}
              type="button"
              role="tab"
              aria-selected={idx === selectedSlideIdx}
              className={`hero-banner-pill ${idx === selectedSlideIdx ? 'is-active' : ''}`}
              onClick={() => setSelectedSlideIdx(idx)}
            >
              <img src={slide.image} alt="" width={24} height={16} />
              <span>
                {idx + 1}. {slide.titleLine1 || 'Untitled'}
              </span>
            </button>
          ))}
        </div>

        <div className="cta-row" style={{ marginTop: '12px', gap: '8px' }}>
          <button
            type="button"
            className="btn btn-outline btn-sm"
            disabled={selectedSlideIdx === 0}
            onClick={() => moveHeroBanner(selectedSlideIdx, -1)}
          >
            Move Left
          </button>
          <button
            type="button"
            className="btn btn-outline btn-sm"
            disabled={selectedSlideIdx >= heroSlides.length - 1}
            onClick={() => moveHeroBanner(selectedSlideIdx, 1)}
          >
            Move Right
          </button>
          {heroSlides.length > 1 ? (
            <button
              type="button"
              className="link-muted"
              onClick={() => removeHeroBanner(selectedSlideIdx)}
            >
              Remove Slide {selectedSlideIdx + 1}
            </button>
          ) : null}
          {remoteOutOfSync || dirty ? (
            <button
              type="button"
              className="btn btn-outline btn-sm"
              onClick={handleSyncFromLive}
            >
              {remoteOutOfSync ? 'Sync Live Hero' : 'Discard Draft'}
            </button>
          ) : null}
        </div>
      </div>

      <div className="field-group">
        <label htmlFor="hero-eyebrow" className="field-label">
          Eyebrow Label (Slide {selectedSlideIdx + 1})
        </label>
        <input
          id="hero-eyebrow"
          className="field-input"
          maxLength={80}
          value={activeHeroSlide.eyebrow}
          onChange={(e) => updateActiveSlide({ eyebrow: e.target.value })}
        />
      </div>

      <div className="form-row-2">
        <div className="field-group">
          <label htmlFor="hero-t1" className="field-label">
            Headline Line 1
          </label>
          <input
            id="hero-t1"
            className="field-input"
            maxLength={100}
            value={activeHeroSlide.titleLine1}
            onChange={(e) => updateActiveSlide({ titleLine1: e.target.value })}
            required
          />
        </div>
        <div className="field-group">
          <label htmlFor="hero-t2" className="field-label">
            Headline Line 2
          </label>
          <input
            id="hero-t2"
            className="field-input"
            maxLength={100}
            value={activeHeroSlide.titleLine2}
            onChange={(e) => updateActiveSlide({ titleLine2: e.target.value })}
          />
        </div>
      </div>

      <div className="field-group">
        <label htmlFor="hero-sub" className="field-label">
          Subtitle
        </label>
        <textarea
          id="hero-sub"
          rows={2}
          className="field-textarea"
          maxLength={400}
          value={activeHeroSlide.subtitle}
          onChange={(e) => updateActiveSlide({ subtitle: e.target.value })}
        />
      </div>

      <div className="form-row-2">
        <div className="field-group">
          <label htmlFor="hero-img" className="field-label">
            Hero Image Path / URL
          </label>
          <input
            id="hero-img"
            className="field-input"
            value={activeHeroSlide.image}
            onChange={(e) => updateActiveSlide({ image: e.target.value })}
            required
          />
        </div>
        <div className="field-group">
          <label htmlFor="hero-upload" className="field-label">
            Or Upload Photo From Device
          </label>
          <input
            id="hero-upload"
            type="file"
            accept="image/*"
            className="field-input"
            disabled={uploadingHero || savingHero}
            onChange={handleUploadHeroPhoto}
          />
        </div>
      </div>

      <div className="field-group">
        <label htmlFor="hero-img-alt" className="field-label">
          Image Alt Description
        </label>
        <input
          id="hero-img-alt"
          className="field-input"
          maxLength={250}
          value={activeHeroSlide.imageAlt}
          onChange={(e) => updateActiveSlide({ imageAlt: e.target.value })}
        />
      </div>

      <div className="form-row-2">
        <div className="field-group">
          <label htmlFor="hero-cta1" className="field-label">
            Primary Button Label
          </label>
          <input
            id="hero-cta1"
            className="field-input"
            maxLength={50}
            value={activeHeroSlide.primaryCtaLabel}
            onChange={(e) => updateActiveSlide({ primaryCtaLabel: e.target.value })}
            required
          />
        </div>
        <div className="field-group">
          <label htmlFor="hero-cat1" className="field-label">
            Primary Target Category
          </label>
          <select
            id="hero-cat1"
            className="field-select"
            value={activeHeroSlide.primaryCtaCategory}
            onChange={(e) =>
              updateActiveSlide({
                primaryCtaCategory: e.target.value as HeroCategory,
              })
            }
          >
            <option value="jackets">Jackets</option>
            <option value="watches">Watches</option>
            <option value="all">All</option>
          </select>
        </div>
      </div>

      <div className="form-row-2">
        <div className="field-group">
          <label htmlFor="hero-cta2" className="field-label">
            Secondary Button Label (Optional)
          </label>
          <input
            id="hero-cta2"
            className="field-input"
            maxLength={50}
            value={activeHeroSlide.secondaryCtaLabel}
            onChange={(e) => updateActiveSlide({ secondaryCtaLabel: e.target.value })}
          />
        </div>
        <div className="field-group">
          <label htmlFor="hero-cat2" className="field-label">
            Secondary Target Category
          </label>
          <select
            id="hero-cat2"
            className="field-select"
            value={activeHeroSlide.secondaryCtaCategory}
            onChange={(e) =>
              updateActiveSlide({
                secondaryCtaCategory: e.target.value as HeroCategory,
              })
            }
          >
            <option value="watches">Watches</option>
            <option value="jackets">Jackets</option>
            <option value="all">All</option>
          </select>
        </div>
      </div>

      <div className="cta-row">
        <button
          type="submit"
          className="btn btn-primary"
          disabled={savingHero || resettingHero || uploadingHero}
        >
          {uploadingHero ? 'Uploading photo...' : savingHero ? 'Saving...' : 'Save Hero Banners'}
        </button>
        <button
          type="button"
          className="btn btn-outline"
          disabled={savingHero || resettingHero}
          onClick={handleReset}
        >
          {resettingHero ? 'Resetting...' : 'Reset Default'}
        </button>
      </div>
    </form>
  );
};
