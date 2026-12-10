import React, { useEffect, useState } from 'react';
import { Download, PlusSquare, Search, Share, Smartphone, X } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

interface NavbarProps {
  searchQuery: string;
  onSearchChange: (value: string) => void;
  onNotify: (message: string, variant: 'success' | 'error' | 'info' | 'warning') => void;
}

export const AngelCrestBadge: React.FC<{ size?: 'sm' | 'md' }> = ({ size = 'md' }) => {
  const dim = size === 'sm' ? 'w-9 h-9' : 'w-10 h-10';
  return (
    <span
      aria-hidden="true"
      className={`relative inline-flex items-center justify-center ${dim} rounded-lg bg-gradient-to-b from-[#21355C] to-[#13213B] border border-[#C9A45C]/65 shadow-inner overflow-hidden shrink-0`}
    >
      <span
        className="text-[15px] font-bold tracking-[0.06em] leading-none"
        style={{ fontFamily: 'Oswald, sans-serif' }}
      >
        <span className="text-[#F8F6F0]">A</span>
        <span className="text-[#E6CB8E]">C</span>
      </span>
      <span className="absolute top-0 inset-x-0 h-[1px] bg-gradient-to-r from-transparent via-[#E6CB8E]/60 to-transparent" />
      <span className="absolute bottom-0 inset-x-1.5 h-[2.5px] rounded-full bg-[#E11D25]" />
    </span>
  );
};

