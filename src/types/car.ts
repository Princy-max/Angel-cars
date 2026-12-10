export interface Car {
  id: string;
  brand: string;
  model: string;
  year: string;
  price: string;
  fuel: string;
  kilometers: string;
  description: string;
  photoUrls: string[];
  hasSubcollectionPhotos: boolean;
  photoCount: number;
  createdBy: string;
  createdAtMs: number;
  storageSource?: 'firebase' | 'local';
}

export interface CarFormInput {
  brand: string;
  model: string;
  year: string;
  price: string;
  fuel: string;
  kilometers: string;
  description: string;
}

export interface PhotoPort {
  portId: string;
  dataUrl: string | null;
  blob: Blob | null;
  fileName: string;
  sizeKb: number;
  compressing: boolean;
}

export type ToastVariant = 'success' | 'error' | 'info' | 'warning';

export interface ToastMessage {
  id: string;
  message: string;
  variant: ToastVariant;
}

export type StaffAuthMode = 'none' | 'firebase' | 'local';

export type DictationFieldKey = keyof CarFormInput;

/**
 * Validation limits synchronized verbatim with firebase-blueprint.json & firestore.rules.
 */
export const CAR_FIELD_LIMITS = {
  idMaxLength: 128,
  idPattern: /^[a-zA-Z0-9_-]+$/,
  brandMaxLength: 80,
  modelMinLength: 1,
  modelMaxLength: 120,
  yearMaxLength: 20,
  priceMaxLength: 40,
  fuelMaxLength: 40,
  kilometersMaxLength: 40,
  descriptionMaxLength: 2000,
  maxPhotos: 12,
  maxPhotoDataUrlLength: 350000,
} as const;

export const SHOWROOM_PHONE = '9790486464';
export const SHOWROOM_PHONE_TEL = 'tel:9790486464';
