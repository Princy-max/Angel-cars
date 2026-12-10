import {
  collection,
  doc,
  getDocs,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  Timestamp,
  writeBatch,
  type Unsubscribe,
} from 'firebase/firestore';
import { getDownloadURL, ref, uploadBytes } from 'firebase/storage';
import { auth, db, handleFirestoreError, OperationType, storage } from '../firebase';
import {
  CAR_FIELD_LIMITS,
  type Car,
  type CarFormInput,
  type PhotoPort,
  type StaffAuthMode,
} from '../types/car';

const LOCAL_STORAGE_KEY = 'angel_cars_inventory_v1';

// In-memory cache of subcollection photos keyed by carId to avoid repeat reads
const subcollectionPhotoCache = new Map<string, string[]>();

export function generateUniqueId(prefix = 'car'): string {
  const rand =
    typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
      ? crypto.randomUUID().replace(/-/g, '').slice(0, 12)
      : Math.random().toString(36).slice(2, 14);
  return `${prefix}_${Date.now()}_${rand}`.slice(0, CAR_FIELD_LIMITS.idMaxLength);
}

function clampString(value: string, maxLength: number): string {
  return value.trim().slice(0, maxLength);
}

export function sanitizeCarFormInput(input: CarFormInput): CarFormInput {
  return {
    brand: clampString(input.brand, CAR_FIELD_LIMITS.brandMaxLength),
    model: clampString(input.model, CAR_FIELD_LIMITS.modelMaxLength),
    year: clampString(input.year, CAR_FIELD_LIMITS.yearMaxLength),
    price: clampString(input.price, CAR_FIELD_LIMITS.priceMaxLength),
    fuel: clampString(input.fuel, CAR_FIELD_LIMITS.fuelMaxLength),
    kilometers: clampString(input.kilometers, CAR_FIELD_LIMITS.kilometersMaxLength),
    description: clampString(input.description, CAR_FIELD_LIMITS.descriptionMaxLength),
  };
}

export function readLocalCars(): Car[] {
  try {
    const raw = window.localStorage.getItem(LOCAL_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter((item): item is Car => Boolean(item && typeof item === 'object' && 'id' in item))
      .sort((a, b) => (b.createdAtMs || 0) - (a.createdAtMs || 0));
  } catch {
    return [];
  }
}

export function writeLocalCars(cars: Car[]): void {
  try {
    window.localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(cars));
  } catch (error) {
    const isQuota =
      error instanceof DOMException &&
      (error.name === 'QuotaExceededError' || error.code === 22);
    if (isQuota) {
      throw new Error(
        'Device browser storage is full. Please remove an older local car listing or upload fewer photos, or sign in with Firebase for cloud storage.'
      );
    }
    throw new Error(
      `Could not save to device storage: ${error instanceof Error ? error.message : 'Storage access blocked by browser privacy settings.'}`
    );
  }
}

export function formatFriendlySaveError(error: unknown): string {
  const rawMessage = error instanceof Error ? error.message : String(error);
  const lower = rawMessage.toLowerCase();

  if (lower.includes('quota exceeded') || lower.includes('resource-exhausted')) {
    return 'Daily cloud database quota has been reached. Quota resets at midnight Pacific time, or you can upgrade the Firebase plan in Firebase Console.';
  }
  if (lower.includes('missing or insufficient permissions') || lower.includes('permission-denied')) {
    return 'Permission denied by Firestore security rules. Ensure you are signed in with the authorized owner Google account (verified email) or an account listed in the admins collection.';
  }
  if (lower.includes('quotaexceedederror') || lower.includes('browser storage is full')) {
    return rawMessage;
  }
  if (lower.includes('unauthenticated')) {
    return 'Your staff session expired. Please sign in again to publish or remove cars.';
  }
  if (lower.includes('offline') || lower.includes('failed to fetch')) {
    return 'Database could not be reached while offline. Reconnect to the internet to sync live, or use Local Device mode.';
  }
  return rawMessage || 'Unexpected error while saving car record.';
}

/**
 * Subscribe to the public /cars collection in real time, sorted newest first.
 * Bounded with limit(50) per Firestore quota efficiency guidelines.
 */
