import { useCallback, useEffect, useMemo, useState } from 'react';
import { onAuthStateChanged, signOut, type User } from 'firebase/auth';
import { MotionConfig } from 'motion/react';
import { CarFront, Phone, SearchX, WifiOff } from 'lucide-react';
import { CarCard } from './components/CarCard';
import { CarLightbox } from './components/CarLightbox';
import { ErrorBoundary } from './components/ErrorBoundary';
import { Footer } from './components/Footer';
import { HeroSection } from './components/HeroSection';
import { Navbar } from './components/Navbar';
import { ShowroomExperience } from './components/ShowroomExperience';
import { StaffAuthModal, verifyIsAuthorizedStaff } from './components/StaffAuthModal';
import { StaffPanel } from './components/StaffPanel';
import { ToastContainer } from './components/ToastContainer';
import { auth } from './firebase';
import { useOnlineStatus } from './hooks/useOnlineStatus';
import {
  SHOWROOM_PHONE,
  SHOWROOM_PHONE_TEL,
  type Car,
  type StaffAuthMode,
  type ToastMessage,
  type ToastVariant,
} from './types/car';
import { readLocalCars, subscribeToCloudCars } from './utils/carRepository';

type FuelFilter = 'all' | 'petrol' | 'diesel' | 'electric';
type SortMode = 'newest' | 'year_desc';

