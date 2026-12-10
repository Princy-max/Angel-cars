import React from 'react';
import { Phone } from 'lucide-react';
import { SHOWROOM_PHONE, SHOWROOM_PHONE_TEL } from '../types/car';

/**
 * Sleek, visual-first private showroom invitation banner with architectural brass framing.
 * Replaces the earlier numbered text list with a clean, elegant dealership showcase frame.
 */
export const ShowroomExperience: React.FC = () => {
  return (
    <section
      aria-labelledby="private-viewing-heading"
      className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-10 pb-16 sm:pb-24"
    >
      <div className="relative rounded-2xl overflow-hidden border border-[#C9A45C]/35 bg-[#121F38] shadow-2xl shadow-[#050B18]/75">
        {/* Background Cabin Detail Image */}
        <div className="absolute inset-0 pointer-events-none select-none">
          <img
            src="/src/assets/images/showroom_interior_detail_1796628406102.jpg"
            alt="Luxury stitched leather steering wheel and brushed brass cabin detail at Angel Cars"
            referrerPolicy="no-referrer"
            loading="lazy"
            className="w-full h-full object-cover object-center opacity-55"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-[#0B1426]/95 via-[#0F1A2E]/80 to-[#0F1A2E]/40" />
        </div>

        {/* Delicate inner champagne-brass filigree frame */}
        <div
          aria-hidden="true"
          className="pointer-events-none hidden sm:block absolute inset-3.5 border border-[#E6CB8E]/20 rounded-xl"
        >
          <span className="absolute -top-[1px] -left-[1px] w-5 h-5 border-t-2 border-l-2 border-[#E6CB8E]/70 rounded-tl-xl" />
          <span className="absolute -top-[1px] -right-[1px] w-5 h-5 border-t-2 border-r-2 border-[#E6CB8E]/70 rounded-tr-xl" />
          <span className="absolute -bottom-[1px] -left-[1px] w-5 h-5 border-b-2 border-l-2 border-[#E6CB8E]/70 rounded-bl-xl" />
          <span className="absolute -bottom-[1px] -right-[1px] w-5 h-5 border-b-2 border-r-2 border-[#E6CB8E]/70 rounded-br-xl" />
        </div>

        {/* Clean Visual Content */}
        <div className="relative px-6 sm:px-12 py-12 sm:py-16 flex flex-col md:flex-row md:items-center justify-between gap-8">
          <div className="max-w-xl">
            <div className="flex items-center gap-3 text-xs font-medium uppercase tracking-[0.2em] text-[#E6CB8E]">
              <span className="h-[1.5px] w-6 bg-[#E11D25]" aria-hidden="true" />
              <span>Angel Cars Showroom</span>
            </div>
            <h2
              id="private-viewing-heading"
              className="mt-3 text-3xl sm:text-4xl font-semibold text-[#F8F6F0] leading-tight"
              style={{ textWrap: 'balance' }}
            >
              Experience Your Next Drive In Person
            </h2>
            <p className="mt-3 text-sm sm:text-base text-[#D1DBEC] leading-relaxed">
              Call directly to reserve a private viewing, test drive, or inquire about upcoming
              showroom arrivals.
            </p>
          </div>

          <div className="shrink-0 flex flex-col sm:items-end gap-2">
            <a
              href={SHOWROOM_PHONE_TEL}
              className="brake-btn inline-flex items-center justify-center gap-2.5 min-h-[52px] px-7 rounded-xl text-white text-sm sm:text-base font-medium whitespace-nowrap transition-transform duration-150 active:scale-[0.98]"
            >
              <Phone className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>Call {SHOWROOM_PHONE}</span>
            </a>
          </div>
        </div>
      </div>
    </section>
  );
};
