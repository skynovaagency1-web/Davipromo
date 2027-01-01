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
  AdId,
  CategoryKey,
  ConditionState,
  NewAdInput,
  SellerState,
  SortKey,
} from '@/lib/data';
import { strings } from '@/lib/i18n';
import type { Dict, Lang } from '@/lib/i18n';
import {
  ApiError,
  createRemoteAd,
  getCurrentUser,
  getRemoteAds,
  isApiUnavailable,
  logoutRemote,
  requestMagicLink,
  verifyMagicLink,
} from '@/lib/api';

type ApiStatus = 'loading' | 'ready' | 'unavailable';
type AuthMode = 'remote' | 'local' | 'anonymous';

interface SiteContextValue {
  lang: Lang;
  apiStatus: ApiStatus;
  authMode: AuthMode;
  setLang: Dispatch<SetStateAction<Lang>>;
  t: Dict;
  ads: Ad[];
  sharedAds: Ad[];
  localAdCount: number;
  addAd: (input: NewAdInput) => Promise<Ad>;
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
  favs: Set<AdId>;
  toggleFav: (id: AdId) => void;
  user: string;
  signIn: (email: string) => Promise<void>;
  signOut: () => Promise<void>;
  completeSignIn: (token: string) => Promise<void>;
}

const SiteContext = createContext<SiteContextValue | null>(null);

type StorageKey = 'lang' | 'favourites' | 'user' | 'ads' | 'session';

