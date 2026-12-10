import React, { useEffect, useRef, useState } from 'react';
import { motion } from 'motion/react';
import { ArrowUpRight, CarFront, ChevronLeft, ChevronRight, Expand, Phone } from 'lucide-react';
import type { Car } from '../types/car';
import { SHOWROOM_PHONE, SHOWROOM_PHONE_TEL } from '../types/car';
import { fetchSubcollectionPhotos } from '../utils/carRepository';

interface CarCardProps {
  car: Car;
  onInspect: (car: Car, photos: string[], startIndex: number) => void;
}

export const CarCard: React.FC<CarCardProps> = ({ car, onInspect }) => {
  const [photos, setPhotos] = useState<string[]>(car.photoUrls);
  const [activeIndex, setActiveIndex] = useState(0);
  const [failedImages, setFailedImages] = useState<Record<number, boolean>>({});
  const touchStartX = useRef<number | null>(null);
  const touchDeltaX = useRef<number>(0);

  useEffect(() => {
    let cancelled = false;
    if (car.photoUrls.length > 0) {
      setPhotos(car.photoUrls);
      return;
    }
    if (car.hasSubcollectionPhotos) {
      void fetchSubcollectionPhotos(car.id).then((fetched) => {
        if (!cancelled && fetched.length > 0) {
          setPhotos(fetched);
        }
      });
    } else {
      setPhotos([]);
    }
    return () => {
      cancelled = true;
    };
  }, [car.id, car.photoUrls, car.hasSubcollectionPhotos]);

  useEffect(() => {
    if (activeIndex >= photos.length && photos.length > 0) {
      setActiveIndex(0);
    }
  }, [activeIndex, photos.length]);

  const photoCount = photos.length;
  const hasMultiple = photoCount > 1;

  const goPrev = (e?: React.MouseEvent) => {
    e?.stopPropagation();
    if (photoCount <= 1) return;
    setActiveIndex((prev) => (prev - 1 + photoCount) % photoCount);
  };

  const goNext = (e?: React.MouseEvent) => {
    e?.stopPropagation();
    if (photoCount <= 1) return;
    setActiveIndex((prev) => (prev + 1) % photoCount);
  };

  const handleTouchStart = (e: React.TouchEvent) => {
    touchStartX.current = e.touches[0].clientX;
    touchDeltaX.current = 0;
  };

  const handleTouchMove = (e: React.TouchEvent) => {
    if (touchStartX.current === null) return;
    touchDeltaX.current = e.touches[0].clientX - touchStartX.current;
  };

  const handleTouchEnd = () => {
    if (touchStartX.current === null) return;
    const delta = touchDeltaX.current;
    touchStartX.current = null;
    touchDeltaX.current = 0;
    if (Math.abs(delta) > 36 && photoCount > 1) {
      if (delta < 0) {
        setActiveIndex((prev) => (prev + 1) % photoCount);
      } else {
        setActiveIndex((prev) => (prev - 1 + photoCount) % photoCount);
      }
    }
  };

  const currentSrc = photos[activeIndex];
  const isCurrentBroken = !currentSrc || Boolean(failedImages[activeIndex]);

  return (
    <motion.article
      initial={{ opacity: 0, y: 14 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.15 }}
      transition={{ duration: 0.32, ease: [0.16, 1, 0.3, 1] }}
      className="showroom-card relative group flex flex-col rounded-2xl overflow-hidden transition-all duration-200 hover:-translate-y-1"
    >
      {/* Subtle champagne-brass top hairline */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-0 inset-x-0 h-[1px] bg-gradient-to-r from-transparent via-[#E6CB8E]/55 to-transparent z-20"
      />

      {/* Swipeable 4:3 Photographic Stage */}
      <div
        className="relative aspect-[4/3] w-full bg-[#0C1526] overflow-hidden select-none"
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
      >
        {!isCurrentBroken ? (
          <img
            src={currentSrc}
            alt={`${car.brand ? `${car.brand} ` : ''}${car.model} photo ${activeIndex + 1} of ${photoCount}`}
            referrerPolicy="no-referrer"
            loading="lazy"
            onError={() =>
              setFailedImages((prev) => ({
                ...prev,
                [activeIndex]: true,
              }))
            }
            onClick={() => onInspect(car, photos, activeIndex)}
            className="w-full h-full object-cover cursor-pointer transition-transform duration-500 ease-out group-hover:scale-[1.04]"
          />
        ) : (
          <div
            onClick={() => onInspect(car, photos, 0)}
            className="w-full h-full flex flex-col items-center justify-center gap-3 bg-gradient-to-br from-[#1C2E52] via-[#152440] to-[#0E192E] text-[#B6C2D9] px-6 text-center cursor-pointer"
          >
            <CarFront className="w-11 h-11 text-[#E6CB8E]/70" aria-hidden="true" />
            <span className="text-xs font-mono uppercase tracking-[0.14em] text-[#B6C2D9]">
              {car.brand ? `${car.brand} · ` : ''}
              {car.model}
            </span>
          </div>
        )}

        {/* Measured Bottom Contrast Scrim */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-[#0B1426]/80 via-[#0B1426]/25 to-transparent"
        />

        {/* Top-right Photo Index & Fullscreen Trigger */}
        {photoCount > 0 && (
          <div className="absolute top-3 right-3 flex items-center gap-1.5">
            <span className="px-2.5 py-1 rounded-md bg-[#0B1426]/75 backdrop-blur-md border border-white/15 text-[11px] font-mono tabular-nums text-[#F8F6F0]">
              {activeIndex + 1} / {photoCount}
            </span>
            <button
              type="button"
              onClick={() => onInspect(car, photos, activeIndex)}
              aria-label={`Inspect ${car.model} photos fullscreen`}
              className="min-w-[36px] min-h-[36px] inline-flex items-center justify-center rounded-md bg-[#0B1426]/75 backdrop-blur-md border border-white/15 text-[#F8F6F0] hover:bg-[#E11D25] hover:border-[#E11D25] transition-colors"
            >
              <Expand className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {/* Swipe Navigation Arrows (44x44 touch targets) */}
        {hasMultiple && (
          <>
            <button
              type="button"
              onClick={goPrev}
              aria-label="Previous car photo"
              className="absolute left-2 top-1/2 -translate-y-1/2 min-w-[44px] min-h-[44px] inline-flex items-center justify-center rounded-full bg-[#0B1426]/65 hover:bg-[#0B1426]/90 border border-white/15 text-white backdrop-blur-md transition-all sm:opacity-0 sm:group-hover:opacity-100 focus-visible:opacity-100"
            >
              <ChevronLeft className="w-5 h-5" />
            </button>
            <button
              type="button"
              onClick={goNext}
              aria-label="Next car photo"
              className="absolute right-2 top-1/2 -translate-y-1/2 min-w-[44px] min-h-[44px] inline-flex items-center justify-center rounded-full bg-[#0B1426]/65 hover:bg-[#0B1426]/90 border border-white/15 text-white backdrop-blur-md transition-all sm:opacity-0 sm:group-hover:opacity-100 focus-visible:opacity-100"
            >
              <ChevronRight className="w-5 h-5" />
            </button>

            {/* Bottom Swipe Progress Bars */}
            <div
              className="absolute bottom-3 inset-x-4 flex items-center justify-center gap-1.5"
              aria-hidden="true"
            >
              {photos.map((_, idx) => (
                <span
                  key={`${car.id}_dot_${idx}`}
                  className={`h-[3px] rounded-full transition-all duration-200 ${
                    idx === activeIndex ? 'w-7 bg-[#E11D25]' : 'w-2.5 bg-white/40'
                  }`}
                />
              ))}
            </div>
          </>
        )}
      </div>

      {/* Card Content */}
      <div className="flex-1 flex flex-col p-5 sm:p-6">
        {/* Brand Eyebrow */}
        <p className="text-[11px] font-semibold tracking-[0.18em] uppercase text-[#E6CB8E] truncate">
          {car.brand || 'Angel Cars Selection'}
        </p>

        {/* Vehicle Model Title */}
        <h3 className="mt-1.5 text-[26px] font-semibold text-[#F8F6F0] leading-[1.15] break-words">
          <button
            type="button"
            onClick={() => onInspect(car, photos, activeIndex)}
            className="text-left hover:text-[#E6CB8E] transition-colors focus-visible:rounded"
          >
            {car.model}
          </button>
        </h3>

        {/* Brushed-Aluminum License-Plate Spec Strip */}
        {(car.year || car.fuel || car.kilometers) && (
          <div className="mt-4 flex flex-wrap gap-2">
            {car.year && (
              <span className="license-plate-tag inline-flex items-center gap-1.5 px-2.5 py-1 rounded text-xs font-medium text-[#F8F6F0] tracking-wider">
                <span className="text-[10px] text-[#B6C2D9] uppercase">YR</span>
                <span>{car.year}</span>
              </span>
            )}
            {car.fuel && (
              <span className="license-plate-tag inline-flex items-center px-2.5 py-1 rounded text-xs font-medium text-[#E6CB8E] tracking-wider uppercase">
                {car.fuel}
              </span>
            )}
            {car.kilometers && (
              <span className="license-plate-tag inline-flex items-center px-2.5 py-1 rounded text-xs font-medium text-[#F8F6F0] tracking-wide">
                {car.kilometers}
              </span>
            )}
          </div>
        )}

        {/* Editorial Description */}
        {car.description && (
          <p className="mt-4 text-sm text-[#B6C2D9] leading-relaxed line-clamp-3">
            {car.description}
          </p>
        )}

        {/* Asking Price + Action Row */}
        <div className="mt-auto pt-5 border-t border-white/[0.1] flex items-end justify-between gap-3">
          <div className="min-w-0">
            <p className="text-[10px] font-medium uppercase tracking-[0.16em] text-[#B6C2D9]">
              Showroom Price
            </p>
            <p
              className="mt-0.5 text-[28px] leading-none font-semibold text-brass-metallic tabular-nums truncate"
              style={{ fontFamily: 'Oswald, sans-serif' }}
            >
              {car.price || 'Price on Request'}
            </p>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => onInspect(car, photos, activeIndex)}
              aria-label={`View full details for ${car.brand} ${car.model}`}
              className="min-w-[44px] min-h-[44px] inline-flex items-center justify-center rounded-xl bg-[#1F3257] hover:bg-[#29406E] border border-white/14 text-[#F8F6F0] transition-colors"
            >
              <ArrowUpRight className="w-4 h-4" />
            </button>
            <a
              href={SHOWROOM_PHONE_TEL}
              aria-label={`Call Angel Cars about ${car.brand} ${car.model} at ${SHOWROOM_PHONE}`}
              className="brake-btn inline-flex items-center justify-center gap-2 min-h-[44px] px-4 rounded-xl text-sm font-medium text-white whitespace-nowrap transition-transform duration-150 active:scale-[0.98]"
            >
              <Phone className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>Call</span>
            </a>
          </div>
        </div>
      </div>
    </motion.article>
  );
};
