'use client';
import { ArrowRight } from 'lucide-react';
import { usePathname } from 'next/navigation';

// The New Year season (the owner, 30 Dec: Christmas off, "New Years ready", grand and premium). Classy and quiet:
// a warm gold glow, a few slow gold sparkles, a gold hairline under the headers, and a banner in the shop.
// Everything here switches itself off after NEW_YEAR_END.
export const NEW_YEAR_END = '2027-01-15';
export const newYear = () => { try { return new Date() <= new Date(NEW_YEAR_END + 'T23:59:59+05:30'); } catch { return false; } };

const SPARK = 'M10 0 C10.8 7.2 12.8 9.2 20 10 C12.8 10.8 10.8 12.8 10 20 C9.2 12.8 7.2 10.8 0 10 C7.2 9.2 9.2 7.2 10 0Z';

export function Sparkle({ className = 'w-4 h-4', style }) {
  return <svg viewBox="0 0 20 20" className={className} style={style} aria-hidden="true"><path d={SPARK} fill="currentColor" /></svg>;
}

// A handful of gold sparkles in fixed places (they never jump about), twinkling slowly. None move for people who turn
// motion off, and none take clicks.
// Kept to the edges of the screen so they frame the page and never sit on text or buttons.
const SPARKS = [[2, 14, 7], [5, 38, 5], [3, 66, 6], [6, 88, 5], [95, 10, 8], [93, 34, 5], [96, 60, 6], [94, 84, 5]];
export function GoldSparkles({ fixed = true, points = SPARKS }) {
  if (!newYear()) return null;
  return <div aria-hidden="true" className={`pointer-events-none ${fixed ? 'fixed' : 'absolute'} inset-0 z-[43] overflow-hidden`}>
    {points.map(([x, y, s], i) => <svg key={i} viewBox="0 0 20 20" className="et-ny-spark absolute"
      style={{ left: `${x}%`, top: `${y}%`, width: s * 2, height: s * 2, animationDelay: `${(i * 1.1) % 7}s`, animationDuration: `${5 + (i % 4)}s` }}>
      <path d={SPARK} fill="#f2d48a" />
    </svg>)}
  </div>;
}

// Placed once in the root layout: the gold glow from the top of the page and the sparkles, on the customer pages only
// (the owner's and team's apps keep a clean, calm work surface: just the gold line under their headers).
export function NewYearLayer() {
  const path = usePathname() || '/';
  if (!newYear() || path.startsWith('/ai') || path.startsWith('/team')) return null;
  return <><div aria-hidden="true" className="et-ny-glow pointer-events-none fixed inset-0 z-[42]" /><GoldSparkles /></>;
}

// The thin gold line under each header while the season lasts.
export function GoldLine() {
  if (!newYear()) return null;
  return <div aria-hidden="true" className="et-gold-line" />;
}

// The banner at the top of the shop: the 250 g pouch, the New Year line, and one tap to the tea.
export function NewYearBanner({ onShop }) {
  if (!newYear()) return null;
  return <section aria-label="Happy New Year from Estate Tea" className="et-ny-banner relative mb-8 sm:mb-12 overflow-hidden rounded-[22px] fade-up">
    <GoldSparkles fixed={false} points={[[4, 6, 6], [56, 8, 7], [93, 7, 6], [96, 36, 5]]} />
    <div className="relative z-10 grid items-center gap-2 px-5 pt-7 pb-6 sm:grid-cols-[1.25fr_.75fr] sm:gap-6 sm:px-12 sm:py-10">
      <div className="order-2 sm:order-1">
        <p className="flex items-center gap-2 text-[10px] sm:text-[11px] uppercase tracking-[.42em] text-[#e2c27f]">
          <Sparkle className="w-3 h-3 text-[#f2d48a]" />Happy New Year</p>
        <h2 className="mt-3 text-[34px] leading-[1.05] sm:text-[56px] font-light text-[#f7efe1]">Here’s to 2027,<br />
          <em className="et-ny-gold font-normal">one fine cup at a time.</em></h2>
        <p className="mt-4 max-w-md text-[15px] leading-relaxed text-[#cfc5b3]">Premium black CTC tea powder from the misty hills of the Nilgiris. Strong, brisk and full-bodied, with a little love from our family to yours.</p>
        <div className="mt-6 flex flex-wrap items-center gap-x-5 gap-y-3">
          <button type="button" onClick={onShop} data-testid="ny-banner-shop"
            className="et-btn-gold inline-flex items-center gap-2 rounded-xl px-6 py-3.5 text-[13px] uppercase tracking-[.2em]">
            Shop our tea <ArrowRight className="w-4 h-4" /></button>
          <a href="https://wa.me/919742668951?text=Hi%20Brew%21%20Happy%20New%20Year" target="_blank" rel="noreferrer"
            className="text-sm text-[#cfc5b3] underline-offset-4 hover:text-[#efbd63] hover:underline">or order on WhatsApp</a>
        </div>
      </div>
      <div className="order-1 sm:order-2 relative mx-auto h-[220px] w-[160px] sm:h-[330px] sm:w-[240px]">
        <div aria-hidden="true" className="absolute inset-x-2 bottom-0 h-8 rounded-[50%] bg-black/60 blur-xl" />
        <img src="/images/estate-packet-250g.webp" alt="A 250 g pouch of Estate Tea" className="relative h-full w-full object-contain drop-shadow-[0_24px_30px_rgba(0,0,0,.55)]" />
      </div>
    </div>
  </section>;
}

// One line on the welcome screen.
export function NewYearRibbon() {
  if (!newYear()) return null;
  return <div className="mt-8 flex flex-col items-center gap-3">
    <div className="flex items-center gap-3" aria-hidden="true">
      <span className="h-px w-12 bg-gradient-to-r from-transparent to-[#d4af37]/70" />
      <Sparkle className="h-4 w-4 text-[#f2d48a]" />
      <span className="h-px w-12 bg-gradient-to-l from-transparent to-[#d4af37]/70" />
    </div>
    <p className="text-[11px] uppercase tracking-[.45em] text-[#e9cf8a]/90">Happy New Year · 2027</p>
  </div>;
}
