import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  CarFront,
  ChevronDown,
  ChevronUp,
  Cloud,
  Download,
  HardDrive,
  ImagePlus,
  Loader2,
  LogOut,
  Mic,
  MicOff,
  Plus,
  Sparkles,
  Trash2,
  TriangleAlert,
  X,
} from 'lucide-react';
import { useVoiceDictation } from '../hooks/useVoiceDictation';
import {
  CAR_FIELD_LIMITS,
  type Car,
  type CarFormInput,
  type DictationFieldKey,
  type PhotoPort,
  type StaffAuthMode,
} from '../types/car';
import {
  formatFriendlySaveError,
  generateUniqueId,
  publishCarListing,
  removeCarListing,
  seedShowroomSamples,
} from '../utils/carRepository';
import { compressCarImage } from '../utils/imageCompress';
import { buildStandaloneSingleHtml } from '../utils/standaloneHtmlExport';

interface StaffPanelProps {
  authMode: StaffAuthMode;
  staffEmail: string | null;
  cars: Car[];
  onClose: () => void;
  onSignOut: () => void;
  onLocalDataChanged: () => void;
  onNotify: (message: string, variant: 'success' | 'error' | 'info' | 'warning') => void;
}

const EMPTY_FORM: CarFormInput = {
  brand: '',
  model: '',
  year: '',
  price: '',
  fuel: '',
  kilometers: '',
  description: '',
};

const FUEL_PRESETS = ['Petrol', 'Diesel', 'Hybrid', 'Electric', 'CNG'];

const FIELD_LABELS: Record<DictationFieldKey, string> = {
  brand: 'Brand',
  model: 'Model / Name',
  year: 'Year',
  price: 'Price',
  fuel: 'Fuel Type',
  kilometers: 'Kilometers Driven',
  description: 'Car Details',
};

function createDefaultPorts(): PhotoPort[] {
  return Array.from({ length: 4 }, (_, i) => ({
    portId: generateUniqueId(`port${i + 1}`),
    dataUrl: null,
    blob: null,
    fileName: '',
    sizeKb: 0,
    compressing: false,
  }));
}