export function subscribeToCloudCars(
  onUpdate: (cars: Car[]) => void,
  onError: (errorMessage: string) => void
): Unsubscribe {
  const carsPath = 'cars';
  const carsQuery = query(
    collection(db, carsPath),
    orderBy('createdAt', 'desc'),
    limit(50)
  );

  return onSnapshot(
    carsQuery,
    (snapshot) => {
      const list: Car[] = snapshot.docs.map((docSnap) => {
        const data = docSnap.data();
        const createdAtVal = data.createdAt;
        const createdAtMs =
          createdAtVal instanceof Timestamp
            ? createdAtVal.toMillis()
            : typeof createdAtVal === 'number'
              ? createdAtVal
              : Date.now();

        return {
          id: typeof data.id === 'string' ? data.id : docSnap.id,
          brand: typeof data.brand === 'string' ? data.brand : '',
          model: typeof data.model === 'string' ? data.model : 'Untitled Vehicle',
          year: typeof data.year === 'string' ? data.year : '',
          price: typeof data.price === 'string' ? data.price : '',
          fuel: typeof data.fuel === 'string' ? data.fuel : '',
          kilometers: typeof data.kilometers === 'string' ? data.kilometers : '',
          description: typeof data.description === 'string' ? data.description : '',
          photoUrls: Array.isArray(data.photoUrls)
            ? data.photoUrls.filter((u): u is string => typeof u === 'string')
            : [],
          hasSubcollectionPhotos: Boolean(data.hasSubcollectionPhotos),
          photoCount: typeof data.photoCount === 'number' ? data.photoCount : 0,
          createdBy: typeof data.createdBy === 'string' ? data.createdBy : '',
          createdAtMs,
          storageSource: 'firebase',
        };
      });
      list.sort((a, b) => b.createdAtMs - a.createdAtMs);
      onUpdate(list);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, carsPath);
      } catch (wrapped) {
        onError(formatFriendlySaveError(wrapped));
      }
    }
  );
}

/**
 * Fetches compressed photos stored in /cars/{carId}/photos using a single one-time getDocs call,
 * cached in memory per carId.
 */
export async function fetchSubcollectionPhotos(carId: string): Promise<string[]> {
  if (subcollectionPhotoCache.has(carId)) {
    return subcollectionPhotoCache.get(carId) || [];
  }

  const photosPath = `cars/${carId}/photos`;
  try {
    const q = query(
      collection(db, 'cars', carId, 'photos'),
      orderBy('order', 'asc'),
      limit(CAR_FIELD_LIMITS.maxPhotos)
    );
    const snap = await getDocs(q);
    const urls = snap.docs
      .map((d) => d.data().dataUrl)
      .filter((u): u is string => typeof u === 'string' && u.length > 0);
    subcollectionPhotoCache.set(carId, urls);
    return urls;
  } catch (error) {
    try {
      handleFirestoreError(error, OperationType.LIST, photosPath);
    } catch {
      return [];
    }
  }
}

async function tryUploadToFirebaseStorage(
  carId: string,
  validPorts: PhotoPort[]
): Promise<string[] | null> {
  // Attempt Firebase Storage upload with a crisp timeout so unconfigured buckets fail fast
  const uploadedUrls: string[] = [];
  for (let i = 0; i < validPorts.length; i += 1) {
    const port = validPorts[i];
    if (!port.blob) return null;
    const photoRef = ref(storage, `cars/${carId}/photo_${i + 1}_${Date.now()}.jpg`);
    try {
      const uploadPromise = uploadBytes(photoRef, port.blob, {
        contentType: 'image/jpeg',
        cacheControl: 'public, max-age=31536000',
      });
      const timeoutPromise = new Promise<never>((_, reject) => {
        window.setTimeout(() => reject(new Error('storage-timeout')), 6500);
      });
      const snap = await Promise.race([uploadPromise, timeoutPromise]);
      const url = await getDownloadURL(snap.ref);
      uploadedUrls.push(url);
    } catch {
      // Storage bucket not yet enabled or rules not deployed — caller falls back to Firestore subcollection
      return null;
    }
  }
  return uploadedUrls;
}

export interface PublishCarResult {
  car: Car;
  savedTo: 'firebase' | 'local';
  fallbackReason?: string;
}

