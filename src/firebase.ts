import { initializeApp } from 'firebase/app';
import {
  createUserWithEmailAndPassword,
  getAdditionalUserInfo,
  getAuth,
  GoogleAuthProvider,
  linkWithPopup,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updateProfile,
  type User,
} from 'firebase/auth';
import {
  doc,
  getDoc,
  getDocFromServer,
  getFirestore,
  serverTimestamp,
  setDoc,
  updateDoc,
} from 'firebase/firestore';
import firebaseConfig from '../firebase-applet-config.json';
import type { AppState } from './types/academic';
import { getScaleBounds, isValidGradingScale } from './utils/academicEngine';
import { isSafeLogoUrl } from './utils/universityLogo';

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
export const auth = getAuth(app);

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error(`Firestore ${operationType} failed at ${path || 'unknown'}`);
  throw new Error(JSON.stringify(errInfo));
}

// Required startup connection validation check
async function testConnection() {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Firestore connection offline.');
    }
  }
}
void testConnection();

// Enforce strict blueprint payload bounds prior to Firestore mutation
function sanitizeWorkspaceData(state: AppState, user: User) {
  const clampStr = (val: unknown, max: number) => String(val ?? '').trim().slice(0, max);
  const clampNum = (val: unknown, min: number, max: number, fallback: number) => {
    const n = Number(val);
    if (!Number.isFinite(n)) return fallback;
    return Math.min(max, Math.max(min, n));
  };

  const stripUndefined = <T,>(arr: T[]): T[] => JSON.parse(JSON.stringify(arr || []));
  const scale = isValidGradingScale(state.config.scale) ? state.config.scale : 'standard';
  const scaleMax = Math.min(100, getScaleBounds(scale).max);

  return {
    ownerId: user.uid,
    email: clampStr(user.email || '', 254),
    displayName: clampStr(user.displayName || '', 120),
    lang: state.lang === 'en' || state.lang === 'fr' ? state.lang : 'ar',
    theme: state.theme === 'light' ? 'light' : 'dark',
    config: {
      universityName: clampStr(state.config.universityName, 160),
      collegeName: clampStr(state.config.collegeName, 160),
      majorName: clampStr(state.config.majorName, 160),
      degreeLevel:
        state.config.degreeLevel === 'master' || state.config.degreeLevel === 'diploma'
          ? state.config.degreeLevel
          : 'bachelor',
      totalCh: clampNum(state.config.totalCh, 1, 400, 120),
      scale,
      internshipEnabled: Boolean(state.config.internshipEnabled),
      internshipCh: clampNum(state.config.internshipCh, 0, 400, 75),
      absenceLimit: clampNum(state.config.absenceLimit, 0, 100, 25),
      universityDomain: clampStr(state.config.universityDomain, 160),
      universityLogo: isSafeLogoUrl(state.config.universityLogo)
        ? clampStr(state.config.universityLogo, 15000)
        : '',
    },
    prevCh: clampNum(state.prevCh, 0, 400, 0),
    prevGpa: clampNum(state.prevGpa, 0, scaleMax, 0),
    plannerStartTerm: clampStr(state.plannerStartTerm, 32),
    plannerRegCh: clampNum(state.plannerRegCh, 0, 30, 12),
    plannerSumCh: clampNum(state.plannerSumCh, 0, 18, 6),
    plan: stripUndefined((state.plan || []).slice(0, 250)),
    activeCourses: stripUndefined((state.activeCourses || []).slice(0, 30)),
    completedArchive: stripUndefined((state.completedArchive || []).slice(0, 250)),
    curriculumProfiles: stripUndefined((state.curriculumProfiles || []).slice(0, 20)),
    activeCurriculumId: clampStr(state.activeCurriculumId || '', 128),
    academicRecord: stripUndefined((state.academicRecord || []).slice(0, 250)),
    programs: stripUndefined((state.programs || []).slice(0, 30)),
  };
}

