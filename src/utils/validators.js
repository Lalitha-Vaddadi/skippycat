import { LIMITS, REGEXES } from '../constants/appConstants.js';

export function sanitizeNameInput(value) {
  return String(value || '')
    .replace(/[^a-zA-Z\s.'-]/g, '')
    .replace(/\s{2,}/g, ' ')
    .slice(0, LIMITS.MAX_NAME_LEN);
}

export function validateFullName(value) {
  const trimmed = String(value || '').trim();
  return (
    trimmed.length >= LIMITS.MIN_NAME_LETTERS &&
    trimmed.length <= LIMITS.MAX_NAME_LEN &&
    REGEXES.TWO_LETTERS.test(trimmed)
  );
}

export function sanitizeEmailInput(value) {
  return String(value || '')
    .replace(/\s+/g, '')
    .toLowerCase()
    .slice(0, LIMITS.MAX_EMAIL_LEN);
}

export function validateEmail(value) {
  return REGEXES.EMAIL.test(String(value || '').trim());
}

export function sanitizeRollInput(value) {
  return String(value || '')
    .toUpperCase()
    .replace(/[^A-Z0-9.]/g, '')
    .slice(0, LIMITS.MAX_ROLL_LEN);
}

export function normalizeRollNumber(value) {
  return sanitizeRollInput(value).trim();
}

export function validateRollNumber(value) {
  return REGEXES.ROLL_NUMBER.test(normalizeRollNumber(value));
}

export function parseRollNumberMeta(value) {
  const normalized = normalizeRollNumber(value);
  const parts = normalized.split('.');
  if (parts.length !== 3) return null;
  const [campus, school, rest] = parts;
  const match = rest.match(REGEXES.ROLL_PARTS);
  if (!match) {
    return { campus, school, degree: rest.slice(0, 2), branch: '', batchYear: '' };
  }
  return {
    campus,
    school,
    degree: match[1],
    branch: match[2],
    batchYear: `20${match[3]}`
  };
}

export function sanitizeAcademicYearInput(value) {
  return String(value || '')
    .replace(/[^0-9\-–]/g, '')
    .slice(0, LIMITS.MAX_YEAR_LEN);
}

export function validateAcademicYear(value) {
  const trimmed = String(value || '').trim();
  return trimmed === '' || REGEXES.ACADEMIC_YEAR.test(trimmed);
}

export function sanitizeSemesterInput(value) {
  return String(value || '')
    .replace(/[^a-zA-Z0-9\s/-]/g, '')
    .replace(/\s{2,}/g, ' ')
    .slice(0, LIMITS.MAX_SEMESTER_LEN);
}

export function sanitizeCourseCodeInput(value) {
  return String(value || '')
    .toUpperCase()
    .replace(/[^A-Z0-9-]/g, '')
    .slice(0, LIMITS.MAX_COURSE_CODE_LEN);
}

export function sanitizeCourseNameInput(value) {
  return String(value || '')
    .replace(/[^a-zA-Z0-9\s&\-():./]/g, '')
    .replace(/\s{2,}/g, ' ')
    .slice(0, LIMITS.MAX_COURSE_NAME_LEN);
}

export function validateCourseName(value) {
  const trimmed = String(value || '').trim();
  return (
    trimmed.length >= LIMITS.MIN_COURSE_NAME_LETTERS &&
    trimmed.length <= LIMITS.MAX_COURSE_NAME_LEN &&
    REGEXES.TWO_LETTERS.test(trimmed)
  );
}

export function sanitizeOverrideDateInput(value) {
  return String(value || '')
    .replace(/[^a-zA-Z0-9\s\-()/]/g, '')
    .slice(0, LIMITS.MAX_OVERRIDE_DATE_LEN);
}

export function sanitizeDigitsInput(value, maxLen = 3) {
  return String(value || '')
    .replace(/\D/g, '')
    .slice(0, maxLen);
}

export function clampInt(value, min, max) {
  const n = parseInt(String(value || ''), 10);
  if (!Number.isFinite(n)) return min;
  return Math.min(max, Math.max(min, n));
}

export function parseTargetPct(raw) {
  const parsed = Number(raw);
  return Number.isFinite(parsed) && String(raw).trim() !== ''
    ? clampInt(Math.round(parsed), LIMITS.MIN_TARGET_PCT, LIMITS.MAX_TARGET_PCT)
    : LIMITS.DEFAULT_TARGET_PCT;
}
