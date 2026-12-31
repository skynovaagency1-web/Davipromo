import { useCallback, useEffect, useState } from 'react';
import { ChevronLeft, ChevronRight, MapPin } from 'lucide-react';
import { cn } from '@/lib/utils';

/**
 * CarouselSqueeze — a horizontal "squeeze" strip of category slides.
 *
 * One slide is expanded at a time; the others collapse to thin slats
 * (slatWidth * 8 px) showing a sliver of their photo and a vertical label.
 * Hovering/focusing a slat grows it and squeezes the others. The content
 * (title, description, action button, city overlay) fades in on the active
 * slide. Honours prefers-reduced-motion (no auto-advance, instant growth).
 *
 * NOTE: built to the documented settings/API of the supplied
 * carousel-squeeze.tsx spec (height/gap/slatGap/slatWidth/radius/duration/
 * hoverGrow/autoplay/controls/accent/accentForeground). Drop the verbatim
 * component over this file later — consumers only use these props.
 */
export interface CarouselSlideData {
  id: string;
  image: string;
  city?: string;
  title: string;
  description?: string;
  actionLabel?: string;
}

export interface CarouselSqueezeProps {
  slides: CarouselSlideData[];
  /** Strip height in px. */
  height?: number;
  /** Vertical spacing reserved around the controls row (px). */
  gap?: number;
  /** Gap between slats (px). */
  slatGap?: number;
  /** Base slat width unit — collapsed width is slatWidth * 8 px. */
  slatWidth?: number;
  /** Corner radius of each slide (px). */
  radius?: number;
  /** Grow/shrink animation duration (ms). */
  duration?: number;
  /** Expand the slide under the pointer/focus. */
  hoverGrow?: boolean;
  /** Advance automatically (pauses on hover, disabled with reduced motion). */
  autoplay?: boolean;
  /** Show prev/next controls + progress. */
  controls?: boolean;
  /** Accent colour for the action button + progress bar. */
  accent?: string;
  /** Foreground colour rendered on the accent. */
  accentForeground?: string;
  /** Called when a slide's action button is clicked. */
  onAction?: (slide: CarouselSlideData) => void;
  previousLabel?: string;
  nextLabel?: string;
  className?: string;
}

