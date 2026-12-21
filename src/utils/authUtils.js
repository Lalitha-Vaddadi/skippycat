import {
  STORAGE_KEYS,
  LIMITS,
  EMPTY_TIMETABLE,
  EMPTY_CALENDAR_ESTIMATE
} from '../constants/appConstants.js';
import { normalizeRollNumber } from './validators.js';

export function safeStorageGet(key, fallback = null) {
  try {
    const raw = window.localStorage.getItem(key);
    return raw === null ? fallback : raw;
  } catch {
    return fallback;
  }
}

export function safeStorageSet(key, value) {
  try {
    window.localStorage.setItem(key, value);
  } catch {
    // Ignore quota or private-mode errors
  }
}

export function safeStorageRemove(key) {
  try {
    window.localStorage.removeItem(key);
  } catch {
    // Ignore private-mode errors
  }
}

function readJsonStorage(key, fallback = null) {
  const raw = safeStorageGet(key, null);
  if (!raw) return fallback;
  try {
    return JSON.parse(raw);
  } catch {
    return fallback;
  }
}

async function hashPassword(password, salt) {
  const data = new TextEncoder().encode(`${salt}:${password}`);
  if (window.crypto?.subtle) {
    const digest = await window.crypto.subtle.digest('SHA-256', data);
    return Array.from(new Uint8Array(digest))
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('');
  }
  let h = 2166136261;
  for (let i = 0; i < data.length; i++) {
    h ^= data[i];
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0).toString(16);
}

export function getLocalSession() {
  return readJsonStorage(STORAGE_KEYS.SESSION, null);
}

export function setLocalSession(session) {
  safeStorageSet(STORAGE_KEYS.SESSION, JSON.stringify(session));
}

export function clearLocalSession() {
  safeStorageRemove(STORAGE_KEYS.SESSION);
}

export function readLocalUserData(uid) {
  return readJsonStorage(`${STORAGE_KEYS.USER_DATA_PREFIX}${uid}`, null);
}

export function writeLocalUserData(uid, data) {
  safeStorageSet(`${STORAGE_KEYS.USER_DATA_PREFIX}${uid}`, JSON.stringify(data));
}

export async function registerLocalAccount({ email, password, fullName, rollNumber }) {
  const cleanEmail = email.trim().toLowerCase();
  const accounts = readJsonStorage(STORAGE_KEYS.ACCOUNTS, {});
  if (accounts[cleanEmail]) {
    throw new Error('An account with this email already exists. Please sign in.');
  }

  const salt = `${cleanEmail}_${Date.now()}`;
  const passwordHash = await hashPassword(password, salt);
  const uid = `local_${btoa(cleanEmail).replace(/[^a-zA-Z0-9]/g, '').slice(0, 20)}`;

  accounts[cleanEmail] = { uid, email: cleanEmail, salt, passwordHash };
  safeStorageSet(STORAGE_KEYS.ACCOUNTS, JSON.stringify(accounts));

  const session = { uid, email: cleanEmail, mode: 'local' };
  setLocalSession(session);

  const initialData = {
    profile: {
      fullName: fullName.trim(),
      email: cleanEmail,
      rollNumber: normalizeRollNumber(rollNumber),
      semester: '',
      academicYear: '',
      profileComplete: false
    },
    subjects: [],
    targetPct: LIMITS.DEFAULT_TARGET_PCT,
    dutyCountsAsPresent: true,
    timetable: EMPTY_TIMETABLE,
    calendarEstimate: EMPTY_CALENDAR_ESTIMATE
  };
  writeLocalUserData(uid, initialData);
  return { session, initialData };
}

export async function signInLocalAccount({ email, password }) {
  const cleanEmail = email.trim().toLowerCase();
  const accounts = readJsonStorage(STORAGE_KEYS.ACCOUNTS, {});
  const record = accounts[cleanEmail];
  if (!record) {
    throw new Error('No account found for this email. Create an account first.');
  }

  const candidate = await hashPassword(password, record.salt);
  if (candidate !== record.passwordHash) {
    throw new Error('Incorrect password. Please try again.');
  }

  const session = { uid: record.uid, email: cleanEmail, mode: 'local' };
  setLocalSession(session);
  return session;
}
