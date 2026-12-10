import React from 'react';
import { motion } from 'motion/react';
import { ArrowDown, Phone, Search, X } from 'lucide-react';
import { SHOWROOM_PHONE, SHOWROOM_PHONE_TEL } from '../types/car';

interface HeroSectionProps {
  searchQuery: string;
  onSearchChange: (value: string) => void;
  filteredCount: number;
  loading: boolean;
}

const QUICK_SEARCHES = ['Diesel', 'Petrol', 'Mercedes', 'BMW', 'Toyota', '2024'];

export const HeroSection: React.FC<HeroSectionProps> = ({
  searchQuery,
  onSearchChange,
  filteredCount,
  loading,
}) => {
  const countLabel = loading
    ? 'Loading inventory...'
    : `${filteredCount} ${filteredCount === 1 ? 'car' : 'cars'}${
        searchQuery.trim() ? ` matching "${searchQuery.trim()}"` : ' in showroom'
      }`;

  return (
    <section
      id="home"
      className="relative overflow-hidden border-b border-[#C9A45C]/20 bg-[#0F1A2E]"
    >
      {/* Cinematic Showroom Photography with Luminous Midnight Sapphire Lighting */}
      <div className="absolute inset-0 pointer-events-none select-none">
        <img
          src="/src/assets/images/hero_showroom_backdrop_1796626319220.jpg"
          alt="Angel Cars architectural luxury car showroom"
          referrerPolicy="no-referrer"
          className="w-full h-full object-cover object-right sm:object-center opacity-60 scale-[1.01] mix-blend-luminosity"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-[#0F1A2E] via-[#13223E]/86 to-[#16294B]/40" />
        <div className="absolute inset-0 bg-gradient-to-t from-[#0F1A2E] via-transparent to-[#0F1A2E]/60" />
        <div
          className="absolute -top-24 left-0 w-[38rem] h-[24rem] opacity-45 blur-3xl"
          style={{
            background:
              'radial-gradient(circle, rgba(59,130,246,0.28) 0%, rgba(201,164,92,0.18) 55%, transparent 75%)',
          }}
        />
      </div>

      {/* Subtle architectural corner hairlines inside Hero */}
      <div
        aria-hidden="true"
        className="pointer-events-none hidden sm:block absolute inset-5 border border-[#C9A45C]/[0.14] rounded-xl"
      >
        <span className="absolute -top-[1px] -left-[1px] w-7 h-7 border-t-2 border-l-2 border-[#E6CB8E]/65 rounded-tl-xl" />
        <span className="absolute -top-[1px] -right-[1px] w-7 h-7 border-t-2 border-r-2 border-[#E6CB8E]/65 rounded-tr-xl" />
        <span className="absolute -bottom-[1px] -left-[1px] w-7 h-7 border-b-2 border-l-2 border-[#E6CB8E]/65 rounded-bl-xl" />
        <span className="absolute -bottom-[1px] -right-[1px] w-7 h-7 border-b-2 border-r-2 border-[#E6CB8E]/65 rounded-br-xl" />
      </div>

      <div className="relative max-w-7xl mx-auto px-5 sm:px-10 lg:px-14 py-16 sm:py-24 lg:py-28">
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
          className="max-w-2xl"
        >
          {/* Editorial Eyebrow */}
          <div className="flex items-center gap-3 text-xs sm:text-sm font-medium tracking-[0.2em] uppercase text-[#E6CB8E]">
            <span className="h-[1.5px] w-8 bg-[#E11D25]" aria-hidden="true" />
            <span>Angel Cars Exclusive Showroom</span>
          </div>

          {/* Dominant Display Headline */}
          <h1
            className="mt-4 text-[#F8F6F0] font-semibold tracking-tight leading-[1.03]"
            style={{
              fontSize: 'clamp(2.5rem, 5.4vw, 4.6rem)',
              textWrap: 'balance',
            }}
          >
            Driven By Craft.{' '}
            <span className="text-brass-metallic">Selected For The Road.</span>
          </h1>

          <p className="mt-5 text-base sm:text-lg text-[#D1DBEC] max-w-xl leading-relaxed">
            Discover curated sedans, executive SUVs, and daily drivers with multi-angle photography
            and direct showroom service.
          </p>

          {/* Elevated Command Search Bar (Synced with Navbar) */}
          <div className="mt-8">
            <label htmlFor="hero-search-input" className="sr-only">
              Search showroom inventory
            </label>
            <div className="relative flex items-center rounded-2xl p-[1px] bg-gradient-to-r from-[#E6CB8E]/60 via-white/20 to-[#C9A45C]/30 shadow-2xl shadow-[#050B18]/70 focus-within:from-[#E11D25] focus-within:via-[#E6CB8E] focus-within:to-[#C9A45C]/70 transition-all">
              <div className="relative flex items-center w-full rounded-[15px] bg-[#14223B]/95 backdrop-blur-md">
                <Search
                  className="w-5 h-5 text-[#E6CB8E] absolute left-4 pointer-events-none"
                  aria-hidden="true"
                />
                <input
                  id="hero-search-input"
                  type="search"
                  value={searchQuery}
                  onChange={(e) => onSearchChange(e.target.value)}
                  placeholder="Search brand, model, year, fuel, price, or km..."
                  className="w-full min-h-[58px] pl-12 pr-12 rounded-[15px] bg-transparent text-base text-[#F8F6F0] placeholder:text-[#B6C2D9]/75 focus:outline-none"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => onSearchChange('')}
                    aria-label="Clear search query"
                    className="absolute right-1.5 min-w-[44px] min-h-[44px] inline-flex items-center justify-center rounded-xl text-[#B6C2D9] hover:text-[#F8F6F0] hover:bg-white/10 transition-colors"
                  >
                    <X className="w-5 h-5" />
                  </button>
                )}
              </div>
            </div>

            {/* Interactive Quick Filter Shortcuts */}
            <div className="mt-3.5 flex flex-wrap items-center gap-2">
              <span className="text-xs text-[#B6C2D9] mr-1">Quick search:</span>
              {QUICK_SEARCHES.map((term) => {
                const isActive = searchQuery.trim().toLowerCase() === term.toLowerCase();
                return (
                  <button
                    key={term}
                    type="button"
                    onClick={() => onSearchChange(isActive ? '' : term)}
                    className={`min-h-[36px] px-3 rounded-lg text-xs font-medium transition-colors border ${
                      isActive
                        ? 'bg-[#E11D25] border-[#E11D25] text-white'
                        : 'bg-[#182847]/85 border-white/14 text-[#D1DBEC] hover:border-[#C9A45C]/65 hover:text-[#F8F6F0]'
                    }`}
                  >
                    {term}
                  </button>
                );
              })}
            </div>

            {/* Live Count + Direct Showroom Actions */}
            <div className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-3 text-sm">
              <span
                className="font-mono tabular-nums text-[#E6CB8E] font-medium"
                aria-live="polite"
              >
                {countLabel}
              </span>
              <span aria-hidden="true" className="text-white/25">
                ·
              </span>
              <a
                href="#inventory"
                className="inline-flex items-center gap-1.5 text-[#F8F6F0] hover:text-[#E6CB8E] font-medium transition-colors py-1"
              >
                <span>Browse Inventory</span>
                <ArrowDown className="w-3.5 h-3.5 text-[#E11D25]" aria-hidden="true" />
              </a>
              <span aria-hidden="true" className="text-white/25 hidden sm:inline">
                ·
              </span>
              <a
                href={SHOWROOM_PHONE_TEL}
                className="inline-flex items-center gap-1.5 text-[#D1DBEC] hover:text-[#F8F6F0] transition-colors py-1"
              >
                <Phone className="w-3.5 h-3.5 text-[#E11D25]" aria-hidden="true" />
                <span className="font-mono tabular-nums">{SHOWROOM_PHONE}</span>
              </a>
            </div>
          </div>
        </motion.div>
      </div>
    </section>
  );
};
