export const STRINGS = {
  APP: {
    NAME: 'SKIPPY CAT',
    TAB_TITLE: 'SkippyCat Attendance Club',
    TAGLINE_LINE_1: 'Know when to nap,',
    TAGLINE_LINE_2: 'know when to show up.',
    CLUB_TITLE: 'SkippyCat’s Club',
    CLUB_DESC:
      'Sign in with your university email & roll number, upload your academic calendar and timetable, and ask SkippyCat anytime.',
    LOADING: 'Loading SkippyCat...',
    DEFAULT_TERM: 'Your Semester',
    CREATED_BY: 'Created by',
    LINKEDIN: 'LinkedIn'
  },
  NAV: {
    MY_CLASSES: 'My Classes',
    TIMETABLE: 'Timetable',
    ASK_CAT: 'Ask Cat'
  },
  ACTIONS: {
    BACK: 'Back',
    SKIP: 'Skip',
    LETS_GO: 'Let’s Go',
    QUICK_INTRO: 'Quick Intro',
    SIGN_IN_JOIN: 'Sign In / Join',
    COMPLETE_SETUP: 'Complete Setup',
    SIGN_IN: 'Sign In',
    CREATE_ACCOUNT: 'Create Account',
    SIGN_OUT: 'Sign Out',
    CANCEL: 'Cancel',
    CLEAR: 'Clear',
    SAVE_PROFILE: 'Save Profile',
    SAVE_AND_BACK: 'Save & Back',
    ADD: 'Add',
    ADD_CLASS: 'Add Class',
    ADD_COURSE: 'Add Course',
    ADD_COURSE_MANUAL: '+ Add Course Manually',
    UPLOAD_BOTH: 'Upload Timetable & Calendar',
    UPLOAD_CALENDAR: 'Upload Calendar',
    UPLOAD_TIMETABLE: 'Upload Timetable',
    RESET_CALENDAR: 'Reset Calendar',
    EDIT_LINK: 'Edit →',
    CHAT_LINK: 'Chat →',
    FORGOT_PASSWORD: 'Forgot password?'
  },
  ATTENDANCE: {
    PRESENT: 'Present',
    PRESENT_NOTE: 'Regular classes attended',
    DUTY_LEAVE: 'Duty Leave',
    DUTY_INCLUDED_NOTE: 'Counted as present',
    DUTY_EXCLUDED_NOTE: 'Excluded from present',
    ABSENT: 'Absent',
    ABSENT_NOTE: 'Classes skipped or missed',
    TARGET_CUTOFF: 'Target Cutoff',
    GOAL: 'Goal',
    DUTY_PREFIX: 'Duty',
    DUTY_EQUAL_PRESENT: 'Duty = Present',
    INCLUDED_LABEL: 'Present',
    EXCLUDED_LABEL: 'Excluded',
    DUTY_COUNTED_BTN: 'Counted as Present',
    ON: 'ON',
    OFF: 'OFF',
    SAFE_PURR: 'Purring smoothly above the cutoff!',
    LOW_ESPRESSO: 'Extra espresso needed—time to attend!',
    QUICK_CHECK_PREFIX: 'Quick Check: If I miss',
    QUICK_CHECK_SUFFIX: 'more'
  },
  COURSES: {
    YOUR_COURSES: 'Your Courses',
    COURSES_SUBTITLE: 'Tap any card to adjust or simulate skips',
    NO_COURSES_EMPTY:
      'No courses added yet. Upload your timetable or add courses manually.',
    ADD_NEW_COURSE: 'Add New Course',
    COURSE_CODE: 'Course Code',
    COURSE_CODE_PLACEHOLDER: 'e.g. 22AIE304',
    COURSE_NAME: 'Course Name *',
    COURSE_NAME_PLACEHOLDER: 'e.g. Machine Learning'
  },
  TIMETABLE: {
    TITLE: 'Timetable & Calendar',
    SUBTITLE:
      'Upload your academic calendar & timetable or adjust term dates and overrides below.',
    CALENDAR_CARD_TITLE: 'Academic Calendar',
    CALENDAR_CARD_DESC:
      'Upload PDF, screenshot, .ics, or .json to auto-fill semester, year, dates, and working days.',
    TIMETABLE_CARD_TITLE: 'Weekly Timetable',
    TIMETABLE_CARD_DESC:
      'Upload timetable screenshot, PDF, .csv, or .json to load your courses & Mon–Sat slots.',
    ACADEMIC_YEAR: 'Academic Year',
    ACADEMIC_YEAR_PLACEHOLDER: '2026-27',
    SEMESTER: 'Semester',
    SEMESTER_PLACEHOLDER: 'Odd Sem',
    START_DATE: 'Start Date',
    END_DATE: 'End Date',
    BASE_WORKING_DAYS: 'Base Working Days',
    TENTATIVE_DAYS: 'Tentative +/- Days',
    HOLIDAYS_BREAKS: 'Holidays / Breaks',
    SPECIAL_OVERRIDES: 'Special Timetable Overrides',
    NO_OVERRIDES: 'No special schedule overrides yet.',
    OVERRIDE_DATE_PLACEHOLDER: 'Date e.g. 01-Oct (Thu)',
    FREE_DAY: 'No classes — cat nap day',
    NEED_COURSE_HINT:
      'Add a course on My Classes first (or upload a timetable above).'
  },
  AUTH: {
    SUBTITLE:
      'Sign in with your student email & roll number to access your dashboard',
    CLOUD_BADGE: 'Cloud Auth (Firebase)',
    LOCAL_BADGE: 'Browser Auth (Local)',
    FULL_NAME: 'Full Name *',
    FULL_NAME_PLACEHOLDER: 'e.g. Arjun Menon',
    ROLL_NUMBER: 'Roll Number *',
    ROLL_PLACEHOLDER: 'BL.XX.U4...',
    EMAIL: 'Student Email *',
    EMAIL_PLACEHOLDER: 'name@students.amrita.edu',
    PASSWORD: 'Password *',
    PASSWORD_PLACEHOLDER: 'Minimum 6 characters',
    CONFIRM_PASSWORD: 'Confirm Password *',
    CONFIRM_PLACEHOLDER: 'Re-enter password',
    SHOW: 'Show',
    HIDE: 'Hide',
    SUBMIT_SIGN_IN: 'Sign In to SkippyCat',
    SUBMIT_CREATE: 'Create Account & Continue',
    PLEASE_WAIT: 'Please wait...',
    SETUP_TITLE: 'Set Up Your Schedule',
    SETUP_STEP_1: '1. Academic Term & Rules',
    SETUP_STEP_2: '2. Upload Calendar & Timetable (Optional, can update anytime)',
    SETUP_STEP_2_DESC:
      'Uploading auto-updates your semester, year, dates, splash screen, courses, and weekly schedule.',
    SETUP_SUBMIT: 'Save Profile & Open Dashboard →',
    PROFILE_MODAL_TITLE: 'Student Profile',
    LOCAL_MODE_WARN:
      'Local browser storage only — add VITE_FIREBASE_* env vars in Vercel to sync across laptop & phone.',
    VERIFY_TITLE: 'Verify Your Email',
    VERIFY_BTN: 'I’ve Verified — Continue',
    VERIFY_RESEND: 'Resend Verification Email'
  },
  VALIDATION: {
    NAME_INVALID: 'Enter at least 2 letters.',
    ROLL_INVALID: 'Must match format XX.XX.U4XXX00000 (e.g. BL.SC.U4...)',
    EMAIL_INVALID: 'Enter a valid email address.',
    PASS_MATCH_INVALID: 'Passwords do not match.',
    YEAR_INVALID: 'Use 2026-27 or 2026',
    END_AFTER_START: 'Must be after Start Date',
    COURSE_CODE_INVALID: 'At least 2 characters (or leave blank).',
    FORM_FIX_ERRORS: 'Please fix the highlighted fields before continuing.',
    RESET_NEEDS_EMAIL: 'Enter a valid email above first, then click Forgot Password.',
    LOCAL_NO_RESET:
      'Browser-only mode does not send emails. Enable Firebase Auth or register with another email.'
  },
  CHAT: {
    TITLE: 'Ask SkippyCat',
    PLACEHOLDER: 'Ask SkippyCat anything...',
    CALCULATING: 'SkippyCat is calculating...',
    ASK_SUBTITLE: 'Ask about skips, recovery, or semester estimates.',
    QUICK_CHIPS: [
      'Which class needs recovery?',
      'Rough total classes this sem?',
      'Can I skip Monday classes?'
    ],
    FALLBACK_BUSY:
      'Meow—the AI is busy right now. Try asking again in a moment!',
    NOT_CONFIGURED: 'Meow—AI chat is not configured on the server yet.'
  },
  SYNC: {
    SAVING: 'Saving...',
    CLOUD_SAVED: 'Cloud saved',
    LOCAL_SAVED: 'Saved locally'
  }
};
