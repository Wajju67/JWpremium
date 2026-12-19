import React, { useEffect, useMemo, useState } from 'react';
import { DEFAULT_ANNOUNCEMENT, DEFAULT_HERO, STARTER_PRODUCTS } from '../data/starterProducts';
import { CatalogContext } from '../hooks/useCatalog';
import {
  isConfigured,
  subscribeAnnouncementContent,
  subscribeCatalogProducts,
  subscribeHeroContent,
} from '../lib/firebase';
import { ANNOUNCEMENT_KEY, loadStorage, saveStorage } from '../lib/storage';
import type { AnnouncementContent, HeroContent, Product } from '../types';

export const CatalogProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [products, setProducts] = useState<Product[]>(STARTER_PRODUCTS);
  const [hasCloudCatalog, setHasCloudCatalog] = useState(false);
  const [catalogLoaded, setCatalogLoaded] = useState(false);
  const [hero, setHero] = useState<HeroContent>(DEFAULT_HERO);
  const [announcement, setAnnouncement] = useState<AnnouncementContent>(() =>
    loadStorage<AnnouncementContent>(ANNOUNCEMENT_KEY, DEFAULT_ANNOUNCEMENT)
  );
  const [announcementReady, setAnnouncementReady] = useState<boolean>(() => {
    if (!isConfigured()) return true;
    try {
      return Boolean(localStorage.getItem(ANNOUNCEMENT_KEY));
    } catch {
      return false;
    }
  });

  useEffect(() => {
    if (!isConfigured()) {
      setCatalogLoaded(true);
      return;
    }

    const unsubProducts = subscribeCatalogProducts(
      (items) => {
        setHasCloudCatalog(items.length > 0);
        setProducts(items.length > 0 ? items : STARTER_PRODUCTS);
        setCatalogLoaded(true);
      },
      () => {
        setCatalogLoaded(true);
      }
    );

    const unsubHero = subscribeHeroContent((remoteHero) => {
      setHero(remoteHero ? { ...DEFAULT_HERO, ...remoteHero } : DEFAULT_HERO);
    });

    const fallbackTimer = window.setTimeout(() => {
      setAnnouncementReady(true);
    }, 1500);

    const unsubAnnouncement = subscribeAnnouncementContent(
      (remoteAnn) => {
        window.clearTimeout(fallbackTimer);
        const next = remoteAnn
          ? { ...DEFAULT_ANNOUNCEMENT, ...remoteAnn }
          : DEFAULT_ANNOUNCEMENT;
        setAnnouncement(next);
        saveStorage(ANNOUNCEMENT_KEY, next);
        setAnnouncementReady(true);
      },
      () => {
        window.clearTimeout(fallbackTimer);
        setAnnouncementReady(true);
      }
    );

    return () => {
      window.clearTimeout(fallbackTimer);
      unsubProducts();
      unsubHero();
      unsubAnnouncement();
    };
  }, []);

  const value = useMemo(
    () => ({
      products,
      hasCloudCatalog,
      catalogLoaded,
      hero,
      announcement,
      announcementReady,
    }),
    [products, hasCloudCatalog, catalogLoaded, hero, announcement, announcementReady]
  );

  return <CatalogContext.Provider value={value}>{children}</CatalogContext.Provider>;
};
