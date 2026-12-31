import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import type { Dispatch, ReactNode, SetStateAction } from 'react';
import {
  ADS,
  CAT_IMAGES,
  CATEGORIES,
} from '@/lib/data';
import type {
  Ad,
  CategoryKey,
  ConditionState,
  NewAdInput,
  SellerState,
  SortKey,
} from '@/lib/data';
import { strings } from '@/lib/i18n';
import type { Dict, Lang } from '@/lib/i18n';

interface SiteContextValue {
  lang: Lang;
  setLang: Dispatch<SetStateAction<Lang>>;
  t: Dict;
  ads: Ad[];
  addAd: (input: NewAdInput) => Ad;
  query: string;
  setQuery: Dispatch<SetStateAction<string>>;
  city: string;
  setCity: Dispatch<SetStateAction<string>>;
  category: CategoryKey;
  setCategory: Dispatch<SetStateAction<CategoryKey>>;
  sort: SortKey;
  setSort: Dispatch<SetStateAction<SortKey>>;
  conditions: ConditionState;
  setConditions: Dispatch<SetStateAction<ConditionState>>;
  verifiedOnly: boolean;
  setVerifiedOnly: Dispatch<SetStateAction<boolean>>;
  sellerTypes: SellerState;
  setSellerTypes: Dispatch<SetStateAction<SellerState>>;
  filteredAds: Ad[];
  boardAds: Ad[];
  resetFilters: () => void;
  favs: Set<number>;
  toggleFav: (id: number) => void;
  user: string;
  signIn: (email: string) => void;
  signOut: () => void;
}

const SiteContext = createContext<SiteContextValue | null>(null);

type StorageKey = 'lang' | 'favourites' | 'user' | 'ads';

const storageKeys: Record<StorageKey, { current: string; legacy: string }> = {
  lang: { current: 'davipromo-lang', legacy: 'market-lang' },
  favourites: { current: 'davipromo-favs', legacy: 'market-favs' },
  user: { current: 'davipromo-user', legacy: 'market-user' },
  ads: { current: 'davipromo-ads', legacy: 'market-ads' },
};

function readStorage(key: StorageKey): string | null {
  try {
    const { current, legacy } = storageKeys[key];
    return localStorage.getItem(current) ?? localStorage.getItem(legacy);
  } catch {
    return null;
  }
}

function writeStorage(key: StorageKey, value: string): void {
  try {
    const { current, legacy } = storageKeys[key];
    localStorage.setItem(current, value);
    localStorage.removeItem(legacy);
  } catch {
    /* storage can be unavailable in private mode */
  }
}

function removeStorage(key: StorageKey): void {
  try {
    const { current, legacy } = storageKeys[key];
    localStorage.removeItem(current);
    localStorage.removeItem(legacy);
  } catch {
    /* ignore */
  }
}

const initialConditions = (): ConditionState => ({ new: true, like: true, used: true });
const initialSellerTypes = (): SellerState => ({ business: true, private: true });

function readLanguage(): Lang {
  const saved = readStorage('lang');
  return saved === 'en' || saved === 'fr' ? saved : 'fr';
}

function readFavourites(): Set<number> {
  try {
    const raw = readStorage('favourites');
    if (!raw) return new Set();
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return new Set();
    return new Set(parsed.filter((id): id is number => typeof id === 'number'));
  } catch {
    return new Set();
  }
}

function isStoredAd(value: unknown): value is Ad {
  if (!value || typeof value !== 'object') return false;
  const ad = value as Record<string, unknown>;
  const title = ad.title as Record<string, unknown> | undefined;
  return (
    typeof ad.id === 'number' &&
    typeof ad.price === 'number' &&
    typeof ad.city === 'string' &&
    typeof ad.img === 'string' &&
    typeof ad.cat === 'string' &&
    typeof ad.condition === 'string' &&
    typeof ad.seller === 'string' &&
    typeof ad.tag === 'string' &&
    typeof ad.minutes === 'number' &&
    typeof ad.verified === 'boolean' &&
    typeof title?.fr === 'string' &&
    typeof title?.en === 'string'
  );
}

function readCustomAds(): Ad[] {
  try {
    const raw = readStorage('ads');
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter(isStoredAd) : [];
  } catch {
    return [];
  }
}