const storageKeys: Record<StorageKey, { current: string; legacy: string }> = {
  lang: { current: 'davipromo-lang', legacy: 'market-lang' },
  favourites: { current: 'davipromo-favs', legacy: 'market-favs' },
  user: { current: 'davipromo-user', legacy: 'market-user' },
  ads: { current: 'davipromo-ads', legacy: 'market-ads' },
  session: { current: 'davipromo-session', legacy: 'market-session' },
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

function readFavourites(): Set<AdId> {
  try {
    const raw = readStorage('favourites');
    if (!raw) return new Set();
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return new Set();
    return new Set(
      parsed.filter((id): id is AdId => typeof id === 'number' || typeof id === 'string'),
    );
  } catch {
    return new Set();
  }
}

function isStoredAd(value: unknown): value is Ad {
  if (!value || typeof value !== 'object') return false;
  const ad = value as Record<string, unknown>;
  const title = ad.title as Record<string, unknown> | undefined;
  return (
    (typeof ad.id === 'number' || typeof ad.id === 'string') &&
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
  const [apiStatus, setApiStatus] = useState<ApiStatus>('loading');
  const [authMode, setAuthMode] = useState<AuthMode>(() => {
    if (readStorage('session')) return 'remote';
    return readStorage('user') ? 'local' : 'anonymous';
  });
  const [customAds, setCustomAds] = useState<Ad[]>(readCustomAds);
  const [remoteAds, setRemoteAds] = useState<Ad[]>([]);
  const [query, setQuery] = useState('');
  const [city, setCity] = useState('');
  const [category, setCategory] = useState<CategoryKey>('All');
  const [sort, setSort] = useState<SortKey>('new');
  const [conditions, setConditions] = useState<ConditionState>(initialConditions);
  const [verifiedOnly, setVerifiedOnly] = useState(false);
  const [sellerTypes, setSellerTypes] = useState<SellerState>(initialSellerTypes);
  const [favs, setFavs] = useState<Set<AdId>>(readFavourites);
  const [user, setUser] = useState<string>(() => readStorage('user') || '');
  const ads = useMemo(() => {
    const localAds = [...customAds, ...ADS];
    const localRemoteIds = new Set(
      localAds
        .map((ad) => ad.remoteId)
        .filter((id): id is number => typeof id === 'number'),
    );
    return [
      ...remoteAds.filter((ad) => ad.remoteId === undefined || !localRemoteIds.has(ad.remoteId)),
      ...localAds,
    ];
  }, [customAds, remoteAds]);

  // Keep device-only demo data out of shared counts and boards when D1 is active.
  const sharedAds = useMemo(
    () => (apiStatus === 'ready' ? remoteAds : ads),
    [apiStatus, remoteAds, ads],
  );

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

  useEffect(() => {
    let active = true;
    getRemoteAds()
      .then((remote) => {
        if (!active) return;
        setRemoteAds(remote);
        setApiStatus('ready');
      })
      .catch(() => {
        if (!active) return;
        setApiStatus('unavailable');
        // The local demo remains usable when no API is configured.
      });
    return () => {
      active = false;
    };
  }, []);

  const toggleFav = useCallback((id: AdId) => {
    setFavs((previous) => {
      const next = new Set(previous);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }, []);

  const addAd = useCallback(async (input: NewAdInput): Promise<Ad> => {
    try {
      const remoteAd = await createRemoteAd(input, readStorage('session') || '');
      setApiStatus('ready');
      setRemoteAds((previous) => [
        remoteAd,
        ...previous.filter((ad) => ad.id !== remoteAd.id),
      ]);
      return remoteAd;
    } catch (error) {
      if (apiStatus === 'ready' || !isApiUnavailable(error)) throw error;
      setApiStatus('unavailable');
    }

    const ad: Ad = {
      id: `local-${Date.now()}`,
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
      sellerName: input.sellerName,
    };
    setCustomAds((previous) => [ad, ...previous]);
    return ad;
  }, [apiStatus]);

  const resetFilters = useCallback(() => {
    setQuery('');
    setCity('');
    setCategory('All');
    setSort('new');
    setConditions(initialConditions());
    setVerifiedOnly(false);
    setSellerTypes(initialSellerTypes());
  }, []);

  const signIn = useCallback(async (email: string): Promise<void> => {
    const value = email.trim();
    if (!value) throw new ApiError(400, 'An email address is required.');
    await requestMagicLink(value);
  }, []);

  const completeSignIn = useCallback(async (token: string) => {
    const session = await verifyMagicLink(token);
    writeStorage('session', session.token);
    writeStorage('user', session.user.email);
    setUser(session.user.email);
    setAuthMode('remote');
  }, []);

  useEffect(() => {
    const token = readStorage('session');
    const legacyUser = readStorage('user');
    if (!token) {
      if (legacyUser) {
        setUser(legacyUser);
        setAuthMode('local');
      } else {
        setUser('');
        setAuthMode('anonymous');
      }
      return;
    }

    let active = true;
    getCurrentUser(token)
      .then((currentUser) => {
        if (!active) return;
        writeStorage('user', currentUser.email);
        setUser(currentUser.email);
        setAuthMode('remote');
      })
      .catch((error) => {
        if (!active) return;
        if (error instanceof ApiError && (error.status === 401 || error.status === 404)) {
          removeStorage('session');
          if (legacyUser) {
            setUser(legacyUser);
            setAuthMode('local');
          } else {
            removeStorage('user');
            setUser('');
            setAuthMode('anonymous');
          }
        }
      });
    return () => {
      active = false;
    };
  }, []);

  const signOut = useCallback(async () => {
    const token = readStorage('session');
    setUser('');
    setAuthMode('anonymous');
    removeStorage('user');
    removeStorage('session');
    if (token) {
      try {
        await logoutRemote(token);
      } catch {
        // The browser session is still cleared if the server is unavailable.
      }
    }
  }, []);

  const filteredAds = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = sharedAds.filter((ad) => {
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
  }, [sharedAds, category, city, conditions, verifiedOnly, sellerTypes, query, sort]);

  const boardAds = useMemo(
    () => [...sharedAds].sort((a, b) => a.minutes - b.minutes).slice(0, 4),
    [sharedAds],
  );

  const value: SiteContextValue = {
    lang,
    apiStatus,
    authMode,
    setLang,
    t,
    ads,
    sharedAds,
    localAdCount: customAds.length,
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
    completeSignIn,
  };

  return <SiteContext.Provider value={value}>{children}</SiteContext.Provider>;
}

export function useSite(): SiteContextValue {
  const context = useContext(SiteContext);
  if (!context) throw new Error('useSite must be used inside SiteProvider');
  return context;
}