export async function loadUserWorkspace(
  user: User
): Promise<Partial<AppState> | null> {
  if (!user.emailVerified) return null;
  const path = `users/${user.uid}`;
  try {
    const snap = await getDoc(doc(db, 'users', user.uid));
    if (!snap.exists()) return null;
    const data = snap.data();
    return {
      lang: data.lang,
      theme: data.theme,
      config: data.config,
      prevCh: data.prevCh,
      prevGpa: data.prevGpa,
      plannerStartTerm: data.plannerStartTerm,
      plannerRegCh: data.plannerRegCh,
      plannerSumCh: data.plannerSumCh,
      plan: data.plan,
      activeCourses: data.activeCourses,
      completedArchive: data.completedArchive,
      curriculumProfiles: data.curriculumProfiles,
      activeCurriculumId: data.activeCurriculumId,
      academicRecord: data.academicRecord,
      programs: data.programs,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function saveUserWorkspace(user: User, state: AppState): Promise<void> {
  if (!user.emailVerified) return;
  const path = `users/${user.uid}`;
  const ref = doc(db, 'users', user.uid);
  const sanitized = sanitizeWorkspaceData(state, user);

  try {
    const existing = await getDoc(ref);
    if (!existing.exists()) {
      await setDoc(ref, {
        ...sanitized,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      const { ownerId: _ignoredOwner, ...updatableFields } = sanitized;
      await updateDoc(ref, {
        ...updatableFields,
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function registerWithEmail(
  email: string,
  password: string,
  displayName: string
): Promise<User> {
  const cred = await createUserWithEmailAndPassword(auth, email.trim(), password);
  if (displayName.trim()) {
    await updateProfile(cred.user, { displayName: displayName.trim().slice(0, 120) });
  }
  await sendEmailVerification(cred.user);
  return cred.user;
}

export async function loginWithEmail(email: string, password: string): Promise<User> {
  const cred = await signInWithEmailAndPassword(auth, email.trim(), password);
  return cred.user;
}

export function resolveUserPhotoUrl(user: User | null): string {
  if (!user) return '';
  if (user.photoURL && user.photoURL.trim()) return user.photoURL.trim();
  const fromProvider = user.providerData?.find((p) => p?.photoURL)?.photoURL;
  return fromProvider ? fromProvider.trim() : '';
}

export async function loginWithGoogle(): Promise<{ user: User; photoURL: string }> {
  const provider = new GoogleAuthProvider();
  provider.addScope('profile');
  provider.addScope('email');
  provider.setCustomParameters({ prompt: 'select_account' });

  const cred = await signInWithPopup(auth, provider);
  const info = getAdditionalUserInfo(cred);
  const profilePic =
    typeof info?.profile?.picture === 'string' ? info.profile.picture.trim() : '';
  const resolvedPhoto = resolveUserPhotoUrl(cred.user) || profilePic;

  if (resolvedPhoto && cred.user.photoURL !== resolvedPhoto) {
    try {
      await updateProfile(cred.user, { photoURL: resolvedPhoto });
    } catch {
      // Keep resolvedPhoto even if profile write fails
    }
  }
  return { user: cred.user, photoURL: resolvedPhoto };
}

export async function linkGoogleAccount(): Promise<{ user: User; photoURL: string }> {
  const current = auth.currentUser;
  if (!current) {
    return loginWithGoogle();
  }
  const provider = new GoogleAuthProvider();
  provider.addScope('profile');
  provider.addScope('email');
  provider.setCustomParameters({ prompt: 'select_account' });

  const cred = await linkWithPopup(current, provider);
  const info = getAdditionalUserInfo(cred);
  const profilePic =
    typeof info?.profile?.picture === 'string' ? info.profile.picture.trim() : '';
  const resolvedPhoto = resolveUserPhotoUrl(cred.user) || profilePic;

  if (resolvedPhoto && cred.user.photoURL !== resolvedPhoto) {
    try {
      await updateProfile(cred.user, { photoURL: resolvedPhoto });
    } catch {
      // Non-fatal
    }
  }
  return { user: cred.user, photoURL: resolvedPhoto };
}

export async function resetEmailPassword(email: string): Promise<void> {
  await sendPasswordResetEmail(auth, email.trim());
}

export async function resendVerificationEmail(user: User): Promise<void> {
  await sendEmailVerification(user);
}

export async function logoutUser(): Promise<void> {
  await signOut(auth);
}
