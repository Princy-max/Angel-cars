import React, { useEffect, useState } from 'react';
import { motion } from 'motion/react';
import { CarFront, ChevronLeft, ChevronRight, Phone, X } from 'lucide-react';
import type { Car } from '../types/car';
import { SHOWROOM_PHONE, SHOWROOM_PHONE_TEL } from '../types/car';

interface CarLightboxProps {
  car: Car;
  photos: string[];
  initialIndex: number;
  onClose: () => void;
}

export const CarLightbox: React.FC<CarLightboxProps> = ({
  car,
  photos,
  initialIndex,
  onClose,
}) => {
  const [index, setIndex] = useState(initialIndex);

  useEffect(() => {
    const handleKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
      if (photos.length > 1 && event.key === 'ArrowRight') {
        setIndex((prev) => (prev + 1) % photos.length);
      }
      if (photos.length > 1 && event.key === 'ArrowLeft') {
        setIndex((prev) => (prev - 1 + photos.length) % photos.length);
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [onClose, photos.length]);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="lightbox-car-title"
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#060C18]/88 backdrop-blur-lg p-3 sm:p-6 overflow-y-auto"
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.97 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-4xl rounded-2xl bg-[#162440] border border-[#C9A45C]/35 overflow-hidden shadow-2xl my-auto"
      >
        {/* Top bar */}
        <div className="flex items-center justify-between gap-4 px-5 sm:px-6 py-4 bg-[#1A2B4C] border-b border-white/[0.1]">
          <div className="min-w-0">
            <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#E6CB8E] truncate">
              {car.brand || 'Angel Cars Selection'}
            </p>
            <h2
              id="lightbox-car-title"
              className="text-2xl sm:text-3xl font-semibold text-[#F8F6F0] truncate"
            >
              {car.model}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close car details"
            className="min-w-[44px] min-h-[44px] inline-flex items-center justify-center rounded-xl bg-[#22365C] text-[#B6C2D9] hover:text-[#F8F6F0] hover:bg-[#E11D25] transition-colors shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Media Stage */}
        <div className="relative aspect-[16/10] bg-[#0B1426] flex items-center justify-center">
          {photos[index] ? (
            <img
              src={photos[index]}
              alt={`${car.brand} ${car.model} view ${index + 1}`}
              referrerPolicy="no-referrer"
              className="w-full h-full object-contain"
            />
          ) : (
            <div className="flex flex-col items-center gap-2 text-[#B6C2D9]">
              <CarFront className="w-12 h-12 text-[#E6CB8E]/65" aria-hidden="true" />
              <span className="text-sm">No photos uploaded for this vehicle</span>
            </div>
          )}

          {photos.length > 1 && (
            <>
              <button
                type="button"
                onClick={() => setIndex((prev) => (prev - 1 + photos.length) % photos.length)}
                aria-label="Previous photo"
                className="absolute left-3 top-1/2 -translate-y-1/2 min-w-[44px] min-h-[44px] inline-flex items-center justify-center rounded-full bg-[#0B1426]/75 hover:bg-[#E11D25] border border-white/15 text-white transition-colors"
              >
                <ChevronLeft className="w-6 h-6" />
              </button>
              <button
                type="button"
                onClick={() => setIndex((prev) => (prev + 1) % photos.length)}
                aria-label="Next photo"
                className="absolute right-3 top-1/2 -translate-y-1/2 min-w-[44px] min-h-[44px] inline-flex items-center justify-center rounded-full bg-[#0B1426]/75 hover:bg-[#E11D25] border border-white/15 text-white transition-colors"
              >
                <ChevronRight className="w-6 h-6" />
              </button>
              <span className="absolute bottom-3 right-4 px-3 py-1 rounded-md bg-[#0B1426]/80 border border-white/15 font-mono text-xs tabular-nums text-[#F8F6F0]">
                {index + 1} / {photos.length}
              </span>
            </>
          )}
        </div>

        {/* Thumbnail strip */}
        {photos.length > 1 && (
          <div className="flex items-center gap-2 px-5 py-3 bg-[#101C33] overflow-x-auto border-b border-white/[0.08]">
            {photos.map((src, i) => (
              <button
                key={`${car.id}_thumb_${i}`}
                type="button"
                onClick={() => setIndex(i)}
                aria-label={`View photo ${i + 1}`}
                className={`relative shrink-0 w-16 h-12 rounded-lg overflow-hidden border-2 transition-all ${
                  i === index ? 'border-[#E11D25] opacity-100' : 'border-transparent opacity-55 hover:opacity-100'
                }`}
              >
                <img
                  src={src}
                  alt=""
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
              </button>
            ))}
          </div>
        )}

        {/* Details & Call CTA */}
        <div className="p-5 sm:p-6 flex flex-col sm:flex-row sm:items-start justify-between gap-6">
          <div className="flex-1 min-w-0">
            <div className="flex flex-wrap gap-2">
              {car.year && (
                <span className="license-plate-tag px-3 py-1.5 rounded text-xs text-[#F8F6F0]">
                  YEAR · {car.year}
                </span>
              )}
              {car.fuel && (
                <span className="license-plate-tag px-3 py-1.5 rounded text-xs text-[#E6CB8E] uppercase">
                  {car.fuel}
                </span>
              )}
              {car.kilometers && (
                <span className="license-plate-tag px-3 py-1.5 rounded text-xs text-[#F8F6F0]">
                  {car.kilometers}
                </span>
              )}
            </div>
            {car.description && (
              <p className="mt-4 text-sm text-[#D1DBEC] leading-relaxed whitespace-pre-line">
                {car.description}
              </p>
            )}
          </div>

          <div className="sm:w-60 shrink-0 flex flex-col gap-3 rounded-xl bg-[#0F1A2E] border border-[#C9A45C]/30 p-4">
            <div>
              <p className="text-[11px] uppercase tracking-[0.14em] text-[#B6C2D9]">Showroom Price</p>
              <p
                className="text-3xl font-semibold text-brass-metallic tabular-nums mt-0.5"
                style={{ fontFamily: 'Oswald, sans-serif' }}
              >
                {car.price || 'Price on Request'}
              </p>
            </div>
            <a
              href={SHOWROOM_PHONE_TEL}
              className="brake-btn inline-flex items-center justify-center gap-2 min-h-[46px] px-4 rounded-xl text-white text-sm font-medium transition-transform active:scale-[0.98]"
            >
              <Phone className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>Call {SHOWROOM_PHONE}</span>
            </a>
          </div>
        </div>
      </motion.div>
    </div>
  );
};