function AngelCarsApp() {
  const isOnline = useOnlineStatus();

  const [cloudCars, setCloudCars] = useState<Car[]>([]);
  const [localCars, setLocalCars] = useState<Car[]>(() => readLocalCars());
  const [loadingCloud, setLoadingCloud] = useState<boolean>(true);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [fuelFilter, setFuelFilter] = useState<FuelFilter>('all');
  const [sortMode, setSortMode] = useState<SortMode>('newest');

  // Staff access state — StaffPanel only exists in DOM after successful auth
  const [showAuthModal, setShowAuthModal] = useState<boolean>(false);
  const [staffPanelOpen, setStaffPanelOpen] = useState<boolean>(false);
  const [staffAuthMode, setStaffAuthMode] = useState<StaffAuthMode>('none');
  const [staffUser, setStaffUser] = useState<User | null>(null);

  // Lightbox inspection modal
  const [inspected, setInspected] = useState<{
    car: Car;
    photos: string[];
    index: number;
  } | null>(null);

  // Toast queue
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const addToast = useCallback((message: string, variant: ToastVariant = 'info') => {
    const id = `toast_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
    setToasts((prev) => [...prev.slice(-3), { id, message, variant }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4500);
  }, []);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const refreshLocalCars = useCallback(() => {
    setLocalCars(readLocalCars());
  }, []);

  // Real-time Firestore listener for public showroom inventory
  useEffect(() => {
    const unsubscribe = subscribeToCloudCars(
      (cars) => {
        setCloudCars(cars);
        setLoadingCloud(false);
      },
      (errorMsg) => {
        setLoadingCloud(false);
        console.warn('Firestore showroom listener fallback:', errorMsg);
      }
    );
    return unsubscribe;
  }, []);

  // Track Firebase Auth state for returning staff users
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      if (!user) {
        setStaffUser(null);
        setStaffAuthMode((prev) => (prev === 'firebase' ? 'none' : prev));
        return;
      }
      const allowed = await verifyIsAuthorizedStaff(user);
      if (allowed) {
        setStaffUser(user);
        setStaffAuthMode('firebase');
      } else {
        setStaffUser(null);
      }
    });
    return unsubscribe;
  }, []);

  const openStaffEntry = useCallback(() => {
    if (staffAuthMode !== 'none') {
      setStaffPanelOpen(true);
    } else {
      setShowAuthModal(true);
    }
  }, [staffAuthMode]);

  // Hidden keyboard shortcut: Ctrl+Shift+A
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if ((event.ctrlKey || event.metaKey) && event.shiftKey && event.key.toLowerCase() === 'a') {
        event.preventDefault();
        openStaffEntry();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [openStaffEntry]);

  // Merge cloud + local cars, deduplicated by id, sorted newest first
  const allCars = useMemo(() => {
    const map = new Map<string, Car>();
    cloudCars.forEach((c) => map.set(c.id, c));
    localCars.forEach((c) => {
      if (!map.has(c.id)) map.set(c.id, c);
    });
    return Array.from(map.values()).sort((a, b) => b.createdAtMs - a.createdAtMs);
  }, [cloudCars, localCars]);

  // Live case-insensitive search + fuel filter + sort
  const filteredCars = useMemo(() => {
    const term = searchQuery.trim().toLowerCase();
    const matched = allCars.filter((car) => {
      if (fuelFilter !== 'all') {
        const fuelText = car.fuel.toLowerCase();
        if (fuelFilter === 'petrol' && !fuelText.includes('petrol')) return false;
        if (fuelFilter === 'diesel' && !fuelText.includes('diesel')) return false;
        if (
          fuelFilter === 'electric' &&
          !fuelText.includes('electric') &&
          !fuelText.includes('ev') &&
          !fuelText.includes('hybrid')
        ) {
          return false;
        }
      }

      if (!term) return true;
      const haystack = [
        car.brand,
        car.model,
        car.year,
        car.price,
        car.fuel,
        car.kilometers,
        car.description,
      ]
        .join(' ')
        .toLowerCase();
      return haystack.includes(term);
    });

    if (sortMode === 'year_desc') {
      return [...matched].sort((a, b) => {
        const ya = parseInt(a.year.replace(/\D/g, ''), 10) || 0;
        const yb = parseInt(b.year.replace(/\D/g, ''), 10) || 0;
        return yb - ya || b.createdAtMs - a.createdAtMs;
      });
    }

    return matched;
  }, [allCars, fuelFilter, searchQuery, sortMode]);

  const handleStaffSignOut = async () => {
    if (staffAuthMode === 'firebase') {
      try {
        await signOut(auth);
      } catch {
        // Ignore signout error
      }
    }
    setStaffUser(null);
    setStaffAuthMode('none');
    setStaffPanelOpen(false);
    addToast('Signed out of Staff Panel.', 'info');
  };

  const resetAllFilters = () => {
    setSearchQuery('');
    setFuelFilter('all');
  };

  return (
    <MotionConfig reducedMotion="user">
      <div className="atelier-outer-mat min-h-screen lg:p-5 xl:p-7 text-[#F8F6F0]">
        <div className="atelier-web-frame relative max-w-[1440px] mx-auto min-h-[calc(100dvh-2.5rem)] lg:rounded-[24px] overflow-x-clip flex flex-col">
          {/* Decorative brass top corner ticks on desktop web frame */}
          <span
            aria-hidden="true"
            className="pointer-events-none hidden lg:block absolute top-0 left-0 w-10 h-10 border-t-2 border-l-2 border-[#E6CB8E]/60 rounded-tl-[24px] z-50"
          />
          <span
            aria-hidden="true"
            className="pointer-events-none hidden lg:block absolute top-0 right-0 w-10 h-10 border-t-2 border-r-2 border-[#E6CB8E]/60 rounded-tr-[24px] z-50"
          />

          {/* Sticky Top Navigation Bar */}
          <Navbar searchQuery={searchQuery} onSearchChange={setSearchQuery} onNotify={addToast} />

          {/* Offline Status Banner */}
          {!isOnline && (
            <div
              role="status"
              className="bg-amber-950/80 border-b border-[#C9A45C]/40 px-4 py-2 text-center text-xs text-[#E6CB8E] flex items-center justify-center gap-2"
            >
              <WifiOff className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>You are offline — showing cached Angel Cars showroom data.</span>
            </div>
          )}

          {/* Main Content */}
          <main className="flex-1">
          <HeroSection
            searchQuery={searchQuery}
            onSearchChange={setSearchQuery}
            filteredCount={filteredCars.length}
            loading={loadingCloud && allCars.length === 0}
          />

          {/* Showroom Inventory Section */}
          <section
            id="inventory"
            aria-labelledby="inventory-heading"
            className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 sm:py-20"
          >
            {/* Header + Interactive Filter / Sort Toolbar */}
            <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-10">
              <div>
                <p className="text-xs font-medium uppercase tracking-[0.18em] text-[#E6CB8E]">
                  Showroom Floor
                </p>
                <div className="mt-1.5 flex items-baseline gap-4 flex-wrap">
                  <h2
                    id="inventory-heading"
                    className="text-3xl sm:text-4xl font-semibold text-[#F8F6F0] tracking-tight"
                  >
                    Current Inventory
                  </h2>
                  <span className="font-mono text-sm tabular-nums text-[#E6CB8E]">
                    {filteredCars.length} {filteredCars.length === 1 ? 'car' : 'cars'}
                  </span>
                </div>
                <p className="mt-1.5 text-sm text-[#B6C2D9]">
                  Swipe through photos on any vehicle or tap to inspect full specifications.
                </p>
              </div>

              {/* Interactive Fuel Filter & Sort Controls */}
              <div className="flex flex-wrap items-center gap-3">
                <div
                  role="group"
                  aria-label="Filter cars by fuel type"
                  className="inline-flex items-center p-1 rounded-xl bg-[#162440] border border-white/[0.12]"
                >
                  {(
                    [
                      { key: 'all', label: 'All' },
                      { key: 'petrol', label: 'Petrol' },
                      { key: 'diesel', label: 'Diesel' },
                      { key: 'electric', label: 'Hybrid / EV' },
                    ] as const
                  ).map((tab) => (
                    <button
                      key={tab.key}
                      type="button"
                      onClick={() => setFuelFilter(tab.key)}
                      className={`min-h-[38px] px-3 sm:px-3.5 rounded-lg text-xs font-medium whitespace-nowrap transition-colors ${
                        fuelFilter === tab.key
                          ? 'bg-[#23375E] text-[#F8F6F0] shadow-sm border border-[#C9A45C]/45'
                          : 'text-[#B6C2D9] hover:text-[#F8F6F0] border border-transparent'
                      }`}
                    >
                      {tab.label}
                    </button>
                  ))}
                </div>

                <label className="sr-only" htmlFor="sort-inventory">
                  Sort cars
                </label>
                <select
                  id="sort-inventory"
                  value={sortMode}
                  onChange={(e) => setSortMode(e.target.value as SortMode)}
                  className="min-h-[44px] px-3.5 rounded-xl bg-[#162440] border border-white/[0.12] text-xs font-medium text-[#F8F6F0] focus:border-[#C9A45C] focus:outline-none cursor-pointer"
                >
                  <option value="newest">Sort: Newest Listed</option>
                  <option value="year_desc">Sort: Model Year</option>
                </select>
              </div>
            </div>

            {/* Inventory Grid / Loading / Empty States */}
            {loadingCloud && allCars.length === 0 ? (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 sm:gap-8">
                {[0, 1, 2].map((skeleton) => (
                  <div
                    key={skeleton}
                    className="rounded-2xl bg-[#162440] border border-white/[0.08] overflow-hidden animate-pulse"
                  >
                    <div className="aspect-[4/3] bg-white/[0.05]" />
                    <div className="p-6 space-y-3">
                      <div className="h-3 w-20 bg-white/[0.08] rounded" />
                      <div className="h-6 w-48 bg-white/[0.10] rounded" />
                      <div className="flex gap-2 pt-2">
                        <div className="h-6 w-14 bg-white/[0.08] rounded" />
                        <div className="h-6 w-16 bg-white/[0.08] rounded" />
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            ) : allCars.length === 0 ? (
              <div className="showroom-card rounded-2xl px-6 py-16 sm:py-20 text-center max-w-2xl mx-auto">
                <div className="w-16 h-16 rounded-2xl bg-[#1E3156] border border-[#C9A45C]/40 flex items-center justify-center mx-auto">
                  <CarFront className="w-8 h-8 text-[#E6CB8E]" aria-hidden="true" />
                </div>
                <h3 className="mt-5 text-3xl font-semibold text-[#F8F6F0]">No cars listed yet</h3>
                <p className="mt-2.5 text-sm sm:text-base text-[#B6C2D9] max-w-md mx-auto leading-relaxed">
                  Our next hand-selected arrivals are being prepared for the floor. Call our
                  showroom directly for early previews and availability.
                </p>
                <a
                  href={SHOWROOM_PHONE_TEL}
                  className="brake-btn mt-7 inline-flex items-center justify-center gap-2 min-h-[48px] px-6 rounded-xl text-white text-sm font-medium transition-transform active:scale-[0.98]"
                >
                  <Phone className="w-4 h-4" aria-hidden="true" />
                  <span>Call Showroom · {SHOWROOM_PHONE}</span>
                </a>
              </div>
            ) : filteredCars.length === 0 ? (
              <div className="showroom-card rounded-2xl px-6 py-16 text-center max-w-xl mx-auto">
                <div className="w-14 h-14 rounded-2xl bg-[#1E3156] border border-[#C9A45C]/40 flex items-center justify-center mx-auto">
                  <SearchX className="w-7 h-7 text-[#E6CB8E]" aria-hidden="true" />
                </div>
                <h3 className="mt-4 text-2xl font-semibold text-[#F8F6F0]">
                  No cars match your search
                </h3>
                <p className="mt-2 text-sm text-[#B6C2D9]">
                  No vehicles matched your current filter
                  {searchQuery.trim() ? ` "${searchQuery.trim()}"` : ''}. Try clearing filters to
                  view the full collection.
                </p>
                <button
                  type="button"
                  onClick={resetAllFilters}
                  className="brake-btn mt-6 inline-flex items-center justify-center min-h-[44px] px-5 rounded-xl text-white text-sm font-medium"
                >
                  Clear filters
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 sm:gap-8">
                {filteredCars.map((car) => (
                  <CarCard
                    key={car.id}
                    car={car}
                    onInspect={(selectedCar, photos, index) =>
                      setInspected({ car: selectedCar, photos, index })
                    }
                  />
                ))}
              </div>
            )}
          </section>

            {/* Subtle champagne-brass exhibition divider */}
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-10 mb-14 sm:mb-16">
              <div className="atelier-brass-rule" aria-hidden="true" />
            </div>

            {/* Private Showroom Viewing Banner */}
            <ShowroomExperience />
          </main>

          {/* Footer with Contact Phone + Hidden 8px Staff Dot */}
          <Footer onOpenStaffAccess={openStaffEntry} />

          {/* Decorative brass bottom corner ticks on desktop web frame */}
          <span
            aria-hidden="true"
            className="pointer-events-none hidden lg:block absolute bottom-0 left-0 w-10 h-10 border-b-2 border-l-2 border-[#E6CB8E]/60 rounded-bl-[24px] z-50"
          />
          <span
            aria-hidden="true"
            className="pointer-events-none hidden lg:block absolute bottom-0 right-0 w-10 h-10 border-b-2 border-r-2 border-[#E6CB8E]/60 rounded-br-[24px] z-50"
          />
        </div>

        {/* Customer Lightbox Modal */}
        {inspected && (
          <CarLightbox
            car={inspected.car}
            photos={inspected.photos}
            initialIndex={inspected.index}
            onClose={() => setInspected(null)}
          />
        )}

        {/* Hidden Staff Auth Modal (only mounted when triggered) */}
        {showAuthModal && (
          <StaffAuthModal
            onClose={() => setShowAuthModal(false)}
            onFirebaseSuccess={(user) => {
              setStaffUser(user);
              setStaffAuthMode('firebase');
              setShowAuthModal(false);
              setStaffPanelOpen(true);
            }}
            onLocalUnlock={() => {
              setStaffAuthMode('local');
              setShowAuthModal(false);
              setStaffPanelOpen(true);
            }}
            onNotify={addToast}
          />
        )}

        {/* Staff Panel — strictly exists in DOM ONLY after successful auth */}
        {staffAuthMode !== 'none' && staffPanelOpen && (
          <StaffPanel
            authMode={staffAuthMode}
            staffEmail={staffUser?.email ?? null}
            cars={allCars}
            onClose={() => setStaffPanelOpen(false)}
            onSignOut={() => void handleStaffSignOut()}
            onLocalDataChanged={refreshLocalCars}
            onNotify={addToast}
          />
        )}

        {/* Global Action Toasts */}
        <ToastContainer toasts={toasts} onDismiss={dismissToast} />
      </div>
    </MotionConfig>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <AngelCarsApp />
    </ErrorBoundary>
  );
}
