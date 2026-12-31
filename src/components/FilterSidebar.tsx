import type {
  Ad,
  CategoryKey,
  ConditionKey,
  ConditionState,
  SellerState,
  SellerType,
} from '@/lib/data';
import { CATEGORIES, fmtCount } from '@/lib/data';
import type { Dict, Lang } from '@/lib/i18n';
import { cn } from '@/lib/utils';

export type { ConditionState, SellerState } from '@/lib/data';

interface FilterSidebarProps {
  lang: Lang;
  t: Dict;
  ads: Ad[];
  activeCategory: CategoryKey;
  onCategory: (cat: CategoryKey) => void;
  conditions: ConditionState;
  onCondition: (key: ConditionKey) => void;
  verifiedOnly: boolean;
  onVerifiedOnly: (v: boolean) => void;
  sellerTypes: SellerState;
  onSellerType: (key: SellerType) => void;
}

const eyebrowCls =
  'block font-mono text-[10.5px] tracking-[.18em] text-signal uppercase';
const checkCls =
  'flex cursor-pointer items-center gap-[9px] px-0.5 py-[5px] text-sm font-light text-[#4f4436]';

export function FilterSidebar({
  lang,
  t,
  ads,
  activeCategory,
  onCategory,
  conditions,
  onCondition,
  verifiedOnly,
  onVerifiedOnly,
  sellerTypes,
  onSellerType,
}: FilterSidebarProps) {
  const condRows: Array<[ConditionKey, string]> = [
    ['new', t.condNew],
    ['like', t.condLike],
    ['used', t.condUsed],
  ];
  const sellerRows: Array<[SellerType, string]> = [
    ['business', t.business],
    ['private', t.privateS],
  ];

  return (
    <aside className="glass sticky top-[92px] p-5 max-[960px]:static">
      <span className={cn(eyebrowCls, 'mb-3')}>{t.filter}</span>
      <h3 className="mb-0.5 font-serif text-[24px] font-medium">{t.categories}</h3>
      <div className="mt-2">
        {CATEGORIES.map((cat) => {
          const isActive = activeCategory === cat.key;
          return (
            <button
              key={cat.key}
              type="button"
              onClick={() => onCategory(cat.key)}
              aria-pressed={isActive}
              className={cn(
                'flex w-full cursor-pointer items-center justify-between gap-2.5 rounded-[11px] px-2.5 py-[9px] text-left text-[14.5px] transition',
                isActive
                  ? 'bg-board text-goldlight'
                  : 'text-ink hover:bg-cream2/70',
              )}
            >
              <span>{cat.name[lang]}</span>
              <span
                className={cn(
                  'font-mono text-[11px] tabular-nums',
                  isActive ? 'text-goldlight' : 'text-signal',
                )}
              >
                {fmtCount(
                  cat.key === 'All'
                    ? ads.length
                    : ads.filter((ad) => ad.cat === cat.key).length,
                  lang,
                )}
              </span>
            </button>
          );
        })}
      </div>

      <div className="mt-4 border-t border-[rgba(44,37,29,.18)] pt-4">
        <span className={cn(eyebrowCls, 'mb-2')}>{t.condition}</span>
        {condRows.map(([key, label]) => (
          <label key={key} className={checkCls}>
            <input
              type="checkbox"
              checked={conditions[key]}
              onChange={() => onCondition(key)}
              className="accent-board"
            />
            <span>{label}</span>
          </label>
        ))}
      </div>

      <div className="mt-3 border-t border-[rgba(44,37,29,.18)] pt-4">
        <span className={cn(eyebrowCls, 'mb-2')}>{t.seller}</span>
        <label className={checkCls}>
          <input
            type="checkbox"
            checked={verifiedOnly}
            onChange={(e) => onVerifiedOnly(e.target.checked)}
            className="accent-board"
          />
          <span>{t.verifiedOnly}</span>
        </label>
        {sellerRows.map(([key, label]) => (
          <label key={key} className={checkCls}>
            <input
              type="checkbox"
              checked={sellerTypes[key]}
              onChange={() => onSellerType(key)}
              className="accent-board"
            />
            <span>{label}</span>
          </label>
        ))}
      </div>
    </aside>
  );
}