export function CarouselSqueeze({
  slides,
  height = 320,
  gap = 16,
  slatGap = 8,
  slatWidth = 8,
  radius = 12,
  duration = 1000,
  hoverGrow = true,
  autoplay = false,
  controls = true,
  accent = '#c9a47e',
  accentForeground = '#2c251d',
  onAction,
  previousLabel = 'Previous',
  nextLabel = 'Next',
  className,
}: CarouselSqueezeProps) {
  const [active, setActive] = useState(0);
  const [hovering, setHovering] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const update = () => setReducedMotion(mq.matches);
    update();
    mq.addEventListener('change', update);
    return () => mq.removeEventListener('change', update);
  }, []);

  const count = slides.length;
  const goTo = useCallback(
    (i: number) => setActive(((i % count) + count) % count),
    [count],
  );
  const next = useCallback(() => goTo(active + 1), [active, goTo]);
  const prev = useCallback(() => goTo(active - 1), [active, goTo]);

  useEffect(() => {
    if (!autoplay || hovering || reducedMotion || count < 2) return;
    const id = window.setInterval(() => {
      setActive((i) => (i + 1) % count);
    }, 3800);
    return () => window.clearInterval(id);
  }, [autoplay, hovering, reducedMotion, count]);

  if (count === 0) return null;

  const collapsed = Math.max(44, slatWidth * 8);
  const growMs = reducedMotion ? 0 : duration;

  return (
    <div className={className}>
      <div
        className="flex"
        style={{ height, gap: slatGap }}
        onMouseEnter={() => setHovering(true)}
        onMouseLeave={() => setHovering(false)}
      >
        {slides.map((slide, i) => {
          const isActive = i === active;
          return (
            <div
              key={slide.id}
              role="button"
              tabIndex={0}
              aria-label={slide.title}
              aria-current={isActive}
              onClick={() => setActive(i)}
              onMouseEnter={() => hoverGrow && setActive(i)}
              onFocus={() => setActive(i)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  setActive(i);
                }
              }}
              className="group relative cursor-pointer overflow-hidden outline-none focus-visible:ring-2 focus-visible:ring-[#c9a47e] focus-visible:ring-offset-2"
              style={{
                flexGrow: isActive ? 1 : 0,
                flexShrink: 1,
                flexBasis: isActive ? '0%' : collapsed,
                borderRadius: radius,
                transition: `flex-grow ${growMs}ms cubic-bezier(.22,1,.36,1)`,
              }}
            >
              <img
                src={slide.image}
                alt={slide.title}
                loading="lazy"
                draggable={false}
                className="absolute inset-0 h-full w-full object-cover transition-transform duration-700"
                style={{ transform: isActive ? 'scale(1.02)' : 'scale(1.08)' }}
              />
              <div
                className="absolute inset-0 transition-opacity duration-500"
                style={{
                  background:
                    'linear-gradient(180deg, rgba(20,14,8,.05) 40%, rgba(20,14,8,.78) 100%)',
                  opacity: isActive ? 1 : 0.72,
                }}
              />

              {/* Collapsed slat label */}
              <span
                aria-hidden="true"
                className={cn(
                  'absolute bottom-4 left-1/2 -translate-x-1/2 font-mono text-[10px] whitespace-nowrap text-cream uppercase transition-opacity duration-300',
                  isActive && 'opacity-0',
                )}
                style={{ writingMode: 'vertical-rl', letterSpacing: '.18em' }}
              >
                {slide.title}
              </span>

              {/* City overlay */}
              {slide.city && (
                <span
                  className={cn(
                    'absolute top-3 right-3 inline-flex items-center gap-1.5 rounded-full bg-[rgba(44,37,29,.85)] px-3 py-1.5 font-mono text-[10px] tracking-[.12em] text-goldlight uppercase transition-all duration-500',
                    isActive ? 'translate-y-0 opacity-100' : '-translate-y-1 opacity-0',
                  )}
                >
                  <MapPin className="size-3" />
                  {slide.city}
                </span>
              )}

              {/* Active slide content */}
              <div
                className={cn(
                  'absolute right-0 bottom-0 left-0 p-5 transition-all duration-500',
                  isActive
                    ? 'translate-y-0 opacity-100 delay-100'
                    : 'pointer-events-none translate-y-3 opacity-0',
                )}
              >
                <h3 className="font-serif text-[26px] leading-[1.05] text-cream">
                  {slide.title}
                </h3>
                {slide.description && (
                  <p className="mt-1.5 line-clamp-2 max-w-[420px] text-sm font-light text-cream/75">
                    {slide.description}
                  </p>
                )}
                {slide.actionLabel && onAction && (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onAction(slide);
                    }}
                    className="mt-3.5 inline-flex items-center gap-2 rounded-full px-4 py-2 text-[13px] font-semibold transition hover:brightness-105"
                    style={{ background: accent, color: accentForeground }}
                  >
                    {slide.actionLabel}
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {controls && count > 1 && (
        <div
          className="flex items-center justify-between gap-4"
          style={{ marginTop: Math.round(gap / 2) }}
        >
          <div className="h-[3px] w-full max-w-[200px] overflow-hidden rounded-full bg-[rgba(44,37,29,.15)]">
            <div
              className="h-full rounded-full transition-all duration-500"
              style={{
                width: `${((active + 1) / count) * 100}%`,
                background: accent,
              }}
            />
          </div>
          <span className="font-mono text-[11px] tracking-[.12em] text-muted tabular-nums">
            {active + 1} / {count}
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              aria-label={previousLabel}
              onClick={prev}
              className="grid size-9 cursor-pointer place-items-center rounded-full border border-[rgba(44,37,29,.18)] bg-cream2/85 text-ink transition hover:bg-cream2"
            >
              <ChevronLeft className="size-4" />
            </button>
            <button
              type="button"
              aria-label={nextLabel}
              onClick={next}
              className="grid size-9 cursor-pointer place-items-center rounded-full border border-[rgba(44,37,29,.18)] bg-cream2/85 text-ink transition hover:bg-cream2"
            >
              <ChevronRight className="size-4" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
