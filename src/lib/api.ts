import { CAT_IMAGES, CATEGORIES, TAGS } from '@/lib/data';
import type {
  Ad,
  CategoryKey,
  ConditionKey,
  NewAdInput,
  SellerType,
} from '@/lib/data';

export class ApiError extends Error {
  status: number;

  constructor(status: number, message: string) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
  }
}

export function isApiUnavailable(error: unknown): boolean {
  return (
    error instanceof ApiError &&
    (error.status === 0 || error.status === 404 || error.status === 503)
  );
}

async function apiRequest<T>(path: string, init: RequestInit = {}): Promise<T> {
  const headers = new Headers(init.headers);
  headers.set('accept', 'application/json');
  if (init.body && !headers.has('content-type')) headers.set('content-type', 'application/json');

  let response: Response;
  try {
    response = await fetch(path, { ...init, headers });
  } catch {
    throw new ApiError(0, 'The API is unavailable.');
  }

  const contentType = response.headers.get('content-type') || '';
  if (!contentType.includes('application/json')) {
    throw new ApiError(
      response.ok ? 0 : response.status,
      response.ok ? 'The API is unavailable.' : 'The request could not be completed.',
    );
  }
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new ApiError(
      response.status,
      typeof data.error === 'string' ? data.error : 'The request could not be completed.',
    );
  }
  return data as T;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value && typeof value === 'object');
}

export function mapApiAd(value: unknown): Ad | null {
  if (!isRecord(value) || !isRecord(value.title)) return null;
  const id = value.id;
  const titleFr = value.title.fr;
  const titleEn = value.title.en;
  const cat = value.cat;
  const condition = value.condition;
  const seller = value.seller;
  const tag = value.tag;
  if (
    (typeof id !== 'string' && typeof id !== 'number') ||
    typeof titleFr !== 'string' ||
    typeof titleEn !== 'string' ||
    typeof value.price !== 'number' ||
    typeof value.city !== 'string' ||
    typeof cat !== 'string' ||
    cat === 'All' ||
    !CATEGORIES.some((category) => category.key === cat) ||
    !['new', 'like', 'used'].includes(String(condition)) ||
    !['private', 'business'].includes(String(seller)) ||
    typeof tag !== 'string' ||
    !Object.prototype.hasOwnProperty.call(TAGS, tag)
  ) {
    return null;
  }

  const category = cat as Exclude<CategoryKey, 'All'>;
  const description = isRecord(value.description)
    ? {
        fr: typeof value.description.fr === 'string' ? value.description.fr : '',
        en: typeof value.description.en === 'string' ? value.description.en : '',
      }
    : undefined;

  return {
    id,
    remoteId: typeof value.remoteId === 'number' ? value.remoteId : undefined,
    title: { fr: titleFr, en: titleEn },
    description,
    price: value.price,
    per: Boolean(value.per),
    cat: category,
    city: value.city,
    minutes: typeof value.minutes === 'number' ? value.minutes : 0,
    img:
      typeof value.img === 'string' && value.img
        ? value.img
        : CAT_IMAGES[category],
    tag: tag as Ad['tag'],
    condition: condition as ConditionKey,
    verified: Boolean(value.verified),
    seller: seller as SellerType,
    sellerName: typeof value.sellerName === 'string' ? value.sellerName : undefined,
  };
}

export async function getRemoteAds(): Promise<Ad[]> {
  const data = await apiRequest<{ ads: unknown[] }>('/api/ads');
  if (!Array.isArray(data.ads)) return [];
  return data.ads.map(mapApiAd).filter((ad): ad is Ad => ad !== null);
}

export async function createRemoteAd(input: NewAdInput, token = ''): Promise<Ad> {
  const data = await apiRequest<{ ad: unknown }>('/api/ads', {
    method: 'POST',
    headers: token ? { authorization: `Bearer ${token}` } : undefined,
    body: JSON.stringify(input),
  });
  const ad = mapApiAd(data.ad);
  if (!ad) throw new ApiError(502, 'The server returned an invalid ad.');
  return ad;
}

export interface ContactInput {
  name: string;
  email: string;
  subject?: string;
  message: string;
  adId?: Ad['id'];
}

export async function sendContactMessage(input: ContactInput): Promise<{ stored: boolean; emailSent: boolean }> {
  const { adId, ...body } = input;
  const path = adId !== undefined
    ? `/api/ads/${encodeURIComponent(String(adId))}/contact`
    : '/api/contact';
  const data = await apiRequest<{ stored: boolean; emailSent: boolean }>(path, {
    method: 'POST',
    body: JSON.stringify(body),
  });
  return data;
}

export async function requestMagicLink(email: string): Promise<void> {
  await apiRequest<{ ok: boolean }>('/api/auth/request', {
    method: 'POST',
    body: JSON.stringify({ email }),
  });
}

export async function verifyMagicLink(token: string): Promise<{ token: string; user: { email: string } }> {
  return apiRequest<{ token: string; user: { email: string } }>('/api/auth/verify', {
    method: 'POST',
    body: JSON.stringify({ token }),
  });
}

export async function getCurrentUser(token: string): Promise<{ email: string }> {
  const data = await apiRequest<{ user: { email: string } }>('/api/auth/me', {
    headers: { authorization: `Bearer ${token}` },
  });
  return data.user;
}

export async function logoutRemote(token: string): Promise<void> {
  await apiRequest<{ ok: boolean }>('/api/auth/logout', {
    method: 'POST',
    headers: { authorization: `Bearer ${token}` },
  });
}
