import { initializeApp } from 'firebase/app';
import {
  getAuth,
  GoogleAuthProvider,
  signInWithPopup,
  signOut,
  User,
} from 'firebase/auth';
import {
  doc,
  getDoc,
  getDocFromServer,
  getFirestore,
  onSnapshot,
  serverTimestamp,
  setDoc,
  updateDoc,
  collection,
  getDocs,
  limit,
  query,
  Unsubscribe,
} from 'firebase/firestore';
import firebaseConfig from '../../firebase-applet-config.json';
import { AurestaState, NightAuditSnapshot, PropertyConfig } from '../types/hotel';

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
export const auth = getAuth(app);
export const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: 'select_account' });

export const FIREBASE_SERVER_INFO = {
  projectId: firebaseConfig.projectId,
  firestoreDatabaseId: firebaseConfig.firestoreDatabaseId,
  authDomain: firebaseConfig.authDomain,
} as const;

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
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

/**
 * Startup connectivity validation against Firestore Enterprise.
 */
async function testConnection(): Promise<void> {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Please check your Firebase configuration.');
    }
  }
}
void testConnection();

export async function signInStaffWithGoogle(): Promise<User> {
  const result = await signInWithPopup(auth, googleProvider);
  return result.user;
}

export async function signOutStaff(): Promise<void> {
  await signOut(auth);
}

/**
 * Sanitizes string values defensively to guarantee adherence to firebase-blueprint.json maxLength limits.
 */
function clampString(val: string | undefined, maxLen: number, fallback = ''): string {
  const safe = (val ?? fallback).trim();
  return safe.length > maxLen ? safe.slice(0, maxLen) : safe;
}

/**
 * Recursively strips undefined keys from plain objects so Firestore setDoc never rejects them.
 */
function stripUndefined<T>(value: T): T {
  if (Array.isArray(value)) {
    return value.map((item) => stripUndefined(item)) as unknown as T;
  }
  if (value !== null && typeof value === 'object') {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      if (v !== undefined) {
        out[k] = stripUndefined(v);
      }
    }
    return out as T;
  }
  return value;
}