export function SiteProvider({ children }: { children: ReactNode }) {
  const [lang, setLang] = useState<Lang>(readLanguage);
  const [customAds, setCustomAds] = useState<Ad[]>(readCustomAds);
  const [query, setQuery] = useState('');
  const [city, setCity] = useState('');
  const [category, setCategory] = useState<CategoryKey>('All');
  const [sort, setSort] = useState<SortKey>('new');
  const [conditions, setConditions] = useState<ConditionState>(initialConditions);
  const [verifiedOnly, setVerifiedOnly] = useState(false);
  const [sellerTypes, setSellerTypes] = useState<SellerState>(initialSellerTypes);
  const [favs, setFavs] = useState<Set<number>>(readFavourites);
  const [user, setUser] = useState<string>(() => readStorage('user') || '');
  const ads = useMemo(() => [...customAds, ...ADS], [customAds]);

  const t: Dict = strings[lang];

  useEffect(() => {
    writeStorage('lang', lang);
    document.documentElement.lang = lang;
  }, [lang]);

  useEffect(() => {
    writeStorage('favourites', JSON.stringify([...favs]));
  }, [favs]);

  useEffect(() => {
    writeStorage('ads', JSON.stringify(customAds));
  }, [customAds]);

  const toggleFav = useCallback((id: number) => {
    setFavs((previous) => {
      const next = new Set(previous);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }, []);

  const addAd = useCallback((input: NewAdInput): Ad => {
    const ad: Ad = {
      id: Date.now(),
      title: { fr: input.title, en: input.title },
      description: input.description
        ? { fr: input.description, en: input.description }
        : undefined,
      price: input.price,
      cat: input.cat,
      city: input.city,
      minutes: 0,
      img: input.img?.trim() || CAT_IMAGES[input.cat],
      tag: 'new',
      condition: input.condition || 'like',
      verified: false,
      seller: input.seller || 'private',
    };
    setCustomAds((previous) => [ad, ...previous]);
    return ad;
  }, []);

  const resetFilters = useCallback(() => {
    setQuery('');
    setCity('');
    setCategory('All');
    setSort('new');
    setConditions(initialConditions());
    setVerifiedOnly(false);
    setSellerTypes(initialSellerTypes());
  }, []);

  const signIn = useCallback((email: string) => {
    const value = email.trim();
    setUser(value);
    writeStorage('user', value);
  }, []);

  const signOut = useCallback(() => {
    setUser('');
    removeStorage('user');
  }, []);

  const filteredAds = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = ads.filter((ad) => {
      if (category !== 'All' && ad.cat !== category) return false;
      if (city && !ad.city.startsWith(city)) return false;
      if (!conditions[ad.condition]) return false;
      if (verifiedOnly && !ad.verified) return false;
      if (!sellerTypes[ad.seller]) return false;
      if (q) {
        const catName = CATEGORIES.find((item) => item.key === ad.cat)?.name;
        const haystack = [
          ad.title.fr,
          ad.title.en,
          ad.description?.fr || '',
          ad.description?.en || '',
          ad.city,
          catName?.fr || '',
          catName?.en || '',
        ]
          .join(' ')
          .toLowerCase();
        if (!haystack.includes(q)) return false;
      }
      return true;
    });

    const sorted = [...list];
    if (sort === 'low') sorted.sort((a, b) => a.price - b.price);
    else if (sort === 'high') sorted.sort((a, b) => b.price - a.price);
    else sorted.sort((a, b) => a.minutes - b.minutes);
    return sorted;
  }, [ads, category, city, conditions, verifiedOnly, sellerTypes, query, sort]);

  const boardAds = useMemo(
    () => [...ads].sort((a, b) => a.minutes - b.minutes).slice(0, 4),
    [ads],
  );

  const value: SiteContextValue = {
    lang,
    setLang,
    t,
    ads,
    addAd,
    query,
    setQuery,
    city,
    setCity,
    category,
    setCategory,
    sort,
    setSort,
    conditions,
    setConditions,
    verifiedOnly,
    setVerifiedOnly,
    sellerTypes,
    setSellerTypes,
    filteredAds,
    boardAds,
    resetFilters,
    favs,
    toggleFav,
    user,
    signIn,
    signOut,
  };

  return <SiteContext.Provider value={value}>{children}</SiteContext.Provider>;
}

export function useSite(): SiteContextValue {
  const context = useContext(SiteContext);
  if (!context) throw new Error('useSite must be used inside SiteProvider');
  return context;
}
