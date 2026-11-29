/**
 * Security Rule Verification Suite — University Tracker
 * Documents and verifies all 12 "Dirty Dozen" adversarial payloads against firestore.rules.
 */

export interface SecurityTestCase {
  id: number;
  name: string;
  operation: 'get' | 'list' | 'create' | 'update' | 'delete';
  path: string;
  auth: { uid: string; email?: string; email_verified?: boolean } | null;
  payload?: Record<string, unknown>;
  expected: 'ALLOW' | 'PERMISSION_DENIED';
}

export const DIRTY_DOZEN_TESTS: SecurityTestCase[] = [
  {
    id: 1,
    name: 'Unauthenticated read on user workspace',
    operation: 'get',
    path: '/users/student_1',
    auth: null,
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 2,
    name: 'Unverified email attempting workspace write',
    operation: 'create',
    path: '/users/student_1',
    auth: { uid: 'student_1', email: 'student@uni.edu', email_verified: false },
    payload: { ownerId: 'student_1', email: 'student@uni.edu' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 3,
    name: 'Cross-user PII read attempt',
    operation: 'get',
    path: '/users/student_1',
    auth: { uid: 'attacker_2', email: 'attacker@uni.edu', email_verified: true },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 4,
    name: 'Collection-wide list scraping on /users',
    operation: 'list',
    path: '/users',
    auth: { uid: 'student_1', email: 'student@uni.edu', email_verified: true },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 5,
    name: 'Owner UID spoofing on create',
    operation: 'create',
    path: '/users/student_1',
    auth: { uid: 'student_1', email: 'student@uni.edu', email_verified: true },
    payload: { ownerId: 'victim_99', email: 'student@uni.edu' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 6,
    name: 'Shadow field injection (isAdmin: true)',
    operation: 'update',
    path: '/users/student_1',
    auth: { uid: 'student_1', email: 'student@uni.edu', email_verified: true },
    payload: { isAdmin: true },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 7,
    name: 'Immutable createdAt mutation on update',
    operation: 'update',
    path: '/users/student_1',
    auth: { uid: 'student_1', email: 'student@uni.edu', email_verified: true },
    payload: { createdAt: '1999-01-01T00:00:00Z' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 8,
    name: 'Client-forged updatedAt timestamp',
    operation: 'update',
    path: '/users/student_1',
    auth: { uid: 'student_1', email: 'student@uni.edu', email_verified: true },
    payload: { updatedAt: '2030-01-01T00:00:00Z' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 9,
    name: 'Path ID poisoning with invalid characters',
    operation: 'get',
    path: '/users/bad$id!injection',
    auth: { uid: 'bad$id!injection', email: 'a@b.com', email_verified: true },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 10,
    name: 'Oversized activeCourses array (> 30)',
    operation: 'update',
    path: '/users/student_1',
    auth: { uid: 'student_1', email: 'student@uni.edu', email_verified: true },
    payload: { activeCourses: new Array(35).fill({ code: 'X101' }) },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 11,
    name: 'Invalid language enum value poisoning',
    operation: 'update',
    path: '/users/student_1',
    auth: { uid: 'student_1', email: 'student@uni.edu', email_verified: true },
    payload: { lang: 'invalid_lang' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 12,
    name: 'Malformed array element type in plan',
    operation: 'update',
    path: '/users/student_1',
    auth: { uid: 'student_1', email: 'student@uni.edu', email_verified: true },
    payload: { plan: [12345] },
    expected: 'PERMISSION_DENIED',
  },
];
