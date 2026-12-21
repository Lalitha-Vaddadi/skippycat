export const DAYS = [
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday'
];

export const SCREENS = {
  SPLASH: 'splash',
  ONBOARDING: 'onboarding',
  AUTH: 'auth',
  SETUP: 'setup',
  DASHBOARD: 'dashboard',
  DETAIL: 'detail',
  TIMETABLE: 'timetable',
  CHAT: 'chat'
};

export const RESTORABLE_SCREENS = new Set([
  SCREENS.SPLASH,
  SCREENS.ONBOARDING,
  SCREENS.AUTH,
  SCREENS.SETUP,
  SCREENS.DASHBOARD,
  SCREENS.TIMETABLE,
  SCREENS.CHAT
]);

export const STORAGE_KEYS = {
  THEME: 'skippycat_theme',
  LAST_SCREEN: 'skippycat_last_screen',
  ACCOUNTS: 'skippycat_accounts_v1',
  SESSION: 'skippycat_session_v1',
  USER_DATA_PREFIX: 'skippycat_userdata_v1_'
};

export const LIMITS = {
  MIN_TARGET_PCT: 1,
  MAX_TARGET_PCT: 100,
  DEFAULT_TARGET_PCT: 75,
  MIN_PASSWORD_LEN: 6,
  MAX_PASSWORD_LEN: 64,
  MAX_NAME_LEN: 60,
  MIN_NAME_LETTERS: 2,
  MAX_EMAIL_LEN: 100,
  MAX_ROLL_LEN: 20,
  MAX_YEAR_LEN: 9,
  MAX_SEMESTER_LEN: 24,
  MAX_COURSE_CODE_LEN: 16,
  MIN_COURSE_CODE_LEN: 2,
  MAX_COURSE_NAME_LEN: 80,
  MIN_COURSE_NAME_LETTERS: 2,
  MAX_OVERRIDE_DATE_LEN: 24,
  MAX_CHAT_LEN: 500,
  MAX_COURSE_COUNT: 999,
  MAX_WORKING_DAYS: 365,
  MAX_TENTATIVE_DAYS: 60,
  MAX_DAY_SLOTS: 12,
  DEFAULT_WORKING_DAYS: 80,
  DEFAULT_HOLIDAYS: 15,
  MAX_UPLOAD_BYTES: 3.2 * 1024 * 1024,
  CLOUD_SAVE_DEBOUNCE_MS: 400,
  CHAT_HISTORY_CONTEXT: 6
};

export const REGEXES = {
  ROLL_NUMBER: /^[A-Z]{2}\.[A-Z]{2}\.[UP]\d[A-Z]{2,5}\d{4,6}$/,
  ROLL_PARTS: /^([UP]\d)([A-Z]{2,5})(\d{2})(\d+)$/,
  EMAIL: /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/,
  ACADEMIC_YEAR: /^\d{4}(?:[-–]\d{2,4})?$/,
  ISO_DATE: /^\d{4}-\d{2}-\d{2}$/,
  TWO_LETTERS: /[a-zA-Z]{2,}/
};

export const EMPTY_TIMETABLE = {
  Monday: {},
  Tuesday: {},
  Wednesday: {},
  Thursday: {},
  Friday: {},
  Saturday: {}
};

export const EMPTY_CALENDAR_ESTIMATE = {
  academicYear: '',
  semesterName: '',
  termLabel: '',
  startDate: '',
  endDate: '',
  estimatedWorkingDays: LIMITS.DEFAULT_WORKING_DAYS,
  estimatedHolidaysAndBreaks: LIMITS.DEFAULT_HOLIDAYS,
  tentativeExtraDays: 0,
  overrides: []
};

export const CREATOR_INFO = {
  NAME: 'Lalitha Vaddadi',
  LINKEDIN_URL: 'https://www.linkedin.com/in/lalitha-vaddadi-75a690307',
  INSTAGRAM_URL: 'https://www.instagram.com/vaddadilalitha',
  INSTAGRAM_HANDLE: '@vaddadilalitha'
};

export const API_ROUTES = {
  CHAT: '/api/chat',
  PARSE_SCHEDULE: '/api/parse-schedule'
};