export const Navbar: React.FC<NavbarProps> = ({ searchQuery, onSearchChange, onNotify }) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showInstallModal, setShowInstallModal] = useState(false);

  useEffect(() => {
    if (!showInstallModal) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setShowInstallModal(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [showInstallModal]);

  const handleInstallClick = async () => {
    if (isInstallable) {
      const outcome = await install();
      if (outcome === 'accepted') {
        onNotify('Angel Cars is being installed on your device.', 'success');
      } else if (outcome === 'dismissed') {
        onNotify('Install cancelled. You can install anytime from the top bar.', 'info');
      }
      return;
    }
    setShowInstallModal(true);
  };

  return (
    <>
      <header className="sticky top-0 z-40 bg-[#0F1A2E]/86 backdrop-blur-2xl border-b border-white/[0.1] safe-top lg:rounded-t-[24px]">
        {/* Subtle brass top sheen */}
        <div
          aria-hidden="true"
          className="h-[1px] w-full bg-gradient-to-r from-transparent via-[#C9A45C]/50 to-transparent"
        />

        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between gap-4 sm:gap-6 h-16 sm:h-[72px]">
            {/* Zone 1: Brand Lockup */}
            <a
              href="#home"
              className="inline-flex items-center gap-3 whitespace-nowrap shrink-0 group focus-visible:rounded-lg"
            >
              <AngelCrestBadge />
              <span
                className="text-xl sm:text-[22px] font-semibold tracking-[0.09em] uppercase text-[#F8F6F0] group-hover:text-[#E6CB8E] transition-colors"
                style={{ fontFamily: 'Oswald, sans-serif' }}
              >
                Angel Cars
              </span>
            </a>

            {/* Zone 2: Desktop Navigation Links */}
            <nav
              aria-label="Primary navigation"
              className="hidden md:flex items-center gap-8 text-sm font-medium text-[#B6C2D9]"
            >
              {[
                { href: '#home', label: 'Home' },
                { href: '#inventory', label: 'Inventory' },
                { href: '#contact', label: 'Contact' },
              ].map((item) => (
                <a
                  key={item.href}
                  href={item.href}
                  className="relative py-2 hover:text-[#F8F6F0] transition-colors whitespace-nowrap shrink-0 after:content-[''] after:absolute after:left-0 after:bottom-0 after:h-[2px] after:w-0 after:bg-[#E11D25] hover:after:w-full after:transition-all after:duration-200"
                >
                  {item.label}
                </a>
              ))}
            </nav>

            {/* Desktop Live Search Bar */}
            <div className="hidden md:flex items-center flex-1 max-w-sm">
              <div className="relative w-full group">
                <Search
                  className="w-4 h-4 text-[#B6C2D9] group-focus-within:text-[#E6CB8E] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none transition-colors"
                  aria-hidden="true"
                />
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => onSearchChange(e.target.value)}
                  placeholder="Search brand, model, fuel, year..."
                  aria-label="Search vehicles in showroom"
                  className="w-full h-11 pl-10 pr-9 rounded-xl bg-[#162440]/90 border border-white/12 text-sm text-[#F8F6F0] placeholder:text-[#B6C2D9]/65 focus:border-[#C9A45C]/75 focus:bg-[#1B2C4D] focus:outline-none transition-all"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => onSearchChange('')}
                    aria-label="Clear search"
                    className="absolute right-1 top-1/2 -translate-y-1/2 w-9 h-9 inline-flex items-center justify-center rounded-lg text-[#B6C2D9] hover:text-[#F8F6F0]"
                  >
                    <X className="w-4 h-4" />
                  </button>
                )}
              </div>
            </div>

            {/* Zone 3: Install App Primary Action */}
            {!isInstalled && (
              <button
                type="button"
                onClick={handleInstallClick}
                className="brake-btn inline-flex items-center justify-center gap-2 min-h-[44px] px-4 sm:px-5 rounded-xl text-white text-sm font-medium whitespace-nowrap shrink-0 transition-transform duration-150 active:scale-[0.98]"
              >
                <Download className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>Install App</span>
              </button>
            )}
          </div>

          {/* Mobile Full-Width Search Row */}
          <div className="md:hidden pb-3">
            <div className="relative w-full">
              <Search
                className="w-4 h-4 text-[#E6CB8E] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => onSearchChange(e.target.value)}
                placeholder="Search brand, model, year, fuel..."
                aria-label="Search vehicles"
                className="w-full min-h-[44px] pl-10 pr-10 rounded-xl bg-[#162440] border border-white/14 text-sm text-[#F8F6F0] placeholder:text-[#B6C2D9]/70 focus:border-[#C9A45C] focus:outline-none transition-colors"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => onSearchChange('')}
                  aria-label="Clear search"
                  className="absolute right-0.5 top-1/2 -translate-y-1/2 min-w-[44px] min-h-[44px] inline-flex items-center justify-center text-[#B6C2D9] hover:text-[#F8F6F0]"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>
          </div>
        </div>
      </header>

      {/* Install Guide Modal */}
      {showInstallModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="install-guide-title"
          onClick={() => setShowInstallModal(false)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#070D1A]/80 backdrop-blur-md p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md rounded-2xl bg-[#162440] border border-[#C9A45C]/35 p-6 shadow-2xl"
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <h2
                  id="install-guide-title"
                  className="text-2xl font-semibold tracking-wide text-[#F8F6F0]"
                >
                  {isIOS ? 'Install on iPhone / iPad' : 'Install Angel Cars App'}
                </h2>
                <p className="mt-1 text-sm text-[#B6C2D9]">
                  Add Angel Cars to your home screen for instant app-like browsing.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowInstallModal(false)}
                aria-label="Close install instructions"
                className="min-w-[44px] min-h-[44px] -mr-2 -mt-2 inline-flex items-center justify-center rounded-lg text-[#B6C2D9] hover:text-[#F8F6F0] hover:bg-white/10 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {isIOS ? (
              <ol className="mt-5 space-y-4 text-sm text-[#F8F6F0]">
                <li className="flex items-start gap-3">
                  <span className="shrink-0 w-7 h-7 rounded-md bg-[#1E3156] border border-[#C9A45C]/45 text-[#E6CB8E] font-mono text-xs flex items-center justify-center">
                    1
                  </span>
                  <div className="pt-0.5">
                    Tap the{' '}
                    <span className="inline-flex items-center gap-1 font-semibold text-[#E6CB8E]">
                      <Share className="w-4 h-4" aria-hidden="true" /> Share
                    </span>{' '}
                    button in Safari&apos;s toolbar.
                  </div>
                </li>
                <li className="flex items-start gap-3">
                  <span className="shrink-0 w-7 h-7 rounded-md bg-[#1E3156] border border-[#C9A45C]/45 text-[#E6CB8E] font-mono text-xs flex items-center justify-center">
                    2
                  </span>
                  <div className="pt-0.5">
                    Scroll down and tap{' '}
                    <span className="inline-flex items-center gap-1 font-semibold text-[#E6CB8E]">
                      <PlusSquare className="w-4 h-4" aria-hidden="true" /> Add to Home Screen
                    </span>
                    .
                  </div>
                </li>
                <li className="flex items-start gap-3">
                  <span className="shrink-0 w-7 h-7 rounded-md bg-[#1E3156] border border-[#C9A45C]/45 text-[#E6CB8E] font-mono text-xs flex items-center justify-center">
                    3
                  </span>
                  <div className="pt-0.5">
                    Tap <span className="font-semibold text-[#F8F6F0]">Add</span> to launch Angel
                    Cars full-screen anytime.
                  </div>
                </li>
              </ol>
            ) : (
              <div className="mt-5 space-y-3 text-sm text-[#B6C2D9] leading-relaxed">
                <div className="flex items-start gap-3 rounded-xl bg-[#0F1A2E] border border-white/12 p-3.5">
                  <Smartphone
                    className="w-5 h-5 text-[#E6CB8E] shrink-0 mt-0.5"
                    aria-hidden="true"
                  />
                  <p>
                    <strong className="text-[#F8F6F0]">Android / Chrome:</strong> Open the browser
                    menu (&#8942;) and tap <strong className="text-[#F8F6F0]">Install app</strong> or{' '}
                    <strong className="text-[#F8F6F0]">Add to Home screen</strong>.
                  </p>
                </div>
                <div className="flex items-start gap-3 rounded-xl bg-[#0F1A2E] border border-white/12 p-3.5">
                  <Share className="w-5 h-5 text-[#E6CB8E] shrink-0 mt-0.5" aria-hidden="true" />
                  <p>
                    <strong className="text-[#F8F6F0]">iPhone / Safari:</strong> Tap{' '}
                    <strong className="text-[#F8F6F0]">Share</strong>, then select{' '}
                    <strong className="text-[#F8F6F0]">Add to Home Screen</strong>.
                  </p>
                </div>
              </div>
            )}

            <button
              type="button"
              onClick={() => setShowInstallModal(false)}
              className="mt-6 w-full min-h-[44px] rounded-xl bg-[#22365C] hover:bg-[#2B4370] text-[#F8F6F0] text-sm font-medium transition-colors"
            >
              Got it
            </button>
          </div>
        </div>
      )}
    </>
  );
};
