import React from 'react';
import { Phone } from 'lucide-react';
import { SHOWROOM_PHONE, SHOWROOM_PHONE_TEL } from '../types/car';
import { AngelCrestBadge } from './Navbar';

interface FooterProps {
  onOpenStaffAccess: () => void;
}

export const Footer: React.FC<FooterProps> = ({ onOpenStaffAccess }) => {
  return (
    <footer
      id="contact"
      className="relative border-t border-white/[0.1] bg-[#0B1424] pt-16 pb-6 px-4 sm:px-6 lg:px-8 lg:rounded-b-[24px]"
    >
      {/* Brushed brass accent hairline */}
      <div
        aria-hidden="true"
        className="absolute top-0 inset-x-0 h-[1px] bg-gradient-to-r from-transparent via-[#C9A45C]/50 to-transparent"
      />

      <div className="max-w-7xl mx-auto flex flex-col items-center text-center">
        {/* Brand lockup */}
        <div className="inline-flex items-center gap-3">
          <AngelCrestBadge />
          <span
            className="text-2xl font-semibold tracking-[0.09em] uppercase text-[#F8F6F0]"
            style={{ fontFamily: 'Oswald, sans-serif' }}
          >
            Angel Cars
          </span>
        </div>

        {/* Direct Contact Callout */}
        <div className="mt-7 rounded-2xl bg-[#162440] border border-white/[0.12] px-6 py-4 inline-flex flex-col sm:flex-row items-center gap-2 sm:gap-3">
          <span className="text-sm sm:text-base text-[#D1DBEC]">For further info contact:</span>
          <a
            href={SHOWROOM_PHONE_TEL}
            className="inline-flex items-center gap-2 font-mono text-lg sm:text-xl font-semibold text-[#E6CB8E] hover:text-[#F8F6F0] transition-colors py-1"
          >
            <Phone className="w-4 h-4 text-[#E11D25]" aria-hidden="true" />
            <span className="tabular-nums">{SHOWROOM_PHONE}</span>
          </a>
        </div>

        {/* Tagline */}
        <p className="mt-5 text-sm text-[#B6C2D9] max-w-md leading-relaxed">
          Hand-selected pre-owned automobiles · Transparent specifications and personal service for
          every mile.
        </p>

        <p className="mt-7 text-xs text-[#B6C2D9]/60">
          &copy; {new Date().getFullYear()} Angel Cars. All rights reserved.
        </p>

        {/* Hidden Staff Entry Point: 8px subtle dot inside a 44x44px transparent button */}
        <div className="mt-3 flex justify-center">
          <button
            type="button"
            onClick={onOpenStaffAccess}
            aria-label="Staff access"
            className="w-11 h-11 min-w-[44px] min-h-[44px] inline-flex items-center justify-center rounded-full bg-transparent focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#C9A45C]"
          >
            <span
              aria-hidden="true"
              className="w-2 h-2 rounded-full bg-white/[0.12] hover:bg-white/[0.3] transition-colors"
            />
          </button>
        </div>
      </div>
    </footer>
  );
};