export const StaffPanel: React.FC<StaffPanelProps> = ({
  authMode,
  staffEmail,
  cars,
  onClose,
  onSignOut,
  onLocalDataChanged,
  onNotify,
}) => {
  const [form, setForm] = useState<CarFormInput>(EMPTY_FORM);
  const [photoPorts, setPhotoPorts] = useState<PhotoPort[]>(createDefaultPorts);
  const [publishing, setPublishing] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [seeding, setSeeding] = useState(false);
  const [showGuide, setShowGuide] = useState(false);

  const modelInputRef = useRef<HTMLInputElement | null>(null);

  const handleFieldUpdate = useCallback((field: DictationFieldKey, value: string) => {
    setForm((prev) => ({ ...prev, [field]: value }));
  }, []);

  const { isSupported, activeField, interimSnippet, toggleFieldDictation, stopListening } =
    useVoiceDictation({
      onFieldUpdate: handleFieldUpdate,
      onNotify,
    });

  const handleClosePanel = useCallback(() => {
    stopListening();
    onClose();
  }, [onClose, stopListening]);

  // Escape closes the panel and stops all voice listening
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        handleClosePanel();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleClosePanel]);

  const handlePhotoSelected = async (portId: string, file: File | null) => {
    if (!file) return;

    setPhotoPorts((prev) =>
      prev.map((p) => (p.portId === portId ? { ...p, compressing: true } : p))
    );

    try {
      const compressed = await compressCarImage(file, 1000, 0.8);
      setPhotoPorts((prev) =>
        prev.map((p) =>
          p.portId === portId
            ? {
                ...p,
                dataUrl: compressed.dataUrl,
                blob: compressed.blob,
                fileName: file.name,
                sizeKb: compressed.sizeKb,
                compressing: false,
              }
            : p
        )
      );
      onNotify(`Photo ready (${compressed.sizeKb} KB compressed).`, 'info');
    } catch (error) {
      setPhotoPorts((prev) =>
        prev.map((p) => (p.portId === portId ? { ...p, compressing: false } : p))
      );
      onNotify(
        error instanceof Error ? error.message : 'Could not process the selected photo.',
        'error'
      );
    }
  };

  const handleClearPort = (portId: string) => {
    setPhotoPorts((prev) =>
      prev.map((p) =>
        p.portId === portId
          ? { ...p, dataUrl: null, blob: null, fileName: '', sizeKb: 0, compressing: false }
          : p
      )
    );
  };

  const handleAddPort = () => {
    setPhotoPorts((prev) => [
      ...prev,
      {
        portId: generateUniqueId(`port${prev.length + 1}`),
        dataUrl: null,
        blob: null,
        fileName: '',
        sizeKb: 0,
        compressing: false,
      },
    ]);
  };

  const handlePublish = async (event: React.FormEvent) => {
    event.preventDefault();
    stopListening();

    if (!form.model.trim()) {
      onNotify('Please enter or speak the Car Model / Name before publishing.', 'error');
      modelInputRef.current?.focus();
      return;
    }

    if (photoPorts.some((p) => p.compressing)) {
      onNotify('Please wait a moment while photos finish compressing.', 'info');
      return;
    }

    const filledCount = photoPorts.filter((p) => Boolean(p.dataUrl)).length;
    if (filledCount > CAR_FIELD_LIMITS.maxPhotos) {
      onNotify(
        `Up to ${CAR_FIELD_LIMITS.maxPhotos} photos can be published per car. The first ${CAR_FIELD_LIMITS.maxPhotos} will be saved.`,
        'warning'
      );
    }

    setPublishing(true);
    try {
      const result = await publishCarListing(form, photoPorts, authMode);
      setForm(EMPTY_FORM);
      setPhotoPorts(createDefaultPorts());

      if (result.savedTo === 'local') {
        onLocalDataChanged();
        onNotify(
          `"${result.car.model}" saved locally on this device. ${result.fallbackReason || ''}`.trim(),
          'warning'
        );
      } else {
        onNotify(`"${result.car.model}" published live to Angel Cars showroom!`, 'success');
      }
    } catch (error) {
      onNotify(formatFriendlySaveError(error), 'error');
    } finally {
      setPublishing(false);
    }
  };

  const handleRemoveCar = async (car: Car) => {
    setDeletingId(car.id);
    try {
      await removeCarListing(car);
      if (car.storageSource === 'local') {
        onLocalDataChanged();
      }
      onNotify(`Removed "${car.brand ? `${car.brand} ` : ''}${car.model}".`, 'success');
    } catch (error) {
      onNotify(formatFriendlySaveError(error), 'error');
    } finally {
      setDeletingId(null);
    }
  };

  const handleSeedSamples = async () => {
    setSeeding(true);
    try {
      const dest = await seedShowroomSamples(authMode);
      if (dest === 'local') {
        onLocalDataChanged();
        onNotify('Added 3 sample showroom cars on this device.', 'info');
      } else {
        onNotify('Added 3 sample showroom cars live to Firebase!', 'success');
      }
    } catch (error) {
      onNotify(formatFriendlySaveError(error), 'error');
    } finally {
      setSeeding(false);
    }
  };

  const handleDownloadSingleHtml = () => {
    try {
      const html = buildStandaloneSingleHtml(cars);
      const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = 'angel-cars.html';
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
      onNotify('Downloaded standalone angel-cars.html file.', 'success');
    } catch {
      onNotify('Could not generate standalone HTML file in this browser.', 'error');
    }
  };

  const renderMicButton = (field: DictationFieldKey) => {
    const isListening = activeField === field;
    return (
      <button
        type="button"
        onClick={() => toggleFieldDictation(field, form[field])}
        aria-label={
          isListening
            ? `Stop voice input for ${FIELD_LABELS[field]}`
            : `Speak ${FIELD_LABELS[field]} by voice`
        }
        aria-pressed={isListening}
        title={isListening ? 'Tap to stop listening' : `Tap to speak ${FIELD_LABELS[field]}`}
        className={`shrink-0 min-w-[44px] min-h-[44px] w-11 h-11 inline-flex items-center justify-center rounded-lg border transition-colors ${
          isListening
            ? 'bg-[#E11D25] border-[#FF5A60] text-white animate-pulse shadow-lg shadow-[#E11D25]/40'
            : 'bg-[#1D2F52] border-white/14 text-[#E6CB8E] hover:bg-[#273E6B] hover:text-white'
        }`}
      >
        {isListening ? <MicOff className="w-5 h-5" /> : <Mic className="w-5 h-5" />}
      </button>
    );
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="staff-panel-title"
      className="fixed inset-0 z-50 flex justify-end bg-[#060C18]/80 backdrop-blur-sm"
      onClick={handleClosePanel}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-2xl h-full bg-[#0F1A2E] border-l border-white/14 flex flex-col overflow-hidden shadow-2xl safe-top safe-bottom"
      >
        {/* Top Bar */}
        <div className="shrink-0 flex items-center justify-between gap-3 px-4 sm:px-6 py-4 bg-[#162440] border-b border-white/12">
          <div className="min-w-0">
            <h2
              id="staff-panel-title"
              className="text-2xl font-semibold text-[#F8F6F0] tracking-wide"
            >
              Staff Inventory Panel
            </h2>
            <p className="text-xs text-[#B6C2D9] truncate mt-0.5">
              {authMode === 'firebase' ? (
                <span className="inline-flex items-center gap-1.5 text-emerald-400">
                  <Cloud className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  <span>Live Firebase Sync ({staffEmail || 'Verified Staff'})</span>
                </span>
              ) : (
                <span className="inline-flex items-center gap-1.5 text-[#E6CB8E]">
                  <HardDrive className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  <span>Local Device Mode</span>
                </span>
              )}
            </p>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => {
                stopListening();
                onSignOut();
              }}
              aria-label="Sign out of staff panel"
              className="inline-flex items-center gap-1.5 min-h-[44px] px-3 rounded-lg bg-[#21355C] hover:bg-[#2B4370] text-xs font-medium text-[#F8F6F0] transition-colors"
            >
              <LogOut className="w-4 h-4" aria-hidden="true" />
              <span className="hidden sm:inline">Sign Out</span>
            </button>
            <button
              type="button"
              onClick={handleClosePanel}
              aria-label="Close staff panel"
              className="min-w-[44px] min-h-[44px] inline-flex items-center justify-center rounded-lg bg-[#21355C] hover:bg-[#E11D25] text-[#F8F6F0] transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto px-4 sm:px-6 py-6 space-y-8">
          {/* Local Fallback Warning Banner */}
          {authMode === 'local' && (
            <div className="flex items-start gap-3 rounded-xl bg-amber-950/40 border border-[#C9A45C]/45 p-4 text-sm text-[#E2C37E]">
              <TriangleAlert className="w-5 h-5 shrink-0 mt-0.5" aria-hidden="true" />
              <div>
                <p className="font-semibold">
                  Saving on this device only: finish Firebase setup for live sync
                </p>
                <p className="mt-1 text-xs text-[#E2C37E]/85">
                  Cars published here appear only in this browser. Sign out and choose{' '}
                  <strong>Firebase Cloud Login</strong> so new cars sync live to every customer&apos;s
                  phone.
                </p>
              </div>
            </div>
          )}

          {/* Voice Status / Browser Support Banner */}
          {!isSupported ? (
            <div className="flex items-start gap-3 rounded-xl bg-[#1A1A22] border border-white/10 p-4 text-sm text-[#C7C1B8]">
              <MicOff className="w-5 h-5 text-[#C9A45C] shrink-0 mt-0.5" aria-hidden="true" />
              <p>
                Voice dictation is unavailable in this browser. Open Angel Cars in{' '}
                <strong className="text-[#F5F2EB]">Google Chrome</strong> to speak every car detail
                hands-free (en-IN).
              </p>
            </div>
          ) : activeField ? (
            <div
              role="status"
              className="sticky top-0 z-10 flex items-center justify-between gap-3 rounded-xl bg-[#D92027] px-4 py-3 text-white shadow-xl"
            >
              <div className="min-w-0 flex items-center gap-2.5">
                <Mic className="w-5 h-5 shrink-0 animate-pulse" aria-hidden="true" />
                <div className="min-w-0">
                  <p className="text-sm font-semibold">
                    Listening: {FIELD_LABELS[activeField]} (en-IN)
                  </p>
                  {interimSnippet && (
                    <p className="text-xs text-white/90 truncate">&ldquo;{interimSnippet}&rdquo;</p>
                  )}
                </div>
              </div>
              <button
                type="button"
                onClick={stopListening}
                className="shrink-0 min-h-[40px] px-3.5 rounded-lg bg-black/30 hover:bg-black/50 text-xs font-semibold text-white transition-colors"
              >
                Stop Mic
              </button>
            </div>
          ) : (
            <p className="text-xs text-[#A8A298]">
              Tip: Tap the <span className="text-[#E2C37E] font-medium">microphone button</span>{' '}
              next to any field to speak in Indian English. Speech appends directly to the field.
            </p>
          )}

          {/* ADD A CAR FORM */}
          <form onSubmit={handlePublish} className="space-y-6">
            <div>
              <h3 className="text-xl font-semibold text-[#F5F2EB]">Add a New Car</h3>
              <p className="text-xs text-[#A8A298] mt-0.5">
                Model / Name is required. All other fields and photos are optional.
              </p>
            </div>

            {/* Text & Voice Fields */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {/* Brand */}
              <div>
                <label htmlFor="car-brand" className="block text-xs font-medium text-[#C7C1B8] mb-1.5">
                  Brand
                </label>
                <div className="flex items-center gap-2">
                  <input
                    id="car-brand"
                    type="text"
                    maxLength={CAR_FIELD_LIMITS.brandMaxLength}
                    value={form.brand}
                    onChange={(e) => handleFieldUpdate('brand', e.target.value)}
                    placeholder="e.g. Toyota, BMW, Hyundai"
                    className="flex-1 min-w-0 min-h-[44px] px-3.5 rounded-lg bg-[#162440] border border-white/12 text-sm text-[#F5F2EB] placeholder:text-[#A8A298]/60 focus:border-[#C9A45C] focus:outline-none"
                  />
                  {renderMicButton('brand')}
                </div>
              </div>

              {/* Model / Name (Required) */}
              <div>
                <label htmlFor="car-model" className="block text-xs font-medium text-[#F5F2EB] mb-1.5">
                  Model / Name <span className="text-[#D92027]">*</span>
                </label>
                <div className="flex items-center gap-2">
                  <input
                    ref={modelInputRef}
                    id="car-model"
                    type="text"
                    required
                    maxLength={CAR_FIELD_LIMITS.modelMaxLength}
                    value={form.model}
                    onChange={(e) => handleFieldUpdate('model', e.target.value)}
                    placeholder="e.g. Fortuner Legender 4x2"
                    className="flex-1 min-w-0 min-h-[44px] px-3.5 rounded-lg bg-[#162440] border border-white/20 text-sm text-[#F5F2EB] placeholder:text-[#A8A298]/60 focus:border-[#C9A45C] focus:outline-none"
                  />
                  {renderMicButton('model')}
                </div>
              </div>

              {/* Year */}
              <div>
                <label htmlFor="car-year" className="block text-xs font-medium text-[#C7C1B8] mb-1.5">
                  Year
                </label>
                <div className="flex items-center gap-2">
                  <input
                    id="car-year"
                    type="text"
                    maxLength={CAR_FIELD_LIMITS.yearMaxLength}
                    value={form.year}
                    onChange={(e) => handleFieldUpdate('year', e.target.value)}
                    placeholder="e.g. 2023"
                    className="flex-1 min-w-0 min-h-[44px] px-3.5 rounded-lg bg-[#162440] border border-white/12 text-sm font-mono text-[#F5F2EB] placeholder:text-[#A8A298]/60 focus:border-[#C9A45C] focus:outline-none"
                  />
                  {renderMicButton('year')}
                </div>
              </div>

              {/* Price */}
              <div>
                <label htmlFor="car-price" className="block text-xs font-medium text-[#C7C1B8] mb-1.5">
                  Price
                </label>
                <div className="flex items-center gap-2">
                  <input
                    id="car-price"
                    type="text"
                    maxLength={CAR_FIELD_LIMITS.priceMaxLength}
                    value={form.price}
                    onChange={(e) => handleFieldUpdate('price', e.target.value)}
                    placeholder="e.g. ₹18.50 Lakhs"
                    className="flex-1 min-w-0 min-h-[44px] px-3.5 rounded-lg bg-[#162440] border border-white/12 text-sm text-[#F5F2EB] placeholder:text-[#A8A298]/60 focus:border-[#C9A45C] focus:outline-none"
                  />
                  {renderMicButton('price')}
                </div>
              </div>

              {/* Fuel Type */}
              <div>
                <label htmlFor="car-fuel" className="block text-xs font-medium text-[#C7C1B8] mb-1.5">
                  Fuel Type
                </label>
                <div className="flex items-center gap-2">
                  <input
                    id="car-fuel"
                    type="text"
                    maxLength={CAR_FIELD_LIMITS.fuelMaxLength}
                    value={form.fuel}
                    onChange={(e) => handleFieldUpdate('fuel', e.target.value)}
                    placeholder="e.g. Diesel, Petrol, EV"
                    className="flex-1 min-w-0 min-h-[44px] px-3.5 rounded-lg bg-[#162440] border border-white/12 text-sm text-[#F5F2EB] placeholder:text-[#A8A298]/60 focus:border-[#C9A45C] focus:outline-none"
                  />
                  {renderMicButton('fuel')}
                </div>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {FUEL_PRESETS.map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => handleFieldUpdate('fuel', preset)}
                      className={`px-2.5 py-1 rounded-md text-xs border transition-colors ${
                        form.fuel.toLowerCase() === preset.toLowerCase()
                          ? 'bg-[#C9A45C]/20 border-[#C9A45C] text-[#E2C37E]'
                          : 'bg-[#162440] border-white/10 text-[#A8A298] hover:text-[#F5F2EB]'
                      }`}
                    >
                      {preset}
                    </button>
                  ))}
                </div>
              </div>

              {/* Kilometers Driven */}
              <div>
                <label htmlFor="car-km" className="block text-xs font-medium text-[#C7C1B8] mb-1.5">
                  Kilometers Driven
                </label>
                <div className="flex items-center gap-2">
                  <input
                    id="car-km"
                    type="text"
                    maxLength={CAR_FIELD_LIMITS.kilometersMaxLength}
                    value={form.kilometers}
                    onChange={(e) => handleFieldUpdate('kilometers', e.target.value)}
                    placeholder="e.g. 24,500 km"
                    className="flex-1 min-w-0 min-h-[44px] px-3.5 rounded-lg bg-[#162440] border border-white/12 text-sm font-mono text-[#F5F2EB] placeholder:text-[#A8A298]/60 focus:border-[#C9A45C] focus:outline-none"
                  />
                  {renderMicButton('kilometers')}
                </div>
              </div>
            </div>

            {/* Car Details (Multi-line + Mic) */}
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label htmlFor="car-details" className="block text-xs font-medium text-[#C7C1B8]">
                  Car Details
                </label>
                <span className="text-[11px] font-mono text-[#A8A298] tabular-nums">
                  {form.description.length}/{CAR_FIELD_LIMITS.descriptionMaxLength}
                </span>
              </div>
              <div className="flex items-start gap-2">
                <textarea
                  id="car-details"
                  rows={4}
                  maxLength={CAR_FIELD_LIMITS.descriptionMaxLength}
                  value={form.description}
                  onChange={(e) => handleFieldUpdate('description', e.target.value)}
                  placeholder="Speak or type ownership history, service record, features, tyres, insurance..."
                  className="flex-1 min-w-0 p-3.5 rounded-lg bg-[#162440] border border-white/12 text-sm text-[#F5F2EB] placeholder:text-[#A8A298]/60 focus:border-[#C9A45C] focus:outline-none resize-y"
                />
                {renderMicButton('description')}
              </div>
            </div>

            {/* Photo Ports (4 default + unlimited "+ New Port") */}
            <div>
              <div className="flex items-center justify-between gap-3 mb-2.5">
                <div>
                  <h4 className="text-sm font-semibold text-[#F5F2EB] tracking-wide">
                    Car Photos ({photoPorts.filter((p) => Boolean(p.dataUrl)).length} uploaded)
                  </h4>
                  <p className="text-xs text-[#A8A298]">
                    Tap any port to upload. Photos auto-resize to 1000px JPEG.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleAddPort}
                  className="inline-flex items-center gap-1.5 min-h-[44px] px-3.5 rounded-lg bg-[#1D1D25] hover:bg-[#272733] border border-[#C9A45C]/40 text-xs font-medium text-[#E2C37E] whitespace-nowrap shrink-0 transition-colors"
                >
                  <Plus className="w-4 h-4" aria-hidden="true" />
                  <span>New Port</span>
                </button>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                {photoPorts.map((port, idx) => (
                  <div
                    key={port.portId}
                    className="relative aspect-[4/3] rounded-xl bg-[#162440] border border-dashed border-white/20 overflow-hidden"
                  >
                    {port.compressing ? (
                      <div className="w-full h-full flex flex-col items-center justify-center gap-1.5 text-xs text-[#E2C37E]">
                        <Loader2 className="w-5 h-5 animate-spin" aria-hidden="true" />
                        <span>Resizing...</span>
                      </div>
                    ) : port.dataUrl ? (
                      <>
                        <img
                          src={port.dataUrl}
                          alt={`Car upload preview ${idx + 1}`}
                          className="w-full h-full object-cover"
                        />
                        <span className="absolute bottom-1.5 left-1.5 px-1.5 py-0.5 rounded bg-black/75 font-mono text-[10px] text-[#F5F2EB] tabular-nums">
                          {port.sizeKb} KB
                        </span>
                        <button
                          type="button"
                          onClick={() => handleClearPort(port.portId)}
                          aria-label={`Remove photo from port ${idx + 1}`}
                          className="absolute top-1 right-1 min-w-[36px] min-h-[36px] inline-flex items-center justify-center rounded-lg bg-black/75 hover:bg-[#D92027] text-white transition-colors"
                        >
                          <X className="w-4 h-4" />
                        </button>
                      </>
                    ) : (
                      <label className="w-full h-full flex flex-col items-center justify-center gap-1.5 cursor-pointer hover:bg-white/[0.04] transition-colors p-2 text-center">
                        <ImagePlus className="w-5 h-5 text-[#C9A45C]" aria-hidden="true" />
                        <span className="text-xs font-medium text-[#C7C1B8]">Port {idx + 1}</span>
                        <input
                          type="file"
                          accept="image/*"
                          className="sr-only"
                          onChange={(e) => {
                            const selected = e.target.files?.[0] || null;
                            void handlePhotoSelected(port.portId, selected);
                            e.target.value = '';
                          }}
                        />
                      </label>
                    )}
                  </div>
                ))}
              </div>
            </div>

            {/* Publish Car Submit Button */}
            <button
              type="submit"
              disabled={publishing}
              className="w-full min-h-[52px] rounded-xl bg-[#D92027] hover:bg-[#EF2B33] disabled:opacity-60 disabled:cursor-not-allowed text-white font-semibold text-base tracking-wide flex items-center justify-center gap-2 transition-colors shadow-lg shadow-[#D92027]/25"
            >
              {publishing && <Loader2 className="w-5 h-5 animate-spin" aria-hidden="true" />}
              <span>{publishing ? 'Publishing...' : 'Publish Car'}</span>
            </button>
          </form>

          {/* MANAGE EXISTING CARS */}
          <section className="pt-6 border-t border-white/10 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="text-xl font-semibold text-[#F5F2EB]">
                  Listed Cars ({cars.length})
                </h3>
                <p className="text-xs text-[#A8A298]">
                  Newest vehicles appear first for customers.
                </p>
              </div>
              {cars.length === 0 && (
                <button
                  type="button"
                  disabled={seeding}
                  onClick={handleSeedSamples}
                  className="inline-flex items-center gap-1.5 min-h-[44px] px-3.5 rounded-lg bg-[#1D1D25] hover:bg-[#272733] border border-[#C9A45C]/40 text-xs font-medium text-[#E2C37E] disabled:opacity-60 transition-colors"
                >
                  <Sparkles className="w-4 h-4" aria-hidden="true" />
                  <span>{seeding ? 'Adding samples...' : 'Load 3 Sample Cars'}</span>
                </button>
              )}
            </div>

            {cars.length === 0 ? (
              <div className="rounded-xl bg-[#162440] border border-white/[0.08] p-6 text-center text-sm text-[#A8A298]">
                No cars listed yet. Speak or enter details above and tap{' '}
                <strong className="text-[#F5F2EB]">Publish Car</strong>.
              </div>
            ) : (
              <ul className="space-y-2.5">
                {cars.map((car) => (
                  <li
                    key={car.id}
                    className="flex items-center gap-3.5 rounded-xl bg-[#162440] border border-white/[0.08] p-3"
                  >
                    <div className="w-16 h-12 rounded-lg bg-[#0E0E11] overflow-hidden shrink-0 flex items-center justify-center">
                      {car.photoUrls[0] ? (
                        <img
                          src={car.photoUrls[0]}
                          alt={car.model}
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <CarFront className="w-5 h-5 text-[#A8A298]/60" aria-hidden="true" />
                      )}
                    </div>

                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-semibold text-[#F5F2EB] truncate">
                        {car.brand ? `${car.brand} ` : ''}
                        {car.model}
                      </p>
                      <p className="text-xs text-[#A8A298] truncate font-mono tabular-nums">
                        {car.price || 'Price on Request'}
                        {car.year ? ` · ${car.year}` : ''}
                        {car.storageSource === 'local' ? ' · Local only' : ' · Live'}
                      </p>
                    </div>

                    <button
                      type="button"
                      disabled={deletingId === car.id}
                      onClick={() => void handleRemoveCar(car)}
                      aria-label={`Remove ${car.brand} ${car.model}`}
                      className="shrink-0 inline-flex items-center gap-1.5 min-h-[44px] px-3.5 rounded-lg bg-[#241618] hover:bg-[#D92027] border border-[#D92027]/40 text-xs font-medium text-[#FCA5A5] hover:text-white disabled:opacity-50 transition-colors"
                    >
                      <Trash2 className="w-4 h-4" aria-hidden="true" />
                      <span>{deletingId === car.id ? 'Removing...' : 'Remove'}</span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </section>

          {/* OWNER GO-LIVE CHECKLIST & STANDALONE HTML EXPORT */}
          <section className="pt-6 border-t border-white/10">
            <button
              type="button"
              onClick={() => setShowGuide((prev) => !prev)}
              className="w-full min-h-[44px] flex items-center justify-between gap-3 rounded-xl bg-[#16161B] border border-white/10 px-4 py-3 text-left text-sm font-medium text-[#F5F2EB] hover:border-[#C9A45C]/40 transition-colors"
            >
              <span>Owner Go-Live Checklist, Free Hosting &amp; HTML Export</span>
              {showGuide ? (
                <ChevronUp className="w-4 h-4 text-[#C9A45C]" />
              ) : (
                <ChevronDown className="w-4 h-4 text-[#C9A45C]" />
              )}
            </button>

            {showGuide && (
              <div className="mt-3 rounded-xl bg-[#16161B] border border-white/[0.08] p-4 space-y-4 text-xs text-[#C7C1B8] leading-relaxed">
                <div>
                  <h4 className="text-sm font-semibold text-[#E2C37E] mb-1.5">
                    1. Live Firebase Cloud Sync (Already Provisioned)
                  </h4>
                  <p>
                    Your Firestore database and Google Authentication are wired up. Always sign in
                    with your verified owner Google account so cars sync immediately across every
                    customer&apos;s phone. To add another staff member, open Firebase Console →
                    Firestore → <code className="text-[#F5F2EB]">admins</code> collection and add a
                    document whose ID is their Auth UID.
                  </p>
                </div>

                <div>
                  <h4 className="text-sm font-semibold text-[#E2C37E] mb-1.5">
                    2. Optional: Enable Firebase Storage for High-Volume Photos
                  </h4>
                  <p>
                    Photos already sync across devices via Firestore subcollections. If you also
                    enable Firebase Storage in Firebase Console, paste these exact Storage rules
                    (public read, authenticated staff write):
                  </p>
                  <pre className="mt-2 p-3 rounded-lg bg-[#0B0B0E] border border-white/10 font-mono text-[11px] text-[#E2C37E] overflow-x-auto">{`rules_version = '2';
service firebase.storage {
  match /b/{bucket}/o {
    match /cars/{carId}/{fileName} {
      allow read: if true;
      allow write: if request.auth != null
        && request.auth.token.email_verified == true
        && request.resource.size < 5 * 1024 * 1024
        && request.resource.contentType.matches('image/.*');
    }
  }
}`}</pre>
                </div>

                <div>
                  <h4 className="text-sm font-semibold text-[#E2C37E] mb-1.5">
                    3. Free HTTPS Hosting &amp; Android APK
                  </h4>
                  <ul className="list-disc pl-4 space-y-1">
                    <li>
                      <strong>Netlify Drop / GitHub Pages / Firebase Hosting:</strong> Deploy the
                      built app (or downloaded HTML snapshot) to get a free permanent HTTPS link so
                      customers can tap <strong>Install App</strong>.
                    </li>
                    <li>
                      <strong>Optional Android APK:</strong> Paste your live HTTPS URL into{' '}
                      <span className="text-[#F5F2EB]">pwabuilder.com</span> to generate a signed
                      Android APK / Play Store bundle in 2 minutes.
                    </li>
                  </ul>
                </div>

                <button
                  type="button"
                  onClick={handleDownloadSingleHtml}
                  className="inline-flex items-center justify-center gap-2 min-h-[44px] px-4 rounded-lg bg-[#202028] hover:bg-[#2B2B36] border border-[#C9A45C]/40 text-xs font-medium text-[#F5F2EB] transition-colors"
                >
                  <Download className="w-4 h-4 text-[#C9A45C]" aria-hidden="true" />
                  <span>Download Single-File HTML Snapshot</span>
                </button>
              </div>
            )}
          </section>
        </div>
      </div>
    </div>
  );
};
