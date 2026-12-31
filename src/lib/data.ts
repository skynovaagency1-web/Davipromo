import type { Lang } from '@/lib/i18n';

export type { Lang };
export type Localized = Record<Lang, string>;

const U = (id: string) => `https://images.unsplash.com/${id}?q=80&w=900&auto=format&fit=crop`;

export const CITIES = [
  'Paris',
  'Lyon',
  'Marseille',
  'Lille',
  'Nantes',
  'Bordeaux',
  'Toulouse',
  'Strasbourg',
  'Besançon',
];

export type CategoryKey =
  | 'All'
  | 'Vehicles'
  | 'Property'
  | 'Phones'
  | 'Electronics'
  | 'Fashion'
  | 'Home'
  | 'Jobs';

export interface Category {
  key: CategoryKey;
  name: Localized;
  count: number;
}

export const CATEGORIES: Category[] = [
  { key: 'All', name: { fr: 'Toutes catégories', en: 'All categories' }, count: 48213 },
  { key: 'Vehicles', name: { fr: 'Véhicules', en: 'Vehicles' }, count: 8240 },
  { key: 'Property', name: { fr: 'Immobilier', en: 'Property' }, count: 5910 },
  { key: 'Phones', name: { fr: 'Téléphones', en: 'Phones' }, count: 9670 },
  { key: 'Electronics', name: { fr: 'Électronique', en: 'Electronics' }, count: 7310 },
  { key: 'Fashion', name: { fr: 'Mode', en: 'Fashion' }, count: 6480 },
  { key: 'Home', name: { fr: 'Maison & living', en: 'Home & living' }, count: 4200 },
  { key: 'Jobs', name: { fr: 'Emploi', en: 'Jobs' }, count: 3120 },
];

export type TagKey = 'featured' | 'new' | 'used' | 'hot' | 'gift' | 'premium';

export const TAGS: Record<TagKey, Localized> = {
  featured: { fr: 'Vedette', en: 'Featured' },
  new: { fr: 'Nouveau', en: 'New' },
  used: { fr: 'Occasion', en: 'Used' },
  hot: { fr: 'Tendance', en: 'Hot' },
  gift: { fr: 'Idée cadeau', en: 'Gift idea' },
  premium: { fr: 'Premium', en: 'Premium' },
};

export type ConditionKey = 'new' | 'like' | 'used';
export type SellerType = 'private' | 'business';
export type ConditionState = Record<ConditionKey, boolean>;
export type SellerState = Record<SellerType, boolean>;
export type SortKey = 'new' | 'low' | 'high';

export interface Ad {
  id: number;
  title: Localized;
  description?: Localized;
  price: number;
  per?: boolean;
  cat: Exclude<CategoryKey, 'All'>;
  city: string;
  minutes: number;
  img: string;
  tag: TagKey;
  condition: ConditionKey;
  verified: boolean;
  seller: SellerType;
  sellerName?: string;
}

export interface NewAdInput {
  title: string;
  price: number;
  city: string;
  cat: Exclude<CategoryKey, 'All'>;
  description?: string;
  condition?: ConditionKey;
  seller?: SellerType;
  img?: string;
}