export async function publishCarListing(
  rawInput: CarFormInput,
  photoPorts: PhotoPort[],
  authMode: StaffAuthMode
): Promise<PublishCarResult> {
  const input = sanitizeCarFormInput(rawInput);

  if (!input.model || input.model.length < CAR_FIELD_LIMITS.modelMinLength) {
    throw new Error('Model / Name is required before publishing.');
  }

  const filledPorts = photoPorts
    .filter((p) => Boolean(p.dataUrl))
    .slice(0, CAR_FIELD_LIMITS.maxPhotos);

  const carId = generateUniqueId('car');
  const nowMs = Date.now();

  // If staff signed in via Firebase Auth, attempt live cloud save first
  const currentUser = auth.currentUser;
  if (authMode === 'firebase' && currentUser && navigator.onLine) {
    let storagePhotoUrls: string[] | null = null;
    if (filledPorts.length > 0) {
      storagePhotoUrls = await tryUploadToFirebaseStorage(carId, filledPorts);
    }

    const useSubcollection = filledPorts.length > 0 && !storagePhotoUrls;
    const batch = writeBatch(db);
    const carDocRef = doc(db, 'cars', carId);

    const carDocPayload = {
      id: carId,
      brand: input.brand,
      model: input.model,
      year: input.year,
      price: input.price,
      fuel: input.fuel,
      kilometers: input.kilometers,
      description: input.description,
      photoUrls: storagePhotoUrls ? storagePhotoUrls : [],
      hasSubcollectionPhotos: useSubcollection,
      photoCount: filledPorts.length,
      createdBy: currentUser.uid,
      createdAt: serverTimestamp(),
    };

    batch.set(carDocRef, carDocPayload);

    const subcollectionDataUrls: string[] = [];
    if (useSubcollection) {
      filledPorts.forEach((port, index) => {
        const photoId = generateUniqueId(`ph${index + 1}`);
        const photoRef = doc(db, 'cars', carId, 'photos', photoId);
        const safeDataUrl = (port.dataUrl || '').slice(0, CAR_FIELD_LIMITS.maxPhotoDataUrlLength);
        subcollectionDataUrls.push(safeDataUrl);
        batch.set(photoRef, {
          id: photoId,
          carId,
          order: index,
          dataUrl: safeDataUrl,
          createdBy: currentUser.uid,
          createdAt: serverTimestamp(),
        });
      });
    }

    try {
      await batch.commit();
      if (useSubcollection) {
        subcollectionPhotoCache.set(carId, subcollectionDataUrls);
      }
      const publishedCar: Car = {
        id: carId,
        ...input,
        photoUrls: storagePhotoUrls ? storagePhotoUrls : subcollectionDataUrls,
        hasSubcollectionPhotos: useSubcollection,
        photoCount: filledPorts.length,
        createdBy: currentUser.uid,
        createdAtMs: nowMs,
        storageSource: 'firebase',
      };
      return { car: publishedCar, savedTo: 'firebase' };
    } catch (error) {
      try {
        handleFirestoreError(error, OperationType.CREATE, `cars/${carId}`);
      } catch (wrappedError) {
        const message = formatFriendlySaveError(wrappedError);
        // Permission denied or quota errors MUST surface clearly instead of silently swallowing
        if (
          message.toLowerCase().includes('permission denied') ||
          message.toLowerCase().includes('quota')
        ) {
          throw new Error(message);
        }
        // Only fall back to localStorage if Firebase is genuinely unreachable
        const localCar = saveCarToLocalFallback(carId, input, filledPorts, nowMs);
        return {
          car: localCar,
          savedTo: 'local',
          fallbackReason: message,
        };
      }
    }
  }

  // Local device mode (local passcode unlock or offline fallback)
  const localCar = saveCarToLocalFallback(carId, input, filledPorts, nowMs);
  return {
    car: localCar,
    savedTo: 'local',
    fallbackReason:
      authMode === 'local'
        ? 'Saving on this device only: finish Firebase setup for live sync'
        : 'Device is offline: saved locally on this device',
  };
}

function saveCarToLocalFallback(
  carId: string,
  input: CarFormInput,
  filledPorts: PhotoPort[],
  createdAtMs: number
): Car {
  const existing = readLocalCars();
  const photoUrls = filledPorts
    .map((p) => p.dataUrl)
    .filter((u): u is string => Boolean(u));

  const newCar: Car = {
    id: carId,
    ...input,
    photoUrls,
    hasSubcollectionPhotos: false,
    photoCount: photoUrls.length,
    createdBy: 'local_staff',
    createdAtMs,
    storageSource: 'local',
  };

  writeLocalCars([newCar, ...existing]);
  return newCar;
}

