import { createContext, useContext } from 'react';
import type { AnnouncementContent, HeroContent, PaymentSettings, Product } from '../types';

export interface CatalogContextValue {
  products: Product[];
  hasCloudCatalog: boolean;
  catalogLoaded: boolean;
  hero: HeroContent;
  announcement: AnnouncementContent;
  announcementReady: boolean;
  paymentSettings: PaymentSettings;
}

export const CatalogContext = createContext<CatalogContextValue | null>(null);

export function useCatalog(): CatalogContextValue {
  const ctx = useContext(CatalogContext);
  if (!ctx) throw new Error('useCatalog must be used inside CatalogProvider');
  return ctx;
}