export const ADS: Ad[] = [
  {
    id: 1,
    title: { fr: 'BMW 320i 2018 — toutes options, dédouanée', en: 'BMW 320i 2018 — full options, duty paid' },
    price: 24900, cat: 'Vehicles', city: 'Paris · 11e', minutes: 12,
    img: U('photo-1555215695-3004980ad54e'), tag: 'featured', condition: 'used', verified: true, seller: 'business',
  },
  {
    id: 2,
    title: { fr: 'iPhone 15 Pro 256 Go — scellé, garantie', en: 'iPhone 15 Pro 256GB — sealed, warranty' },
    price: 899, cat: 'Phones', city: 'Lyon · 2e', minutes: 28,
    img: U('photo-1511707171634-5f897ff02aa9'), tag: 'new', condition: 'new', verified: true, seller: 'private',
  },
  {
    id: 3,
    title: { fr: 'Appartement 2 pièces, 48 m² lumineux', en: 'Bright 2-room apartment, 48 m²' },
    price: 1450, per: true, cat: 'Property', city: 'Paris · 15e', minutes: 41,
    img: U('photo-1522708323590-d24dbb6b0267'), tag: 'featured', condition: 'like', verified: true, seller: 'private',
  },
  {
    id: 4,
    title: { fr: 'MacBook Pro M2 14" — 16 Go / 512 Go, comme neuf', en: 'MacBook Pro M2 14" — 16GB / 512GB, like new' },
    price: 1150, cat: 'Electronics', city: 'Nantes · Centre', minutes: 60,
    img: U('photo-1517336714731-489689fd1ca8'), tag: 'used', condition: 'like', verified: true, seller: 'private',
  },
  {
    id: 5,
    title: { fr: 'Canapé 3 places en tissu gris premium', en: 'Premium 3-seater fabric sofa, grey' },
    price: 450, cat: 'Home', city: 'Bordeaux · Saint-Pierre', minutes: 60,
    img: U('photo-1555041469-a586c61ea9bc'), tag: 'new', condition: 'like', verified: true, seller: 'private',
  },
  {
    id: 6,
    title: { fr: 'Baskets Nike Air — originales, toutes tailles', en: 'Nike Air sneakers — original, all sizes' },
    price: 110, cat: 'Fashion', city: 'Lille · Euralille', minutes: 120,
    img: U('photo-1542291026-7eec264c27ff'), tag: 'hot', condition: 'new', verified: true, seller: 'business',
  },
  {
    id: 7,
    title: { fr: 'Casque Sony à réduction de bruit', en: 'Sony noise-cancelling headphones' },
    price: 199, cat: 'Electronics', city: 'Toulouse · Capitole', minutes: 120,
    img: U('photo-1505740420928-5e560c06d30e'), tag: 'new', condition: 'new', verified: true, seller: 'business',
  },
  {
    id: 8,
    title: { fr: 'Montre minimaliste dorée — coffret cadeau', en: 'Minimalist gold watch — gift box included' },
    price: 129, cat: 'Fashion', city: 'Paris · Le Marais', minutes: 180,
    img: U('photo-1523275335684-37898b6baf30'), tag: 'gift', condition: 'new', verified: true, seller: 'private',
  },
  {
    id: 9,
    title: { fr: 'Canon EOS + objectif 50 mm — kit complet', en: 'Canon EOS + 50mm lens — full kit' },
    price: 620, cat: 'Electronics', city: 'Strasbourg · Krutenau', minutes: 180,
    img: U('photo-1526170375885-4d8ecf77b99f'), tag: 'used', condition: 'used', verified: false, seller: 'private',
  },
  {
    id: 10,
    title: { fr: 'Moto Honda 125 cm³ — 2022, faible kilométrage', en: 'Honda 125cc motorbike — 2022, low mileage' },
    price: 3400, cat: 'Vehicles', city: 'Marseille · Prado', minutes: 240,
    img: U('photo-1558981403-c5f9899a28bc'), tag: 'used', condition: 'used', verified: true, seller: 'private',
  },
  {
    id: 11,
    title: { fr: 'Porsche 911 Carrera — édition collector', en: "Porsche 911 Carrera — collector's edition" },
    price: 118000, cat: 'Vehicles', city: 'Paris · 8e', minutes: 300,
    img: U('photo-1503376780353-7e6692767b70'), tag: 'premium', condition: 'used', verified: true, seller: 'business',
  },
  {
    id: 12,
    title: { fr: 'Baskets de running légères — pointures 40-45', en: 'Lightweight running shoes — sizes 40-45' },
    price: 85, cat: 'Fashion', city: 'Besançon · Battant', minutes: 360,
    img: U('photo-1560769629-975ec94e6a86'), tag: 'new', condition: 'new', verified: true, seller: 'business',
  },
];

export interface Professional {
  id: string;
  name: string;
  city: string;
  category: Exclude<CategoryKey, 'All'>;
  adIds: number[];
  verified: boolean;
  description: Localized;
}

/** A small directory of business sellers linked to the sample ads above. */
export const PROFESSIONALS: Professional[] = [
  {
    id: 'paris-auto-selection',
    name: 'Paris Auto Sélection',
    city: 'Paris',
    category: 'Vehicles',
    adIds: [1, 11],
    verified: true,
    description: {
      fr: 'Véhicules sélectionnés et contrôle avant remise des clés.',
      en: 'Selected vehicles with a check before handover.',
    },
  },
  {
    id: 'lille-style',
    name: 'Lille Style',
    city: 'Lille',
    category: 'Fashion',
    adIds: [6],
    verified: true,
    description: {
      fr: 'Mode authentique, tailles et conseils personnalisés.',
      en: 'Authentic fashion, sizes and personal advice.',
    },
  },
  {
    id: 'toulouse-audio',
    name: 'Toulouse Audio',
    city: 'Toulouse',
    category: 'Electronics',
    adIds: [7],
    verified: true,
    description: {
      fr: 'Audio et high-tech testés, avec garantie vendeur.',
      en: 'Tested audio and tech with seller warranty.',
    },
  },
  {
    id: 'besancon-running',
    name: 'Besançon Running',
    city: 'Besançon',
    category: 'Fashion',
    adIds: [12],
    verified: true,
    description: {
      fr: 'Chaussures de running choisies pour votre foulée.',
      en: 'Running shoes chosen for your stride.',
    },
  },
];

