import React from 'react';
import { useStore } from '../context/StoreContext';

export const Hero: React.FC = () => {
  const { hero, jumpToCategory } = useStore();

  return (
    <section className="hero-editorial" aria-label="Featured atelier release">
      <div className="container hero-split">
        <div className="hero-copy-col">
          <div className="hero-copy-inner">
            {hero.eyebrow ? <span className="kicker">{hero.eyebrow}</span> : null}
            <h1 className="hero-serif-title">
              {hero.titleLine1}
              {hero.titleLine2 ? (
                <>
                  <br />
                  <em>{hero.titleLine2}</em>
                </>
              ) : null}
            </h1>
            {hero.subtitle ? <p className="hero-editorial-sub">{hero.subtitle}</p> : null}

            <div className="cta-row">
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => jumpToCategory(hero.primaryCtaCategory)}
              >
                {hero.primaryCtaLabel || 'Shop Jackets'}
              </button>
              {hero.secondaryCtaLabel ? (
                <button
                  type="button"
                  className="btn btn-outline"
                  onClick={() => jumpToCategory(hero.secondaryCtaCategory)}
                >
                  {hero.secondaryCtaLabel}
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
              src={hero.image || 'images/jw-hero-banner.jpg'}
              alt={hero.imageAlt || 'J&W outerwear and timepiece showcase'}
              width={1600}
              height={900}
              fetchPriority="high"
            />
          </div>
        </div>
      </div>
    </section>
  );
};