export async function removeCarListing(car: Car): Promise<void> {
  if (car.storageSource === 'local') {
    const existing = readLocalCars();
    const updated = existing.filter((item) => item.id !== car.id);
    writeLocalCars(updated);
    return;
  }

  const carPath = `cars/${car.id}`;
  try {
    const batch = writeBatch(db);
    if (car.hasSubcollectionPhotos) {
      const photosSnap = await getDocs(
        query(collection(db, 'cars', car.id, 'photos'), limit(CAR_FIELD_LIMITS.maxPhotos))
      );
      photosSnap.docs.forEach((photoDoc) => {
        batch.delete(photoDoc.ref);
      });
    }
    batch.delete(doc(db, 'cars', car.id));
    await batch.commit();
    subcollectionPhotoCache.delete(car.id);
  } catch (error) {
    try {
      handleFirestoreError(error, OperationType.DELETE, carPath);
    } catch (wrapped) {
      throw new Error(formatFriendlySaveError(wrapped));
    }
  }
}

export const SHOWROOM_DEMO_CARS: Array<CarFormInput & { imageUrl: string }> = [
  {
    brand: 'Mercedes-Benz',
    model: 'C 220d AMG Line',
    year: '2023',
    price: '₹54.50 Lakhs',
    fuel: 'Diesel',
    kilometers: '14,200 km',
    description:
      'Single-owner obsidian black C-Class with complete authorized dealership service record, panoramic sunroof, Burmester 3D surround sound, and zero repaint.',
    imageUrl: '/src/assets/images/sample_mercedes_coupe_1796626321579.jpg',
  },
  {
    brand: 'Toyota',
    model: 'Fortuner Legender 4x2 AT',
    year: '2024',
    price: '₹44.90 Lakhs',
    fuel: 'Diesel',
    kilometers: '9,850 km',
    description:
      'Pearl white dual-tone Legender in showroom condition. Ceramic coated, ventilated seats, JBL audio upgrade, and balance factory warranty valid until 2027.',
    imageUrl: '/src/assets/images/sample_fortuner_suv_1796626321528.jpg',
  },
  {
    brand: 'BMW',
    model: '330Li M Sport',
    year: '2022',
    price: '₹49.75 Lakhs',
    fuel: 'Petrol',
    kilometers: '18,400 km',
    description:
      'Mineral Grey long-wheelbase M Sport edition with vernasca cognac leather cabin, ambient lighting, 360-degree parking camera, and newly fitted run-flat tyres.',
    imageUrl: '/src/assets/images/sample_bmw_sedan_1796626320889.jpg',
  },
];

export async function seedShowroomSamples(authMode: StaffAuthMode): Promise<'firebase' | 'local'> {
  const currentUser = auth.currentUser;
  if (authMode === 'firebase' && currentUser && navigator.onLine) {
    const batch = writeBatch(db);
    SHOWROOM_DEMO_CARS.forEach((sample) => {
      const carId = generateUniqueId('sample');
      const refDoc = doc(db, 'cars', carId);
      batch.set(refDoc, {
        id: carId,
        brand: sample.brand,
        model: sample.model,
        year: sample.year,
        price: sample.price,
        fuel: sample.fuel,
        kilometers: sample.kilometers,
        description: sample.description,
        photoUrls: [sample.imageUrl],
        hasSubcollectionPhotos: false,
        photoCount: 1,
        createdBy: currentUser.uid,
        createdAt: serverTimestamp(),
      });
    });

    try {
      await batch.commit();
      return 'firebase';
    } catch (error) {
      try {
        handleFirestoreError(error, OperationType.CREATE, 'cars');
      } catch (wrapped) {
        throw new Error(formatFriendlySaveError(wrapped));
      }
    }
  }

  const existing = readLocalCars();
  const baseMs = Date.now();
  const seeded: Car[] = SHOWROOM_DEMO_CARS.map((sample, idx) => ({
    id: generateUniqueId('sample'),
    brand: sample.brand,
    model: sample.model,
    year: sample.year,
    price: sample.price,
    fuel: sample.fuel,
    kilometers: sample.kilometers,
    description: sample.description,
    photoUrls: [sample.imageUrl],
    hasSubcollectionPhotos: false,
    photoCount: 1,
    createdBy: 'local_staff',
    createdAtMs: baseMs - idx * 1000,
    storageSource: 'local',
  }));
  writeLocalCars([...seeded, ...existing]);
  return 'local';
}