export interface Slide {
  id: string;
  cat: Exclude<CategoryKey, 'All'>;
  city: string;
  img: string;
  title: Localized;
  desc: Localized;
}

export const SLIDES: Slide[] = [
  {
    id: 'vehicles-paris', cat: 'Vehicles', city: 'Paris', img: U('photo-1555215695-3004980ad54e'),
    title: { fr: 'Véhicules à Paris', en: 'Vehicles in Paris' },
    desc: { fr: 'Voitures vérifiées, prix connu avant le départ.', en: 'Verified cars, price known before you go.' },
  },
  {
    id: 'property-paris', cat: 'Property', city: 'Paris', img: U('photo-1522708323590-d24dbb6b0267'),
    title: { fr: 'Immobilier à Paris', en: 'Property in Paris' },
    desc: { fr: 'Locations et ventes, sans frais cachés.', en: 'Rentals and sales, no hidden fees.' },
  },
  {
    id: 'phones-lyon', cat: 'Phones', city: 'Lyon', img: U('photo-1511707171634-5f897ff02aa9'),
    title: { fr: 'Téléphones à Lyon', en: 'Phones in Lyon' },
    desc: { fr: 'Neufs et occasions garanties.', en: 'New and certified pre-loved.' },
  },
  {
    id: 'electronics-nantes', cat: 'Electronics', city: 'Nantes', img: U('photo-1517336714731-489689fd1ca8'),
    title: { fr: 'Électronique à Nantes', en: 'Electronics in Nantes' },
    desc: { fr: 'Ordinateurs, audio et photo reconditionnés.', en: 'Refurbished computers, audio and cameras.' },
  },
  {
    id: 'fashion-lille', cat: 'Fashion', city: 'Lille', img: U('photo-1542291026-7eec264c27ff'),
    title: { fr: 'Mode à Lille', en: 'Fashion in Lille' },
    desc: { fr: 'Marques authentiques, toutes les tailles.', en: 'Authentic brands, every size.' },
  },
  {
    id: 'home-bordeaux', cat: 'Home', city: 'Bordeaux', img: U('photo-1555041469-a586c61ea9bc'),
    title: { fr: 'Maison à Bordeaux', en: 'Home in Bordeaux' },
    desc: { fr: 'Meubles et déco pour le quotidien.', en: 'Furniture and décor for daily life.' },
  },
  {
    id: 'moto-marseille', cat: 'Vehicles', city: 'Marseille', img: U('photo-1558981403-c5f9899a28bc'),
    title: { fr: 'Deux-roues à Marseille', en: 'Two-wheelers in Marseille' },
    desc: { fr: 'Motos et scooters contrôlés.', en: 'Checked motorbikes and scooters.' },
  },
];

/** Fallback photo for ads posted through the form, by category. */
export const CAT_IMAGES: Record<Exclude<CategoryKey, 'All'>, string> = {
  Vehicles: U('photo-1503376780353-7e6692767b70'),
  Property: U('photo-1522708323590-d24dbb6b0267'),
  Phones: U('photo-1511707171634-5f897ff02aa9'),
  Electronics: U('photo-1505740420928-5e560c06d30e'),
  Fashion: U('photo-1542291026-7eec264c27ff'),
  Home: U('photo-1555041469-a586c61ea9bc'),
  Jobs: U('photo-1497366216548-37526070297c'),
};

/* ---------- formatting helpers ---------- */

const localeOf = (lang: Lang) => (lang === 'fr' ? 'fr-FR' : 'en-IE');

export function fmtMoney(n: number, lang: Lang): string {
  return new Intl.NumberFormat(localeOf(lang), {
    style: 'currency',
    currency: 'EUR',
    maximumFractionDigits: 0,
  }).format(n);
}

export function fmtCount(n: number, lang: Lang): string {
  return n.toLocaleString(localeOf(lang));
}

export function fmtTime(minutes: number): string {
  if (minutes < 60) return `${minutes} min`;
  return `${Math.floor(minutes / 60)} h`;
}
