/**
 * Angel Cars Firestore Security Rules Verification Suite (Phase 0 TDD)
 * Validates that all "Dirty Dozen" adversarial payloads are rejected and legitimate
 * public catalog reads + verified staff writes are permitted.
 */

export interface RuleTestCase {
  id: number;
  name: string;
  operation: 'create' | 'update' | 'delete' | 'get' | 'list';
  path: string;
  auth: { uid: string; email?: string; email_verified?: boolean } | null;
  payload?: Record<string, unknown>;
  expected: 'ALLOW' | 'PERMISSION_DENIED';
}

export const DIRTY_DOZEN_TESTS: RuleTestCase[] = [
  {
    id: 1,
    name: 'Unauthenticated car creation blocked',
    operation: 'create',
    path: '/cars/car_unauth_1',
    auth: null,
    payload: { id: 'car_unauth_1', model: 'Fortuner' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 2,
    name: 'Unverified email spoofing owner blocked',
    operation: 'create',
    path: '/cars/car_spoof_2',
    auth: { uid: 'spoof_uid', email: 'prin26122007@gmail.com', email_verified: false },
    payload: { id: 'car_spoof_2', model: 'BMW 330Li', createdBy: 'spoof_uid' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 3,
    name: 'Verified non-staff customer write blocked',
    operation: 'create',
    path: '/cars/car_cust_3',
    auth: { uid: 'customer_1', email: 'buyer@example.com', email_verified: true },
    payload: { id: 'car_cust_3', model: 'Swift', createdBy: 'customer_1' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 4,
    name: 'Shadow ghost field injection blocked',
    operation: 'create',
    path: '/cars/car_ghost_4',
    auth: { uid: 'owner_uid', email: 'prin26122007@gmail.com', email_verified: true },
    payload: { id: 'car_ghost_4', model: 'C-Class', isFeatured: true, createdBy: 'owner_uid' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 5,
    name: 'CreatedBy identity spoofing blocked',
    operation: 'create',
    path: '/cars/car_idspoof_5',
    auth: { uid: 'owner_uid', email: 'prin26122007@gmail.com', email_verified: true },
    payload: { id: 'car_idspoof_5', model: 'C-Class', createdBy: 'someone_else' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 6,
    name: 'Client forged createdAt timestamp blocked',
    operation: 'create',
    path: '/cars/car_time_6',
    auth: { uid: 'owner_uid', email: 'prin26122007@gmail.com', email_verified: true },
    payload: { id: 'car_time_6', model: 'C-Class', createdAt: '2020-01-01T00:00:00Z' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 7,
    name: 'Empty model string blocked',
    operation: 'create',
    path: '/cars/car_empty_7',
    auth: { uid: 'owner_uid', email: 'prin26122007@gmail.com', email_verified: true },
    payload: { id: 'car_empty_7', model: '' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 8,
    name: 'Oversized description string (>2000 chars) blocked',
    operation: 'create',
    path: '/cars/car_big_8',
    auth: { uid: 'owner_uid', email: 'prin26122007@gmail.com', email_verified: true },
    payload: { id: 'car_big_8', model: 'X5', description: 'a'.repeat(5000) },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 9,
    name: 'Invalid document ID characters blocked',
    operation: 'create',
    path: '/cars/bad$id!!',
    auth: { uid: 'owner_uid', email: 'prin26122007@gmail.com', email_verified: true },
    payload: { id: 'bad$id!!', model: 'X5' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 10,
    name: 'Unbounded photoUrls array (>12 items) blocked',
    operation: 'create',
    path: '/cars/car_arr_10',
    auth: { uid: 'owner_uid', email: 'prin26122007@gmail.com', email_verified: true },
    payload: { id: 'car_arr_10', model: 'X5', photoUrls: Array(25).fill('https://x.test/1.jpg') },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 11,
    name: 'Orphan photo write without parent car blocked',
    operation: 'create',
    path: '/cars/missing_car/photos/ph_1',
    auth: { uid: 'owner_uid', email: 'prin26122007@gmail.com', email_verified: true },
    payload: { id: 'ph_1', carId: 'missing_car', order: 0, dataUrl: 'data:image/jpeg;base64,abc' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 12,
    name: 'Self-assigned admin privilege escalation blocked',
    operation: 'create',
    path: '/admins/attacker_uid',
    auth: { uid: 'attacker_uid', email: 'attacker@example.com', email_verified: true },
    payload: { uid: 'attacker_uid', role: 'admin' },
    expected: 'PERMISSION_DENIED',
  },
];