export async function ensureUserProfiles(user: User, activePropertyId: string): Promise<void> {
  if (!user.uid || !user.emailVerified) return;
  const publicPath = `users/${user.uid}`;
  const privatePath = `users/${user.uid}/private/info`;
  try {
    const pubRef = doc(db, 'users', user.uid);
    const pubSnap = await getDoc(pubRef);
    const safeName = clampString(user.displayName || user.email?.split('@')[0] || 'Hotel Staff', 100, 'Hotel Staff');
    if (!pubSnap.exists()) {
      await setDoc(pubRef, {
        uid: user.uid,
        displayName: safeName,
        activePropertyId: clampString(activePropertyId, 128, 'default-property'),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      await updateDoc(pubRef, {
        displayName: safeName,
        activePropertyId: clampString(activePropertyId, 128, 'default-property'),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, publicPath);
  }

  try {
    const privRef = doc(db, 'users', user.uid, 'private', 'info');
    const privSnap = await getDoc(privRef);
    const safeEmail = clampString(user.email || 'staff@hotel.local', 160, 'staff@hotel.local');
    if (!privSnap.exists()) {
      await setDoc(privRef, {
        uid: user.uid,
        email: safeEmail,
        department: 'Management',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      await updateDoc(privRef, {
        email: safeEmail,
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, privatePath);
  }
}

export type SyncedModuleKey =
  | 'rooms'
  | 'housekeeping'
  | 'pos'
  | 'channels'
  | 'inventory'
  | 'banquet'
  | 'crm'
  | 'finance'
  | 'whatsapp';

export async function savePropertyConfigToCloud(
  propertyId: string,
  config: PropertyConfig,
  businessDate: string,
  invoiceSeq: number
): Promise<void> {
  const user = auth.currentUser;
  if (!user?.uid || !user.emailVerified) return;

  const path = `properties/${propertyId}`;
  const ref = doc(db, 'properties', propertyId);
  const safeGstin = /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$/.test(config.gstin)
    ? config.gstin
    : '16AABCA9421K1Z8';
  const safeStateCode = /^[0-9]{2}$/.test(config.stateCode) ? config.stateCode : '16';
  const safePin = /^[0-9]{6}$/.test(config.pinCode) ? config.pinCode : '799003';
  const safeDate = /^[0-9]{4}-[0-9]{2}-[0-9]{2}$/.test(businessDate) ? businessDate : '2026-12-05';

  const basePayload = {
    hotelName: clampString(config.hotelName, 120, 'Hotel Auresta'),
    brandSubtitle: clampString(config.brandSubtitle, 120, 'Luxury Suites & Banquet'),
    legalName: clampString(config.legalName, 140, 'Hotel Auresta Hospitality Pvt. Ltd.'),
    address: clampString(config.address, 240, 'Bardowali, Agartala'),
    city: clampString(config.city, 80, 'Agartala'),
    state: clampString(config.state, 80, 'Tripura'),
    stateCode: safeStateCode,
    pinCode: safePin,
    phone: clampString(config.phone, 24, '+91 98620 44500'),
    email: clampString(config.email, 160, 'concierge@hotelauresta.com'),
    gstin: safeGstin,
    fssaiNo: clampString(config.fssaiNo, 20, '12625001000482'),
    invoicePrefix: clampString(config.invoicePrefix, 16, 'AUR-INV'),
    sacRoom: clampString(config.sacRoom, 10, '996311'),
    sacRestaurant: clampString(config.sacRestaurant, 10, '996332'),
    sacBanquet: clampString(config.sacBanquet, 10, '996334'),
    roomGstThreshold: Math.max(0, Math.min(100000, Math.round(config.roomGstThreshold))),
    fnbGstRate: Math.max(0, Math.min(28, Number(config.fnbGstRate) || 5)),
    checkInTime: clampString(config.checkInTime, 16, '2:00 PM'),
    checkOutTime: clampString(config.checkOutTime, 16, '11:00 AM'),
    bankName: clampString(config.bankName, 100, 'HDFC Bank'),
    bankAccountNo: clampString(config.bankAccountNo, 32, '50200084910234'),
    bankIfsc: clampString(config.bankIfsc, 16, 'HDFC0001824'),
    upiId: clampString(config.upiId, 80, 'hotelauresta@hdfcbank'),
    businessDate: safeDate,
    invoiceSeq: Math.max(1, Math.round(invoiceSeq)),
  };

  try {
    const snap = await getDoc(ref);
    if (!snap.exists()) {
      await setDoc(ref, {
        propertyId,
        ownerId: user.uid,
        ...basePayload,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      await updateDoc(ref, {
        ...basePayload,
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function saveModuleStateToCloud(
  propertyId: string,
  moduleKey: SyncedModuleKey,
  data: Record<string, unknown>,
  revision: number
): Promise<void> {
  const user = auth.currentUser;
  if (!user?.uid || !user.emailVerified) return;

  const path = `properties/${propertyId}/modules/${moduleKey}`;
  const ref = doc(db, 'properties', propertyId, 'modules', moduleKey);
  const safeName = clampString(user.displayName || user.email || 'Operator', 100, 'Operator');
  const cleanData = stripUndefined(data);

  try {
    const snap = await getDoc(ref);
    if (!snap.exists()) {
      await setDoc(ref, {
        propertyId,
        moduleKey,
        updatedBy: user.uid,
        updatedByName: safeName,
        revision: Math.max(1, revision),
        data: cleanData,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      const existingRev = Number(snap.data()?.revision ?? 1);
      await updateDoc(ref, {
        updatedBy: user.uid,
        updatedByName: safeName,
        revision: Math.max(existingRev + 1, revision),
        data: cleanData,
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function saveNightAuditToCloud(
  propertyId: string,
  snapshot: NightAuditSnapshot
): Promise<void> {
  const user = auth.currentUser;
  if (!user?.uid || !user.emailVerified) return;

  const path = `properties/${propertyId}/audits/${snapshot.businessDate}`;
  const ref = doc(db, 'properties', propertyId, 'audits', snapshot.businessDate);
  try {
    const existingSnap = await getDoc(ref);
    if (existingSnap.exists()) return; // Immutable terminal snapshot
    await setDoc(ref, {
      propertyId,
      businessDate: snapshot.businessDate,
      auditorUid: user.uid,
      auditorName: clampString(snapshot.executedBy, 100, 'Night Auditor'),
      occupiedRooms: snapshot.occupiedRooms,
      occupancyPct: snapshot.occupancyPct,
      adr: snapshot.adr,
      revpar: snapshot.revpar,
      roomTariffPosted: snapshot.roomTariffPosted,
      fnbRevenue: snapshot.fnbRevenue,
      banquetRevenue: snapshot.banquetRevenue,
      totalGstCollected: snapshot.totalGstCollected,
      status: 'finalized',
      notes: clampString(snapshot.notes, 400),
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export function buildModulePayloads(
  state: AurestaState
): Record<SyncedModuleKey, Record<string, unknown>> {
  return {
    rooms: {
      rooms: state.rooms,
      roomCategories: state.roomCategories,
      bookingSequence: state.bookingSequence,
    },
    housekeeping: {
      housekeeping: state.housekeeping,
      maintenanceTickets: state.maintenanceTickets,
      lostAndFound: state.lostAndFound,
      conciergeRequests: state.conciergeRequests,
      conciergeSequence: state.conciergeSequence,
    },
    pos: {
      menuItems: state.menuItems,
      tables: state.tables,
      kots: state.kots,
      settledOrders: state.settledOrders,
      kotSequence: state.kotSequence,
    },
    channels: {
      channels: state.channels,
      ratePlans: state.ratePlans,
    },
    inventory: {
      inventory: state.inventory,
      vendors: state.vendors,
      purchaseOrders: state.purchaseOrders,
    },
    banquet: {
      banquetEvents: state.banquetEvents,
    },
    crm: {
      guestProfiles: state.guestProfiles,
      corporateAccounts: state.corporateAccounts,
    },
    finance: {
      ledgerEntries: state.ledgerEntries,
      nightAudits: state.nightAudits,
      issuedInvoices: state.issuedInvoices,
      cashierShifts: state.cashierShifts,
    },
    whatsapp: {
      whatsappConfig: state.whatsappConfig,
      staffMembers: state.staffMembers,
      liveEvents: state.liveEvents.slice(0, 40),
    },
  };
}

export function computeStateModuleFingerprints(state: AurestaState): Record<string, string> {
  const payloads = buildModulePayloads(state);
  const hashes: Record<string, string> = {
    property: JSON.stringify({
      propertyConfig: state.propertyConfig,
      businessDate: state.businessDate,
      invoiceSequence: state.invoiceSequence,
    }),
  };
  for (const key of Object.keys(payloads) as SyncedModuleKey[]) {
    hashes[key] = JSON.stringify(payloads[key]);
  }
  return hashes;
}

export async function pushDirtyModulesToCloud(
  propertyId: string,
  state: AurestaState,
  revision: number,
  dirtyKeys: Set<string>
): Promise<{ writtenCount: number; durationMs: number }> {
  const startedAt = performance.now();
  const payloads = buildModulePayloads(state);
  const tasks: Promise<void>[] = [];

  if (dirtyKeys.has('property')) {
    tasks.push(
      savePropertyConfigToCloud(
        propertyId,
        state.propertyConfig,
        state.businessDate,
        state.invoiceSequence
      )
    );
  }

  for (const key of Object.keys(payloads) as SyncedModuleKey[]) {
    if (dirtyKeys.has(key)) {
      tasks.push(saveModuleStateToCloud(propertyId, key, payloads[key], revision));
    }
  }

  if (tasks.length > 0) {
    await Promise.all(tasks);
  }

  return {
    writtenCount: tasks.length,
    durationMs: Math.max(1, Math.round(performance.now() - startedAt)),
  };
}

export async function pushFullStateSnapshotToCloud(
  propertyId: string,
  state: AurestaState,
  revision: number
): Promise<{ writtenCount: number; durationMs: number }> {
  const allKeys = new Set<string>([
    'property',
    'rooms',
    'housekeeping',
    'pos',
    'channels',
    'inventory',
    'banquet',
    'crm',
    'finance',
    'whatsapp',
  ]);
  return pushDirtyModulesToCloud(propertyId, state, revision, allKeys);
}

export async function fetchPropertyFromCloud(
  propertyId: string
): Promise<Partial<AurestaState> | null> {
  const user = auth.currentUser;
  if (!user?.uid || !user.emailVerified) return null;

  const propPath = `properties/${propertyId}`;
  try {
    const propSnap = await getDoc(doc(db, 'properties', propertyId));
    if (!propSnap.exists()) return null;

    const pData = propSnap.data();
    const modulesQuery = query(
      collection(db, 'properties', propertyId, 'modules'),
      limit(15)
    );
    const modSnaps = await getDocs(modulesQuery);

    const merged: Partial<AurestaState> = {
      businessDate: typeof pData.businessDate === 'string' ? pData.businessDate : undefined,
      invoiceSequence: typeof pData.invoiceSeq === 'number' ? pData.invoiceSeq : undefined,
      propertyConfig: {
        propertyId,
        hotelName: pData.hotelName,
        brandSubtitle: pData.brandSubtitle ?? 'Luxury Suites & Banquet',
        legalName: pData.legalName,
        address: pData.address,
        city: pData.city,
        state: pData.state,
        stateCode: pData.stateCode,
        pinCode: pData.pinCode ?? '799003',
        phone: pData.phone ?? '+91 98620 44500',
        email: pData.email ?? 'concierge@hotelauresta.com',
        gstin: pData.gstin,
        fssaiNo: pData.fssaiNo ?? '12625001000482',
        invoicePrefix: pData.invoicePrefix ?? 'AUR-INV',
        sacRoom: pData.sacRoom ?? '996311',
        sacRestaurant: pData.sacRestaurant ?? '996332',
        sacBanquet: pData.sacBanquet ?? '996334',
        roomGstThreshold: Number(pData.roomGstThreshold ?? 7500),
        fnbGstRate: Number(pData.fnbGstRate ?? 5),
        checkInTime: pData.checkInTime ?? '2:00 PM',
        checkOutTime: pData.checkOutTime ?? '11:00 AM',
        bankName: pData.bankName ?? 'HDFC Bank',
        bankAccountNo: pData.bankAccountNo ?? '50200084910234',
        bankIfsc: pData.bankIfsc ?? 'HDFC0001824',
        upiId: pData.upiId ?? 'hotelauresta@hdfcbank',
        licenseEdition: 'Enterprise Commercial Edition',
      },
    };

    modSnaps.forEach((docSnap) => {
      const mod = docSnap.data();
      if (mod?.data && typeof mod.data === 'object') {
        Object.assign(merged, mod.data);
      }
    });

    return merged;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, propPath);
  }
}

export function subscribePropertyCloudUpdates(
  propertyId: string,
  onRemotePatch: (patch: Partial<AurestaState>, updatedByUid: string) => void
): Unsubscribe {
  const path = `properties/${propertyId}/modules`;
  const modulesQuery = query(collection(db, 'properties', propertyId, 'modules'), limit(15));
  return onSnapshot(
    modulesQuery,
    (snapshot) => {
      const combinedPatch: Partial<AurestaState> = {};
      let lastActor = '';
      let hasChanges = false;
      snapshot.docChanges().forEach((change) => {
        if (change.type === 'added' || change.type === 'modified') {
          const docData = change.doc.data();
          if (docData?.data && typeof docData.data === 'object') {
            Object.assign(combinedPatch, docData.data);
            lastActor = String(docData.updatedBy ?? '');
            hasChanges = true;
          }
        }
      });
      if (hasChanges) {
        onRemotePatch(combinedPatch, lastActor);
      }
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, path);
    }
  );
}
