import React, { useState, useEffect, useMemo, useRef } from 'react';
import { initializeApp, getApps, getApp } from 'firebase/app';
import {
  getAuth,
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  sendPasswordResetEmail,
  sendEmailVerification,
  signOut as firebaseSignOut,
  updateProfile,
  onAuthStateChanged
} from 'firebase/auth';
import {
  getFirestore,
  doc,
  setDoc,
  onSnapshot
} from 'firebase/firestore';

import {
  IconArrowLeft,
  IconPlus,
  IconMinus,
  IconTrash,
  IconSend,
  IconCalendar,
  IconMessageCircle,
  IconX,
  IconHome,
  IconChevronRight,
  IconUserCheck,
  IconLogOut,
  IconCloud,
  IconRefreshCw,
  CoolCatHeroSVG,
  SkippyStampSVG,
  OnboardingCatDoodleSVG,
  SubjectReactionCatSVG,
  PeekingCatSVG,
  CreatorCredit,
  ThemeToggleButton
} from './components/CatIllustrations.jsx';
import { ModalShell, FieldFeedback, inputBorderClass } from './components/FormControls.jsx';
import ScheduleUploader from './components/ScheduleUploader.jsx';
import { AuthScreen, EmailVerifyScreen, ProfileSetupScreen } from './components/AuthScreens.jsx';

import {
  DAYS,
  SCREENS,
  RESTORABLE_SCREENS,
  STORAGE_KEYS,
  LIMITS,
  EMPTY_TIMETABLE,
  EMPTY_CALENDAR_ESTIMATE,
  API_ROUTES
} from './constants/appConstants.js';
import { STRINGS } from './constants/localStrings.js';

import { getAttendanceStats } from './utils/attendance.js';
import {
  formatTermDisplay,
  formatDateWindow,
  mergeParsedTimetable,
  normalizeDayCounts,
  normalizeTimetableCounts,
  getDayTotalSlots,
  toISODate
} from './utils/scheduleParsers.js';
import {
  safeStorageGet,
  safeStorageSet,
  getLocalSession,
  clearLocalSession,
  registerLocalAccount,
  signInLocalAccount,
  readLocalUserData,
  writeLocalUserData
} from './utils/authUtils.js';
import {
  normalizeRollNumber,
  validateRollNumber,
  parseRollNumberMeta,
  sanitizeNameInput,
  validateFullName,
  sanitizeRollInput,
  sanitizeAcademicYearInput,
  validateAcademicYear,
  sanitizeSemesterInput,
  sanitizeCourseCodeInput,
  sanitizeCourseNameInput,
  validateCourseName,
  sanitizeOverrideDateInput,
  sanitizeDigitsInput,
  clampInt,
  parseTargetPct
} from './utils/validators.js';

const NAV_ITEMS = [
  { id: SCREENS.DASHBOARD, label: STRINGS.NAV.MY_CLASSES, icon: IconHome },
  { id: SCREENS.TIMETABLE, label: STRINGS.NAV.TIMETABLE, icon: IconCalendar },
  { id: SCREENS.CHAT, label: STRINGS.NAV.ASK_CAT, icon: IconMessageCircle }
];

// --- SAFE FIREBASE INITIALIZATION ---
function resolveFirebaseConfig() {
  try {
    const env = import.meta.env || {};
    if (env.VITE_FIREBASE_CONFIG) return JSON.parse(env.VITE_FIREBASE_CONFIG);
    const apiKey = env.VITE_FIREBASE_API_KEY || env.FIREBASE_API_KEY;
    const projectId = env.VITE_FIREBASE_PROJECT_ID || env.FIREBASE_PROJECT_ID;
    if (apiKey && projectId) {
      return {
        apiKey,
        authDomain: env.VITE_FIREBASE_AUTH_DOMAIN || env.FIREBASE_AUTH_DOMAIN,
        projectId,
        storageBucket: env.VITE_FIREBASE_STORAGE_BUCKET || env.FIREBASE_STORAGE_BUCKET,
        messagingSenderId:
          env.VITE_FIREBASE_MESSAGING_SENDER_ID || env.FIREBASE_MESSAGING_SENDER_ID,
        appId: env.VITE_FIREBASE_APP_ID || env.FIREBASE_APP_ID
      };
    }
    if (typeof __firebase_config !== 'undefined' && __firebase_config) {
      return typeof __firebase_config === 'string'
        ? JSON.parse(__firebase_config)
        : __firebase_config;
    }
  } catch (err) {
    console.warn('Invalid Firebase config, using local browser auth mode:', err);
  }
  return null;
}

let firebaseApp = null;
let auth = null;
let db = null;

try {
  const parsedConfig = resolveFirebaseConfig();
  if (parsedConfig?.apiKey) {
    firebaseApp = getApps().length > 0 ? getApp() : initializeApp(parsedConfig);
    auth = getAuth(firebaseApp);
    db = getFirestore(firebaseApp);
  }
} catch (err) {
  console.warn('Running with local browser auth mode:', err);
}

const firebaseEnabled = Boolean(auth && db);

function formatAuthError(err) {
  const code = err?.code || '';
  if (code === 'auth/email-already-in-use') {
    return 'An account with this email already exists. Please sign in instead.';
  }
  if (code === 'auth/invalid-credential' || code === 'auth/wrong-password' || code === 'auth/user-not-found') {
    return 'Incorrect email or password.';
  }
  if (code === 'auth/too-many-requests') {
    return 'Too many attempts. Please wait a minute and try again.';
  }
  if (code === 'auth/operation-not-allowed') {
    return 'Enable Email/Password sign-in in Firebase Console -> Authentication -> Sign-in method.';
  }
  return err?.message || 'Authentication failed. Please try again.';
}

// --- GEMINI CHAT PROXY CALLER ---
async function askSkippyCatAI(userPrompt, history, contextText) {
  const proxyUrl = import.meta.env?.VITE_CHAT_API_URL || API_ROUTES.CHAT;
  const systemInstruction = `You are SkippyCat, a cool, laid-back cat mascot who helps college students track their attendance.
Keep responses concise, warm, clever, and easy to read on both phone and laptop.

LIVE STUDENT DATA:
${contextText}

RULES:
- Use exact numbers from the student's courses, timetable, and academic calendar.
- Clarify when numbers are rough calendar estimates.
- Keep answers under 100 words.`;

  const contents = [
    ...history.map((m) => ({
      role: m.role === 'user' ? 'user' : 'model',
      parts: [{ text: String(m.text || '') }]
    })),
    { role: 'user', parts: [{ text: String(userPrompt || '') }] }
  ];

  let delay = 800;
  for (let i = 0; i < 2; i++) {
    try {
      const res = await fetch(proxyUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ systemInstruction, contents })
      });

      if (res.status >= 400 && res.status < 500 && res.status !== 429) {
        const errBody = await res.json().catch(() => ({}));
        return errBody.error || STRINGS.CHAT.NOT_CONFIGURED;
      }
      if (!res.ok) {
        const errBody = await res.json().catch(() => ({}));
        if (i === 1 && errBody.error) return errBody.error;
        throw new Error(`HTTP ${res.status}`);
      }

      const data = await res.json();
      const reply = data?.reply || data?.candidates?.[0]?.content?.parts?.[0]?.text;
      if (reply) return reply;
      throw new Error('Empty reply');
    } catch {
      if (i === 1) return STRINGS.CHAT.FALLBACK_BUSY;
      await new Promise((r) => setTimeout(r, delay));
      delay *= 2;
    }
  }
  return STRINGS.CHAT.FALLBACK_BUSY;
}

export default function App() {
  // Theme State (Dark / Light)
  const [isDark, setIsDark] = useState(() =>
    document.documentElement.classList.contains('dark')
  );

  useEffect(() => {
    document.documentElement.classList.toggle('dark', isDark);
    safeStorageSet(STORAGE_KEYS.THEME, isDark ? 'dark' : 'light');
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', isDark ? '#111113' : '#032B8D');
  }, [isDark]);

  const toggleDarkMode = () => setIsDark((prev) => !prev);

  // Auth & User Profile State
  const [session, setSession] = useState(null);
  const [authReady, setAuthReady] = useState(!firebaseEnabled);
  const [dataHydrated, setDataHydrated] = useState(false);
  const [syncStatus, setSyncStatus] = useState('local');
  const [syncError, setSyncError] = useState('');

  const [profile, setProfile] = useState({
    fullName: '',
    email: '',
    rollNumber: '',
    academicYear: '',
    semester: '',
    profileComplete: false
  });

  // Persistent Screen Routing
  const [screen, setScreen] = useState(() => {
    const saved = safeStorageGet(STORAGE_KEYS.LAST_SCREEN, '');
    return saved && RESTORABLE_SCREENS.has(saved) ? saved : SCREENS.SPLASH;
  });

  useEffect(() => {
    const toPersist = screen === SCREENS.DETAIL ? SCREENS.DASHBOARD : screen;
    safeStorageSet(STORAGE_KEYS.LAST_SCREEN, toPersist);
  }, [screen]);

  useEffect(() => {
    if (!authReady || !dataHydrated || !session) return;
    if (screen === SCREENS.SPLASH || screen === SCREENS.AUTH) {
      setScreen(profile.profileComplete ? SCREENS.DASHBOARD : SCREENS.SETUP);
    }
  }, [authReady, dataHydrated, session, profile.profileComplete, screen]);

  // Core Attendance & Schedule State
  const [subjects, setSubjects] = useState([]);
  const [targetPct, setTargetPct] = useState(LIMITS.DEFAULT_TARGET_PCT);
  const [targetPctInput, setTargetPctInput] = useState(String(LIMITS.DEFAULT_TARGET_PCT));
  const [dutyCountsAsPresent, setDutyCountsAsPresent] = useState(true);
  const [calendarEstimate, setCalendarEstimate] = useState(EMPTY_CALENDAR_ESTIMATE);
  const [timetable, setTimetable] = useState(EMPTY_TIMETABLE);
  const [addingToDay, setAddingToDay] = useState(null);

  const [newOverride, setNewOverride] = useState({
    dateLabel: '',
    effectiveDay: DAYS[0],
    note: ''
  });

  // Modals & Drafts
  const [showProfileModal, setShowProfileModal] = useState(false);
  const [profileDraft, setProfileDraft] = useState({ fullName: '', rollNumber: '' });
  const [draftSubject, setDraftSubject] = useState(null);
  const [quickSkipCount, setQuickSkipCount] = useState(0);

  const [showAddModal, setShowAddModal] = useState(false);
  const [newSubForm, setNewSubForm] = useState({
    code: '',
    name: '',
    present: 0,
    duty: 0,
    absent: 0
  });

  // Chat State
  const [chatMessages, setChatMessages] = useState([]);
  const [chatInput, setChatInput] = useState('');
  const [isAiLoading, setIsAiLoading] = useState(false);
  const chatEndRef = useRef(null);
  const lastSavedPayloadRef = useRef('');

  // Initialize Auth Session
  useEffect(() => {
    if (!firebaseEnabled) {
      setSession(getLocalSession());
      setAuthReady(true);
      return;
    }

    const unsubscribe = onAuthStateChanged(auth, (fbUser) => {
      setSession(
        fbUser
          ? {
              uid: fbUser.uid,
              email: fbUser.email || '',
              emailVerified: Boolean(fbUser.emailVerified),
              mode: 'firebase'
            }
          : null
      );
      setAuthReady(true);
    });
    return () => unsubscribe();
  }, []);

  const applyUserData = (data, fallbackEmail = '') => {
    const nextProfile = {
      fullName: data?.profile?.fullName || '',
      email: data?.profile?.email || fallbackEmail || '',
      rollNumber: data?.profile?.rollNumber || '',
      academicYear: data?.profile?.academicYear || '',
      semester: data?.profile?.semester || '',
      profileComplete: Boolean(data?.profile?.profileComplete)
    };
    const nextSubjects = Array.isArray(data?.subjects) ? data.subjects : [];
    const nextTarget =
      typeof data?.targetPct === 'number' ? data.targetPct : LIMITS.DEFAULT_TARGET_PCT;
    const nextDuty =
      typeof data?.dutyCountsAsPresent === 'boolean' ? data.dutyCountsAsPresent : true;
    const nextTimetable =
      data?.timetable && typeof data.timetable === 'object'
        ? normalizeTimetableCounts(data.timetable)
        : EMPTY_TIMETABLE;
    const nextCalendar =
      data?.calendarEstimate && typeof data.calendarEstimate === 'object'
        ? { ...EMPTY_CALENDAR_ESTIMATE, ...data.calendarEstimate }
        : EMPTY_CALENDAR_ESTIMATE;

    lastSavedPayloadRef.current = JSON.stringify({
      profile: nextProfile,
      subjects: nextSubjects,
      targetPct: nextTarget,
      dutyCountsAsPresent: nextDuty,
      timetable: nextTimetable,
      calendarEstimate: nextCalendar
    });

    setProfile(nextProfile);
    setSubjects(nextSubjects);
    setTargetPct(nextTarget);
    setTargetPctInput(String(nextTarget));
    setDutyCountsAsPresent(nextDuty);
    setTimetable(nextTimetable);
    setCalendarEstimate(nextCalendar);
  };

  // Load / Subscribe to Active User Data
  useEffect(() => {
    if (!authReady) return;

    if (!session) {
      applyUserData(null, '');
      setDataHydrated(true);
      setSyncStatus('local');
      return;
    }

    applyUserData(readLocalUserData(session.uid), session.email);

    if (session.mode !== 'firebase' || !db) {
      setDataHydrated(true);
      setSyncStatus('local');
      return;
    }

    setDataHydrated(false);
    setSyncError('');
    const unsubscribe = onSnapshot(
      doc(db, 'users', session.uid),
      (snap) => {
        setSyncError('');
        if (snap.exists()) {
          applyUserData(snap.data(), session.email);
          setSyncStatus('synced');
        } else {
          setSyncStatus('local');
        }
        setDataHydrated(true);
      },
      (err) => {
        console.warn('Firestore read fallback:', err);
        setSyncError('Cloud sync blocked—check Firestore Rules in Firebase Console.');
        setSyncStatus('local');
        setDataHydrated(true);
      }
    );
    return () => unsubscribe();
  }, [authReady, session]);

  // Persist Active User Data
  useEffect(() => {
    if (!authReady || !session || !dataHydrated) return;

    const payload = {
      profile,
      subjects,
      targetPct,
      dutyCountsAsPresent,
      timetable,
      calendarEstimate
    };
    const serialized = JSON.stringify(payload);
    writeLocalUserData(session.uid, payload);

    if (session.mode !== 'firebase' || !db) return;
    if (serialized === lastSavedPayloadRef.current) return;

    const timer = setTimeout(async () => {
      try {
        setSyncStatus('saving');
        await setDoc(
          doc(db, 'users', session.uid),
          { ...payload, updatedAt: new Date().toISOString() },
          { merge: true }
        );
        lastSavedPayloadRef.current = serialized;
        setSyncError('');
        setSyncStatus('synced');
      } catch (err) {
        console.warn('Firestore write error:', err);
        setSyncError('Cloud save failed—check Firestore Rules in Firebase Console.');
        setSyncStatus('local');
      }
    }, LIMITS.CLOUD_SAVE_DEBOUNCE_MS);

    return () => clearTimeout(timer);
  }, [
    authReady,
    session,
    dataHydrated,
    profile,
    subjects,
    targetPct,
    dutyCountsAsPresent,
    timetable,
    calendarEstimate
  ]);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [chatMessages, isAiLoading, screen]);

  const termDisplay = useMemo(() => formatTermDisplay(calendarEstimate), [calendarEstimate]);
  const dateWindow = useMemo(() => formatDateWindow(calendarEstimate), [calendarEstimate]);

  useEffect(() => {
    const firstName = profile.fullName ? profile.fullName.split(' ')[0] : '';
    const greetingName = firstName ? ` ${firstName}` : '';
    const termNote =
      termDisplay !== STRINGS.APP.DEFAULT_TERM
        ? `your **${termDisplay}** calendar${dateWindow ? ` (${dateWindow})` : ''}`
        : 'your live courses and timetable';

    setChatMessages((prev) =>
      prev.length === 0
        ? [
            {
              id: 1,
              role: 'model',
              text: `Meow${greetingName}! I'm **SkippyCat**. I've got ${termNote} right here. Ask me anything!`
            }
          ]
        : prev
    );
  }, [profile.fullName, termDisplay, dateWindow]);

  const subjectsWithStats = useMemo(
    () =>
      subjects.map((sub) => ({
        ...sub,
        stats: getAttendanceStats(sub, targetPct, dutyCountsAsPresent)
      })),
    [subjects, targetPct, dutyCountsAsPresent]
  );

  const roughScheduleSummary = useMemo(() => {
    const weeklySlots = DAYS.reduce((acc, d) => acc + getDayTotalSlots(timetable[d]), 0);
    const totalWorkingDays = Math.max(
      1,
      Number(calendarEstimate.estimatedWorkingDays || 0) +
        Number(calendarEstimate.tentativeExtraDays || 0)
    );
    const roughTotalSemClasses = Math.round(totalWorkingDays * (weeklySlots / DAYS.length));
    return { weeklySlots, totalWorkingDays, roughTotalSemClasses };
  }, [timetable, calendarEstimate]);

  const aiContextSummary = useMemo(() => {
    const subSummary = subjectsWithStats
      .map((s) => {
        const st = s.stats;
        const advice = st.isSafe
          ? `Can safely skip ${st.canSkip} class(es).`
          : st.impossibleTarget
          ? `Cannot reach ${targetPct}% because of existing absences.`
          : `Needs ${st.needToAttend} consecutive classes to hit ${targetPct}% (${st.strictlyAbove} to cross strictly above ${targetPct}%).`;
        return `- ${s.name} (${s.code}): Present=${s.present}, Duty=${s.duty}, Absent=${s.absent} => ${st.attended}/${st.total} (${st.pct.toFixed(1)}%). ${advice}`;
      })
      .join('\n');

    const ttSummary = DAYS.map((day) => {
      const counts = normalizeDayCounts(timetable[day]);
      const parts = Object.entries(counts)
        .map(([id, count]) => {
          const name = subjects.find((s) => s.id === id)?.name || id;
          return count > 1 ? `${name} (${count}x)` : name;
        })
        .filter(Boolean);
      return `- ${day}: ${parts.length ? parts.join(', ') : 'Free day'}`;
    }).join('\n');

    const overridesSummary = (calendarEstimate.overrides || [])
      .map((o) => `${o.dateLabel} -> ${o.effectiveDay} timetable (${o.note})`)
      .join('; ');

    return `Student: ${profile.fullName || 'Student'} (${profile.rollNumber || 'No roll number'})
Target Attendance Threshold: ${targetPct}%
Duty Counts as Present: ${dutyCountsAsPresent ? 'YES' : 'NO'}
Academic Term: ${termDisplay}${dateWindow ? ` (${dateWindow})` : ''}
Rough Calendar Estimate: ~${roughScheduleSummary.totalWorkingDays} working days (base ${calendarEstimate.estimatedWorkingDays} + tentative adjustment ${calendarEstimate.tentativeExtraDays}), ~${calendarEstimate.estimatedHolidaysAndBreaks} holidays/breaks, ~${roughScheduleSummary.roughTotalSemClasses} rough total classes across ${roughScheduleSummary.weeklySlots} weekly slots.
Special Timetable Overrides: ${overridesSummary || 'None'}

SUBJECTS:
${subSummary || 'No subjects added yet.'}

WEEKLY TIMETABLE:
${ttSummary}`;
  }, [
    profile,
    subjectsWithStats,
    targetPct,
    dutyCountsAsPresent,
    termDisplay,
    dateWindow,
    calendarEstimate,
    roughScheduleSummary,
    timetable,
    subjects
  ]);

  const goHome = () => {
    setScreen(SCREENS.DASHBOARD);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // --- AUTH HANDLERS ---
  const handleSignIn = async ({ email, password }) => {
    if (firebaseEnabled) {
      try {
        await signInWithEmailAndPassword(auth, email, password);
        setScreen(SCREENS.DASHBOARD);
        return;
      } catch (err) {
        throw new Error(formatAuthError(err));
      }
    }
    const sess = await signInLocalAccount({ email, password });
    setSession(sess);
    const data = readLocalUserData(sess.uid);
    setScreen(data?.profile?.profileComplete ? SCREENS.DASHBOARD : SCREENS.SETUP);
  };

  const handleRegister = async ({ fullName, email, rollNumber, password }) => {
    const cleanRoll = normalizeRollNumber(rollNumber);
    if (firebaseEnabled) {
      try {
        const cred = await createUserWithEmailAndPassword(auth, email, password);
        await updateProfile(cred.user, { displayName: fullName });
        const initialData = {
          profile: {
            fullName,
            email: email.toLowerCase(),
            rollNumber: cleanRoll,
            academicYear: '',
            semester: '',
            profileComplete: false
          },
          subjects: [],
          targetPct: LIMITS.DEFAULT_TARGET_PCT,
          dutyCountsAsPresent: true,
          timetable: EMPTY_TIMETABLE,
          calendarEstimate: EMPTY_CALENDAR_ESTIMATE,
          createdAt: new Date().toISOString()
        };
        writeLocalUserData(cred.user.uid, initialData);
        applyUserData(initialData, email);
        await setDoc(doc(db, 'users', cred.user.uid), initialData);
        await sendEmailVerification(cred.user).catch(() => {});
        setScreen(SCREENS.SETUP);
        return;
      } catch (err) {
        throw new Error(formatAuthError(err));
      }
    }

    const { session: sess, initialData } = await registerLocalAccount({
      email,
      password,
      fullName,
      rollNumber: cleanRoll
    });
    applyUserData(initialData, email);
    setSession(sess);
    setScreen(SCREENS.SETUP);
  };

  const handleCheckEmailVerified = async () => {
    if (!auth?.currentUser) return false;
    await auth.currentUser.reload();
    const verified = Boolean(auth.currentUser.emailVerified);
    if (verified) {
      setSession((prev) => (prev ? { ...prev, emailVerified: true } : prev));
    }
    return verified;
  };

  const handleResendVerification = async () => {
    if (!auth?.currentUser) return;
    await sendEmailVerification(auth.currentUser);
  };

  const handleForgotPassword = async (email) => {
    if (firebaseEnabled) {
      try {
        await sendPasswordResetEmail(auth, email);
        return `Password reset email sent to ${email}. Check your inbox.`;
      } catch (err) {
        throw new Error(formatAuthError(err));
      }
    }
    return STRINGS.VALIDATION.LOCAL_NO_RESET;
  };

  const handleSignOut = async () => {
    if (firebaseEnabled) {
      await firebaseSignOut(auth);
    } else {
      clearLocalSession();
      setSession(null);
    }
    setShowProfileModal(false);
    setChatMessages([]);
    setScreen(SCREENS.AUTH);
  };

  // --- PROFILE & UPLOAD HANDLERS ---
  const handleCalendarImported = (parsed) => {
    setCalendarEstimate((prev) => ({ ...prev, ...parsed, tentativeExtraDays: 0 }));
    setProfile((prev) => ({
      ...prev,
      academicYear: parsed.academicYear || prev.academicYear,
      semester: parsed.semesterName || prev.semester
    }));
  };

  const handleTimetableImported = (parsed) => {
    const { nextSubjects, nextTimetable } = mergeParsedTimetable(parsed, subjects);
    if (nextSubjects.length > 0) setSubjects(nextSubjects);
    setTimetable(nextTimetable);
  };

  const handleCompleteSetup = ({ fullName, rollNumber, academicYear, semester }) => {
    setProfile((prev) => ({
      ...prev,
      fullName,
      rollNumber,
      academicYear,
      semester,
      profileComplete: true
    }));
    setScreen(SCREENS.DASHBOARD);
  };

  const openProfileModal = () => {
    setProfileDraft({
      fullName: profile.fullName || '',
      rollNumber: profile.rollNumber || ''
    });
    setShowProfileModal(true);
  };

  const profileNameValid = validateFullName(profileDraft.fullName);
  const profileRollValid = validateRollNumber(profileDraft.rollNumber);
  const canSaveProfile = profileNameValid && profileRollValid;

  const handleSaveProfileModal = (e) => {
    e.preventDefault();
    if (!canSaveProfile) return;
    setProfile((prev) => ({
      ...prev,
      fullName: profileDraft.fullName.trim(),
      rollNumber: normalizeRollNumber(profileDraft.rollNumber)
    }));
    setShowProfileModal(false);
  };

  const handleTargetChange = (raw) => {
    const clean = sanitizeDigitsInput(raw, 3);
    setTargetPctInput(clean);
    const parsed = Number(clean);
    if (
      clean !== '' &&
      Number.isFinite(parsed) &&
      parsed >= LIMITS.MIN_TARGET_PCT &&
      parsed <= LIMITS.MAX_TARGET_PCT
    ) {
      setTargetPct(parsed);
    }
  };

  const handleTargetBlur = () => {
    const clamped = parseTargetPct(targetPctInput);
    setTargetPct(clamped);
    setTargetPctInput(String(clamped));
  };

  // --- COURSE & TIMETABLE HANDLERS ---
  const openSubjectDetail = (sub) => {
    setDraftSubject({ ...sub });
    setQuickSkipCount(0);
    setScreen(SCREENS.DETAIL);
  };

  const handleSaveDetail = () => {
    if (!draftSubject) return;
    setSubjects((prev) => prev.map((s) => (s.id === draftSubject.id ? draftSubject : s)));
    setScreen(SCREENS.DASHBOARD);
  };

  const handleDeleteSubject = (id) => {
    setSubjects((prev) => prev.filter((s) => s.id !== id));
    setTimetable((prev) => {
      const updated = {};
      DAYS.forEach((d) => {
        const counts = normalizeDayCounts(prev?.[d]);
        const { [id]: _removed, ...rest } = counts;
        updated[d] = rest;
      });
      return updated;
    });
    if (screen === SCREENS.DETAIL) setScreen(SCREENS.DASHBOARD);
  };

  const updateDaySubjectCount = (day, subId, delta) => {
    setTimetable((prev) => {
      const current = normalizeDayCounts(prev?.[day]);
      const nextCount = (current[subId] || 0) + delta;
      if (nextCount <= 0) {
        const { [subId]: _removed, ...rest } = current;
        return { ...prev, [day]: rest };
      }
      return {
        ...prev,
        [day]: { ...current, [subId]: Math.min(LIMITS.MAX_DAY_SLOTS, nextCount) }
      };
    });
  };

  const cleanNewCourseCode = sanitizeCourseCodeInput(newSubForm.code);
  const newCourseCodeValid =
    cleanNewCourseCode === '' || cleanNewCourseCode.length >= LIMITS.MIN_COURSE_CODE_LEN;
  const newCourseNameValid = validateCourseName(newSubForm.name);
  const canCreateCourse = newCourseCodeValid && newCourseNameValid;

  const handleCreateSubject = (e) => {
    e.preventDefault();
    if (!canCreateCourse) return;
    const code = cleanNewCourseCode || `SUB${Math.floor(100 + Math.random() * 900)}`;
    const newItem = {
      id: `${code}-${Date.now()}`,
      code,
      name: newSubForm.name.trim(),
      present: clampInt(newSubForm.present, 0, LIMITS.MAX_COURSE_COUNT),
      duty: clampInt(newSubForm.duty, 0, LIMITS.MAX_COURSE_COUNT),
      absent: clampInt(newSubForm.absent, 0, LIMITS.MAX_COURSE_COUNT)
    };
    setSubjects((prev) => [...prev, newItem]);
    setNewSubForm({ code: '', name: '', present: 0, duty: 0, absent: 0 });
    setShowAddModal(false);
  };

  const handleAddOverride = (e) => {
    e.preventDefault();
    if (!newOverride.dateLabel.trim()) return;
    setCalendarEstimate((prev) => ({
      ...prev,
      overrides: [
        ...(prev.overrides || []),
        {
          id: `ov-${Date.now()}`,
          dateLabel: newOverride.dateLabel.trim(),
          effectiveDay: newOverride.effectiveDay,
          note: newOverride.note.trim() || `${newOverride.effectiveDay} schedule`
        }
      ]
    }));
    setNewOverride({ dateLabel: '', effectiveDay: DAYS[0], note: '' });
  };

  const handleSendChat = async (presetText) => {
    const query = (presetText ?? chatInput).trim();
    if (!query || isAiLoading) return;

    setChatMessages((prev) => [...prev, { id: Date.now(), role: 'user', text: query }]);
    setChatInput('');
    setIsAiLoading(true);

    const reply = await askSkippyCatAI(
      query,
      chatMessages.slice(-LIMITS.CHAT_HISTORY_CONTEXT),
      aiContextSummary
    );
    setChatMessages((prev) => [...prev, { id: Date.now() + 1, role: 'model', text: reply }]);
    setIsAiLoading(false);
  };

  const formatChatBubble = (text) =>
    String(text || '')
      .split('\n')
      .map((line, i) => {
        const segments = line.split(/(\*\*.*?\*\*)/g);
        return (
          <p key={i} className={line.trim() === '' ? 'h-2' : 'mb-1 last:mb-0'}>
            {segments.map((seg, j) =>
              seg.startsWith('**') && seg.endsWith('**') ? (
                <strong key={j} className="font-bold text-[#032B8D] dark:text-[#F7EFE1]">
                  {seg.slice(2, -2)}
                </strong>
              ) : (
                <span key={j}>{seg}</span>
              )
            )}
          </p>
        );
      });

  const formatStatusMessage = (stats) => {
    if (stats.isSafe) {
      return stats.canSkip === 0
        ? 'On the edge — don’t skip the next class'
        : `Safe to skip ${stats.canSkip} class${stats.canSkip === 1 ? '' : 'es'}`;
    }
    if (stats.impossibleTarget) {
      return `Cannot reach ${targetPct}% after an absence`;
    }
    return `Attend next ${stats.needToAttend} class${stats.needToAttend === 1 ? '' : 'es'} to hit ${targetPct}%`;
  };

  // Loading gate
  if (!authReady || (session && !dataHydrated)) {
    return (
      <div className="min-h-screen bg-[#032B8D] dark:bg-[#111113] text-[#F7EFE1] flex items-center justify-center">
        <div className="text-center space-y-3">
          <CoolCatHeroSVG className="w-32 h-32 mx-auto animate-pulse" />
          <p className="text-xs font-bold tracking-widest uppercase">{STRINGS.APP.LOADING}</p>
        </div>
      </div>
    );
  }

  // SCREEN 1: SPLASH
  if (screen === SCREENS.SPLASH) {
    const splashBadgeParts = [termDisplay, dateWindow || null, `${targetPct}% Club`].filter(
      Boolean
    );

    const handlePrimaryAction = () => {
      if (!session) setScreen(SCREENS.AUTH);
      else if (!profile.profileComplete) setScreen(SCREENS.SETUP);
      else setScreen(SCREENS.DASHBOARD);
    };

    return (
      <div className="min-h-screen bg-[#032B8D] dark:bg-[#111113] text-[#F7EFE1] flex flex-col items-center justify-between px-6 py-8 select-none transition-colors">
        <div className="w-full max-w-md flex justify-end">
          <ThemeToggleButton isDark={isDark} onToggle={toggleDarkMode} compact onBlueBg />
        </div>

        <div className="w-full max-w-md flex-1 flex flex-col items-center justify-center text-center">
          {session && profile.rollNumber && (
            <div className="mb-4 px-4 py-1 rounded-full border border-[#F7EFE1]/35 text-[11px] font-bold tracking-wider uppercase text-[#F7EFE1]/90">
              {profile.fullName} • {profile.rollNumber}
            </div>
          )}

          <h1
            style={{ fontFamily: "'Anton', sans-serif" }}
            className="text-7xl sm:text-8xl leading-[0.88] tracking-wide uppercase text-[#F7EFE1]"
          >
            SKIPPY
            <br />
            CAT
          </h1>

          <div className="-mt-3 mb-4">
            <CoolCatHeroSVG className="w-60 h-60 sm:w-64 sm:h-64" />
          </div>

          <p
            style={{ fontFamily: "'Caveat', cursive" }}
            className="text-2xl sm:text-3xl text-[#F7EFE1]/95 leading-snug max-w-xs"
          >
            {STRINGS.APP.TAGLINE_LINE_1}
            <br />
            {STRINGS.APP.TAGLINE_LINE_2}
          </p>

          <div className="mt-9 flex flex-wrap items-center justify-center gap-3.5 w-full">
            <button
              onClick={() => setScreen(SCREENS.ONBOARDING)}
              className="px-7 py-3 rounded-full border border-[#F7EFE1] text-[#F7EFE1] text-sm font-semibold hover:bg-[#F7EFE1]/10 active:scale-95 transition"
            >
              {STRINGS.ACTIONS.QUICK_INTRO}
            </button>
            <button
              onClick={handlePrimaryAction}
              className="px-8 py-3 rounded-full bg-[#F7EFE1] text-[#032B8D] text-sm font-bold hover:bg-white active:scale-95 transition shadow-lg"
            >
              {!session
                ? STRINGS.ACTIONS.SIGN_IN_JOIN
                : !profile.profileComplete
                ? STRINGS.ACTIONS.COMPLETE_SETUP
                : STRINGS.NAV.MY_CLASSES}
            </button>
          </div>
        </div>

        <div className="mt-8 space-y-3 text-center">
          <p className="text-[11px] tracking-widest uppercase text-[#F7EFE1]/65">
            {splashBadgeParts.join(' • ')}
          </p>
          <CreatorCredit dark compact />
        </div>
      </div>
    );
  }

  // SCREEN 1B: ONBOARDING
  if (screen === SCREENS.ONBOARDING) {
    const goNext = () => {
      if (!session) setScreen(SCREENS.AUTH);
      else if (!profile.profileComplete) setScreen(SCREENS.SETUP);
      else setScreen(SCREENS.DASHBOARD);
    };

    return (
      <div className="min-h-screen bg-[#F7EFE1] dark:bg-[#111113] text-[#14171F] dark:text-[#F7EFE1] flex flex-col items-center justify-between px-6 py-8 transition-colors">
        <div className="w-full max-w-md flex justify-end">
          <ThemeToggleButton isDark={isDark} onToggle={toggleDarkMode} compact />
        </div>

        <div className="w-full max-w-md flex-1 flex flex-col items-center justify-center text-center">
          <OnboardingCatDoodleSVG className="w-64 h-56 mb-6" />
          <div className="flex items-center gap-2 mb-7">
            <span className="w-7 h-1.5 rounded-full bg-[#14171F] dark:bg-[#F7EFE1]" />
            <span className="w-1.5 h-1.5 rounded-full bg-[#14171F]/25 dark:bg-[#F7EFE1]/25" />
            <span className="w-1.5 h-1.5 rounded-full bg-[#14171F]/25 dark:bg-[#F7EFE1]/25" />
          </div>
          <h2 className="text-2xl font-extrabold tracking-tight">{STRINGS.APP.CLUB_TITLE}</h2>
          <p className="mt-2.5 text-sm text-[#14171F]/70 dark:text-[#F7EFE1]/70 max-w-xs leading-relaxed">
            {STRINGS.APP.CLUB_DESC}
          </p>
        </div>

        <div className="w-full max-w-md flex items-center justify-between pt-6">
          <button
            onClick={goNext}
            className="px-4 py-2 text-sm font-semibold text-[#032B8D] dark:text-[#F7EFE1] hover:underline"
          >
            {STRINGS.ACTIONS.SKIP}
          </button>
          <button
            onClick={goNext}
            className="px-7 py-2.5 rounded-full bg-[#032B8D] dark:bg-[#F7EFE1] dark:text-[#111113] text-[#F7EFE1] text-sm font-bold hover:bg-[#02216e] dark:hover:bg-white active:scale-95 transition"
          >
            {STRINGS.ACTIONS.LETS_GO}
          </button>
        </div>
      </div>
    );
  }

  // AUTH & PROFILE SETUP GATES
  if (!session || screen === SCREENS.AUTH) {
    return (
      <AuthScreen
        firebaseEnabled={firebaseEnabled}
        isDark={isDark}
        onToggleDark={toggleDarkMode}
        onSignIn={handleSignIn}
        onRegister={handleRegister}
        onForgotPassword={handleForgotPassword}
        onBackToSplash={() => setScreen(SCREENS.SPLASH)}
      />
    );
  }

  if (session.mode === 'firebase' && !session.emailVerified) {
    return (
      <EmailVerifyScreen
        email={session.email}
        isDark={isDark}
        onToggleDark={toggleDarkMode}
        onCheckVerified={handleCheckEmailVerified}
        onResend={handleResendVerification}
        onSignOut={handleSignOut}
      />
    );
  }

  if (!profile.profileComplete || screen === SCREENS.SETUP) {
    return (
      <ProfileSetupScreen
        profile={profile}
        calendarEstimate={calendarEstimate}
        subjectsCount={subjects.length}
        weeklySlotsCount={roughScheduleSummary.weeklySlots}
        targetPctInput={targetPctInput}
        dutyCountsAsPresent={dutyCountsAsPresent}
        isDark={isDark}
        onToggleDark={toggleDarkMode}
        onTargetChange={handleTargetChange}
        onTargetBlur={handleTargetBlur}
        onToggleDuty={() => setDutyCountsAsPresent((d) => !d)}
        onCalendarImported={handleCalendarImported}
        onTimetableImported={handleTimetableImported}
        onUpdateCalendarMeta={(meta) =>
          setCalendarEstimate((prev) => ({ ...prev, ...meta }))
        }
        onCompleteSetup={handleCompleteSetup}
        onSignOut={handleSignOut}
      />
    );
  }

  const rollMeta = parseRollNumberMeta(profile.rollNumber);
  const calendarYearValid = validateAcademicYear(calendarEstimate.academicYear);
  const isoCalStart = toISODate(calendarEstimate.startDate);
  const isoCalEnd = toISODate(calendarEstimate.endDate);
  const calendarDatesValid = !(isoCalStart && isoCalEnd && isoCalStart > isoCalEnd);

  const detailRows = [
    { key: 'present', label: STRINGS.ATTENDANCE.PRESENT, note: STRINGS.ATTENDANCE.PRESENT_NOTE },
    {
      key: 'duty',
      label: STRINGS.ATTENDANCE.DUTY_LEAVE,
      note: dutyCountsAsPresent
        ? STRINGS.ATTENDANCE.DUTY_INCLUDED_NOTE
        : STRINGS.ATTENDANCE.DUTY_EXCLUDED_NOTE
    },
    { key: 'absent', label: STRINGS.ATTENDANCE.ABSENT, note: STRINGS.ATTENDANCE.ABSENT_NOTE }
  ];

  const countInputFields = [
    { key: 'present', label: STRINGS.ATTENDANCE.PRESENT },
    { key: 'duty', label: STRINGS.ATTENDANCE.DUTY_LEAVE },
    { key: 'absent', label: STRINGS.ATTENDANCE.ABSENT }
  ];

  const syncLabel =
    syncStatus === 'saving'
      ? STRINGS.SYNC.SAVING
      : syncStatus === 'synced'
      ? STRINGS.SYNC.CLOUD_SAVED
      : STRINGS.SYNC.LOCAL_SAVED;

  return (
    <div className="min-h-screen bg-[#F7EFE1] dark:bg-[#111113] text-[#14171F] dark:text-[#F7EFE1] flex flex-col md:flex-row transition-colors">
      {/* DESKTOP SIDEBAR */}
      <aside className="hidden md:flex md:w-64 lg:w-72 md:flex-col md:fixed md:inset-y-0 border-r border-[#14171F]/15 dark:border-[#F7EFE1]/15 bg-[#F7EFE1] dark:bg-[#111113] px-6 py-8 justify-between">
        <div>
          <div className="flex items-center justify-between gap-2">
            <button
              onClick={goHome}
              className="flex items-center gap-3 text-left group min-w-0"
              title="Go to Home"
            >
              <SkippyStampSVG className="w-12 h-12 shrink-0 group-hover:rotate-6 transition-transform" />
              <div className="min-w-0">
                <span
                  style={{ fontFamily: "'Anton', sans-serif" }}
                  className="text-2xl tracking-wide text-[#032B8D] dark:text-[#F7EFE1] block leading-none"
                >
                  {STRINGS.APP.NAME}
                </span>
                <span className="text-[11px] font-medium text-[#14171F]/60 dark:text-[#F7EFE1]/65 block truncate">
                  {termDisplay}
                </span>
              </div>
            </button>

            <ThemeToggleButton isDark={isDark} onToggle={toggleDarkMode} compact />
          </div>

          <nav className="mt-10 space-y-2.5">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const active =
                screen === item.id ||
                (screen === SCREENS.DETAIL && item.id === SCREENS.DASHBOARD);
              return (
                <button
                  key={item.id}
                  onClick={() => setScreen(item.id)}
                  className={`w-full flex items-center gap-3 px-5 py-3.5 rounded-full text-sm font-bold transition ${
                    active
                      ? 'bg-[#032B8D] dark:bg-[#F7EFE1] dark:text-[#111113] text-[#F7EFE1]'
                      : 'border border-[#14171F]/20 dark:border-[#F7EFE1]/20 text-[#14171F] dark:text-[#F7EFE1] hover:border-[#032B8D] dark:hover:border-[#F7EFE1]'
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  {item.label}
                </button>
              );
            })}
          </nav>
        </div>

        <div className="space-y-3">
          <button
            onClick={openProfileModal}
            className="w-full p-4 rounded-3xl border border-[#14171F]/20 dark:border-[#F7EFE1]/15 hover:border-[#032B8D] dark:hover:border-[#F7EFE1] text-left transition"
          >
            <div className="flex items-center justify-between text-xs font-extrabold text-[#032B8D] dark:text-[#F7EFE1]">
              <span className="inline-flex items-center gap-1.5 truncate">
                <IconUserCheck className="w-3.5 h-3.5 shrink-0" />
                {profile.fullName || 'Student'}
              </span>
              <IconCloud className="w-3.5 h-3.5 shrink-0" />
            </div>
            <div className="text-[11px] font-bold text-[#14171F]/75 dark:text-[#F7EFE1]/80 mt-1 truncate">
              {profile.rollNumber}
            </div>
            <div className="text-[10px] text-[#14171F]/55 dark:text-[#F7EFE1]/55 truncate">
              {profile.email}
            </div>
          </button>

          <div className="p-4 rounded-3xl border border-[#14171F]/20 dark:border-[#F7EFE1]/15 space-y-3">
            <div className="flex items-center justify-between text-xs font-bold">
              <span>{STRINGS.ATTENDANCE.TARGET_CUTOFF}</span>
              <div className="flex items-center gap-1">
                <input
                  type="number"
                  min={LIMITS.MIN_TARGET_PCT}
                  max={LIMITS.MAX_TARGET_PCT}
                  value={targetPctInput}
                  onChange={(e) => handleTargetChange(e.target.value)}
                  onBlur={handleTargetBlur}
                  className="w-12 text-center rounded-full border border-[#14171F]/25 dark:border-[#F7EFE1]/25 bg-transparent py-0.5 font-extrabold text-[#032B8D] dark:text-[#F7EFE1]"
                />
                <span>%</span>
              </div>
            </div>

            <div className="flex items-center justify-between text-xs font-bold">
              <span>{STRINGS.ATTENDANCE.DUTY_EQUAL_PRESENT}</span>
              <button
                onClick={() => setDutyCountsAsPresent(!dutyCountsAsPresent)}
                className={`px-3 py-1 rounded-full text-[11px] font-bold transition ${
                  dutyCountsAsPresent
                    ? 'bg-[#032B8D] dark:bg-[#F7EFE1] dark:text-[#111113] text-[#F7EFE1]'
                    : 'border border-[#14171F]/25 dark:border-[#F7EFE1]/25 text-[#14171F]/70 dark:text-[#F7EFE1]/70'
                }`}
              >
                {dutyCountsAsPresent ? STRINGS.ATTENDANCE.ON : STRINGS.ATTENDANCE.OFF}
              </button>
            </div>
          </div>

          <div className="pt-1">
            <CreatorCredit compact />
          </div>
        </div>
      </aside>

      {/* MAIN CONTENT VIEWPORT */}
      <div className="flex-1 md:pl-64 lg:pl-72 flex flex-col min-h-screen pb-24 md:pb-10">
        <div className="w-full max-w-2xl mx-auto px-4 sm:px-5 pt-5 sm:pt-10 flex-1 flex flex-col">
          {/* SCREEN 2: DASHBOARD */}
          {screen === SCREENS.DASHBOARD && (
            <div className="space-y-5">
              <div className="flex items-center justify-between gap-2">
                <button
                  onClick={goHome}
                  className="flex items-center gap-2.5 min-w-0 text-left"
                  title="Home"
                >
                  <SkippyStampSVG className="w-12 h-12 sm:w-14 sm:h-14 shrink-0" />
                  <div className="md:hidden min-w-0">
                    <h1
                      style={{ fontFamily: "'Anton', sans-serif" }}
                      className="text-2xl tracking-wide text-[#032B8D] dark:text-[#F7EFE1] leading-none"
                    >
                      {STRINGS.APP.NAME}
                    </h1>
                    <span className="text-[11px] text-[#14171F]/70 dark:text-[#F7EFE1]/70 font-bold block truncate">
                      {profile.rollNumber}
                    </span>
                  </div>
                </button>

                <div className="flex items-center gap-2 shrink-0">
                  <ThemeToggleButton isDark={isDark} onToggle={toggleDarkMode} compact />
                  <button
                    onClick={openProfileModal}
                    className="px-3.5 py-2 rounded-full border border-[#14171F]/25 dark:border-[#F7EFE1]/20 hover:border-[#032B8D] dark:hover:border-[#F7EFE1] text-xs font-bold text-[#032B8D] dark:text-[#F7EFE1] whitespace-nowrap transition"
                  >
                    {profile.fullName ? profile.fullName.split(' ')[0] : 'Profile'}
                  </button>
                </div>
              </div>

              <div className="flex items-center justify-between gap-2 flex-wrap">
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => setDutyCountsAsPresent(!dutyCountsAsPresent)}
                    className={`px-3.5 py-1.5 rounded-full text-xs font-bold border whitespace-nowrap transition ${
                      dutyCountsAsPresent
                        ? 'bg-[#032B8D] dark:bg-[#F7EFE1] border-[#032B8D] dark:border-[#F7EFE1] text-[#F7EFE1] dark:text-[#111113]'
                        : 'border-[#14171F]/25 dark:border-[#F7EFE1]/20 text-[#14171F] dark:text-[#F7EFE1]'
                    }`}
                  >
                    {STRINGS.ATTENDANCE.DUTY_PREFIX}:{' '}
                    {dutyCountsAsPresent
                      ? STRINGS.ATTENDANCE.INCLUDED_LABEL
                      : STRINGS.ATTENDANCE.EXCLUDED_LABEL}
                  </button>

                  <div className="flex items-center gap-1 px-3 py-1.5 rounded-full border border-[#14171F]/25 dark:border-[#F7EFE1]/20 text-xs font-bold whitespace-nowrap">
                    <span className="text-[#14171F]/60 dark:text-[#F7EFE1]/65">
                      {STRINGS.ATTENDANCE.GOAL}
                    </span>
                    <input
                      type="number"
                      min={LIMITS.MIN_TARGET_PCT}
                      max={LIMITS.MAX_TARGET_PCT}
                      value={targetPctInput}
                      onChange={(e) => handleTargetChange(e.target.value)}
                      onBlur={handleTargetBlur}
                      className="w-9 text-center bg-transparent font-extrabold text-[#032B8D] dark:text-[#F7EFE1] focus:outline-none"
                    />
                    <span>%</span>
                  </div>
                </div>

                <span className="text-[11px] font-bold text-[#032B8D] dark:text-[#F7EFE1] whitespace-nowrap">
                  • {syncLabel}
                </span>
              </div>

              {syncError && (
                <div className="rounded-2xl border border-[#B91C1C]/25 dark:border-[#F87171]/30 bg-[#B91C1C]/10 dark:bg-[#F87171]/10 px-4 py-2 text-xs font-bold text-[#B91C1C] dark:text-[#FCA5A5]">
                  {syncError}
                </div>
              )}

              <button
                onClick={() => setScreen(SCREENS.TIMETABLE)}
                className="w-full rounded-3xl border border-[#14171F]/20 dark:border-[#F7EFE1]/15 hover:border-[#032B8D] dark:hover:border-[#F7EFE1] bg-[#EFE5D4]/60 dark:bg-[#1A1A1E] px-4 sm:px-5 py-3.5 flex items-center justify-between gap-3 text-left transition"
              >
                <div className="min-w-0">
                  <div className="text-xs font-extrabold text-[#032B8D] dark:text-[#F7EFE1] truncate">
                    {termDisplay}
                    {dateWindow ? ` • ${dateWindow}` : ''}
                  </div>
                  <div className="text-xs text-[#14171F]/75 dark:text-[#F7EFE1]/75 mt-0.5">
                    ~{roughScheduleSummary.totalWorkingDays} working days • ~
                    {calendarEstimate.estimatedHolidaysAndBreaks} breaks • ~
                    {roughScheduleSummary.roughTotalSemClasses} classes
                  </div>
                </div>
                <span className="text-xs font-extrabold text-[#032B8D] dark:text-[#F7EFE1] shrink-0 whitespace-nowrap">
                  {STRINGS.ACTIONS.EDIT_LINK}
                </span>
              </button>

              <div className="flex items-center justify-between gap-3 pt-1">
                <div className="min-w-0 flex-1">
                  <h2 className="text-xl sm:text-2xl font-extrabold tracking-tight">
                    {STRINGS.COURSES.YOUR_COURSES}
                  </h2>
                  <p className="text-xs text-[#14171F]/65 dark:text-[#F7EFE1]/65 mt-0.5 truncate">
                    {STRINGS.COURSES.COURSES_SUBTITLE}
                  </p>
                </div>
                <button
                  onClick={() => setShowAddModal(true)}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full border border-[#14171F]/25 dark:border-[#F7EFE1]/20 hover:border-[#032B8D] dark:hover:border-[#F7EFE1] text-xs font-bold text-[#032B8D] dark:text-[#F7EFE1] whitespace-nowrap shrink-0 transition"
                >
                  <IconPlus className="w-3.5 h-3.5 shrink-0" />
                  <span>{STRINGS.ACTIONS.ADD_CLASS}</span>
                </button>
              </div>

              {subjectsWithStats.length === 0 ? (
                <div className="rounded-3xl border border-dashed border-[#14171F]/25 dark:border-[#F7EFE1]/20 p-7 text-center space-y-3">
                  <p className="text-sm font-bold text-[#14171F]/70 dark:text-[#F7EFE1]/75">
                    {STRINGS.COURSES.NO_COURSES_EMPTY}
                  </p>
                  <div className="flex flex-wrap justify-center gap-2.5">
                    <button
                      onClick={() => setScreen(SCREENS.TIMETABLE)}
                      className="px-5 py-2.5 rounded-full bg-[#032B8D] dark:bg-[#F7EFE1] dark:text-[#111113] text-[#F7EFE1] text-xs font-extrabold"
                    >
                      {STRINGS.ACTIONS.UPLOAD_BOTH}
                    </button>
                    <button
                      onClick={() => setShowAddModal(true)}
                      className="px-5 py-2.5 rounded-full border border-[#032B8D] dark:border-[#F7EFE1]/35 text-[#032B8D] dark:text-[#F7EFE1] text-xs font-extrabold"
                    >
                      {STRINGS.ACTIONS.ADD_COURSE_MANUAL}
                    </button>
                  </div>
                </div>
              ) : (
                <div className="space-y-3">
                  {subjectsWithStats.map((sub) => {
                    const { stats } = sub;
                    return (
                      <button
                        key={sub.id}
                        onClick={() => openSubjectDetail(sub)}
                        className="w-full text-left rounded-[1.75rem] border border-[#14171F]/20 dark:border-[#F7EFE1]/15 hover:border-[#032B8D] dark:hover:border-[#F7EFE1] bg-[#F7EFE1] dark:bg-[#1A1A1E] hover:bg-[#EFE5D4]/60 dark:hover:bg-[#222227] px-5 py-4 transition-all flex items-center justify-between gap-3 group active:scale-[0.99]"
                      >
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-2">
                            <span className="text-[11px] font-bold uppercase tracking-wider text-[#032B8D] dark:text-[#F7EFE1]">
                              {sub.code}
                            </span>
                            <span className="text-[#14171F]/30 dark:text-[#F7EFE1]/30">•</span>
                            <span className="text-[11px] font-semibold text-[#14171F]/60 dark:text-[#F7EFE1]/65">
                              {stats.attended}/{stats.total} classes
                            </span>
                          </div>
                          <h3 className="text-base font-extrabold truncate mt-0.5">{sub.name}</h3>
                          <p
                            className={`text-xs font-semibold mt-1 ${
                              stats.isSafe
                                ? 'text-[#032B8D] dark:text-[#F7EFE1]'
                                : 'text-[#B91C1C] dark:text-[#F87171]'
                            }`}
                          >
                            {formatStatusMessage(stats)}
                          </p>
                        </div>

                        <div className="flex items-center gap-2 shrink-0">
                          <span
                            className={`px-3.5 py-1.5 rounded-full text-sm font-extrabold ${
                              stats.isSafe
                                ? 'bg-[#032B8D] dark:bg-[#F7EFE1] dark:text-[#111113] text-[#F7EFE1]'
                                : 'border-2 border-[#B91C1C] dark:border-[#F87171] text-[#B91C1C] dark:text-[#F87171]'
                            }`}
                          >
                            {stats.pct.toFixed(1)}%
                          </span>
                          <IconChevronRight className="w-4 h-4 text-[#14171F]/40 dark:text-[#F7EFE1]/40 group-hover:translate-x-0.5 transition-transform" />
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}

              <button
                onClick={() => setScreen(SCREENS.CHAT)}
                className="w-full rounded-full bg-[#032B8D] dark:bg-[#F7EFE1] dark:text-[#111113] text-[#F7EFE1] px-6 py-4 flex items-center justify-between hover:bg-[#02216e] dark:hover:bg-white transition shadow-md mt-2"
              >
                <div className="text-left min-w-0 pr-3">
                  <div className="text-sm font-extrabold">{STRINGS.CHAT.TITLE}</div>
                  <div className="text-xs text-[#F7EFE1]/80 dark:text-[#111113]/75 truncate">
                    {STRINGS.CHAT.ASK_SUBTITLE}
                  </div>
                </div>
                <span className="px-3.5 py-1.5 rounded-full bg-[#F7EFE1] dark:bg-[#111113] text-[#032B8D] dark:text-[#F7EFE1] text-xs font-extrabold shrink-0 whitespace-nowrap">
                  {STRINGS.ACTIONS.CHAT_LINK}
                </span>
              </button>

              <div className="pt-3 pb-2 md:hidden">
                <CreatorCredit compact />
              </div>
            </div>
          )}

          {/* SCREEN 3: SUBJECT DETAIL */}
          {screen === SCREENS.DETAIL &&
            draftSubject &&
            (() => {
              const liveStats = getAttendanceStats(draftSubject, targetPct, dutyCountsAsPresent);
              const simTotal = liveStats.total + quickSkipCount;
              const simPct = simTotal === 0 ? 100 : (liveStats.attended / simTotal) * 100;
              const simStats = getAttendanceStats(
                {
                  present: draftSubject.present,
                  duty: draftSubject.duty,
                  absent: draftSubject.absent + quickSkipCount
                },
                targetPct,
                dutyCountsAsPresent
              );

              return (
                <div className="flex-1 flex flex-col justify-between space-y-6">
                  <div className="space-y-6">
                    <div className="flex items-center justify-between">
                      <button
                        onClick={() => setScreen(SCREENS.DASHBOARD)}
                        className="p-2 -ml-2 rounded-full hover:bg-[#14171F]/5 dark:hover:bg-[#F7EFE1]/10 text-[#032B8D] dark:text-[#F7EFE1] transition"
                        aria-label="Back to Dashboard"
                      >
                        <IconArrowLeft className="w-6 h-6" />
                      </button>

                      <span className="text-xs font-extrabold uppercase tracking-widest text-[#032B8D] dark:text-[#F7EFE1]">
                        {draftSubject.code}
                      </span>

                      <button
                        onClick={() => handleDeleteSubject(draftSubject.id)}
                        className="p-2 -mr-2 rounded-full hover:bg-[#B91C1C]/10 text-[#14171F]/50 dark:text-[#F7EFE1]/50 hover:text-[#B91C1C] dark:hover:text-[#F87171] transition"
                        title="Delete Course"
                      >
                        <IconTrash className="w-5 h-5" />
                      </button>
                    </div>

                    <div>
                      <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
                        {draftSubject.name}
                      </h1>
                      <p className="text-sm text-[#14171F]/70 dark:text-[#F7EFE1]/75 mt-1.5 leading-relaxed">
                        Currently at{' '}
                        <strong className="text-[#032B8D] dark:text-[#F7EFE1]">
                          {liveStats.pct.toFixed(1)}%
                        </strong>{' '}
                        ({liveStats.attended} of {liveStats.total} classes).{' '}
                        {liveStats.isSafe
                          ? `You can safely skip ${liveStats.canSkip} class${liveStats.canSkip === 1 ? '' : 'es'}.`
                          : liveStats.impossibleTarget
                          ? `Cannot reach ${targetPct}% after an absence.`
                          : `Attend ${liveStats.needToAttend} class${liveStats.needToAttend === 1 ? '' : 'es'} to hit ${targetPct}% (${liveStats.strictlyAbove} for >${targetPct}%).`}
                      </p>
                    </div>

                    <div className="divide-y divide-[#14171F]/15 dark:divide-[#F7EFE1]/15 border-y border-[#14171F]/15 dark:border-[#F7EFE1]/15">
                      {detailRows.map((row) => (
                        <div key={row.key} className="py-4 flex items-center justify-between gap-4">
                          <div>
                            <div className="text-sm font-bold">{row.label}</div>
                            <div className="text-xs text-[#14171F]/55 dark:text-[#F7EFE1]/60">
                              {row.note}
                            </div>
                          </div>

                          <div className="inline-flex items-center bg-[#032B8D] dark:bg-[#F7EFE1] dark:text-[#111113] text-[#F7EFE1] rounded-full px-1.5 py-1 shadow-sm">
                            <button
                              type="button"
                              onClick={() =>
                                setDraftSubject((prev) => ({
                                  ...prev,
                                  [row.key]: Math.max(0, prev[row.key] - 1)
                                }))
                              }
                              className="w-8 h-8 rounded-full flex items-center justify-center hover:bg-white/15 dark:hover:bg-black/10 active:scale-90 transition"
                            >
                              <IconMinus className="w-4 h-4" />
                            </button>
                            <span className="w-10 text-center text-sm font-extrabold">
                              {draftSubject[row.key]}
                            </span>
                            <button
                              type="button"
                              onClick={() =>
                                setDraftSubject((prev) => ({
                                  ...prev,
                                  [row.key]: Math.min(LIMITS.MAX_COURSE_COUNT, prev[row.key] + 1)
                                }))
                              }
                              className="w-8 h-8 rounded-full flex items-center justify-center hover:bg-white/15 dark:hover:bg-black/10 active:scale-90 transition"
                            >
                              <IconPlus className="w-4 h-4" />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>

                    <div className="py-1 text-center">
                      <SubjectReactionCatSVG isSafe={liveStats.isSafe} />
                      <span
                        style={{ fontFamily: "'Caveat', cursive" }}
                        className="text-xl text-[#14171F]/75 dark:text-[#F7EFE1]/80 block -mt-1"
                      >
                        {liveStats.isSafe
                          ? STRINGS.ATTENDANCE.SAFE_PURR
                          : STRINGS.ATTENDANCE.LOW_ESPRESSO}
                      </span>
                    </div>

                    <div className="rounded-2xl bg-[#EAE0CE] dark:bg-[#1A1A1E] border border-transparent dark:border-[#F7EFE1]/10 px-4 py-3.5 space-y-2.5">
                      <div className="flex items-center justify-between gap-3">
                        <span className="text-xs font-bold">
                          {STRINGS.ATTENDANCE.QUICK_CHECK_PREFIX}
                        </span>
                        <div className="inline-flex items-center gap-2 bg-[#F7EFE1] dark:bg-[#111113] border border-[#14171F]/20 dark:border-[#F7EFE1]/20 rounded-full px-2 py-0.5">
                          <button
                            type="button"
                            onClick={() => setQuickSkipCount((c) => Math.max(0, c - 1))}
                            className="p-1 text-[#032B8D] dark:text-[#F7EFE1] hover:opacity-70"
                          >
                            <IconMinus className="w-3.5 h-3.5" />
                          </button>
                          <span className="text-xs font-extrabold w-5 text-center">
                            {quickSkipCount}
                          </span>
                          <button
                            type="button"
                            onClick={() => setQuickSkipCount((c) => c + 1)}
                            className="p-1 text-[#032B8D] dark:text-[#F7EFE1] hover:opacity-70"
                          >
                            <IconPlus className="w-3.5 h-3.5" />
                          </button>
                        </div>
                        <span className="text-xs font-bold">
                          {STRINGS.ATTENDANCE.QUICK_CHECK_SUFFIX}
                        </span>
                      </div>

                      {quickSkipCount > 0 && (
                        <div className="text-xs text-[#14171F]/80 dark:text-[#F7EFE1]/80 pt-1 border-t border-[#14171F]/10 dark:border-[#F7EFE1]/10 flex flex-wrap items-center justify-between gap-1">
                          <span>
                            Drops to{' '}
                            <strong
                              className={
                                simStats.isSafe
                                  ? 'text-[#032B8D] dark:text-[#F7EFE1]'
                                  : 'text-[#B91C1C] dark:text-[#F87171]'
                              }
                            >
                              {simPct.toFixed(2)}%
                            </strong>
                          </span>
                          <span>
                            {simStats.isSafe
                              ? `Still safe (${simStats.canSkip} skip left)`
                              : simStats.impossibleTarget
                              ? `Cannot reach ${targetPct}%`
                              : `Attend next ${simStats.needToAttend} to recover`}
                          </span>
                        </div>
                      )}
                    </div>
                  </div>

                  <button
                    onClick={handleSaveDetail}
                    className="w-full py-4 rounded-full bg-[#032B8D] dark:bg-[#F7EFE1] dark:text-[#111113] hover:bg-[#02216e] dark:hover:bg-white text-[#F7EFE1] text-sm font-extrabold tracking-wide shadow-lg active:scale-[0.99] transition"
                  >
                    {STRINGS.ACTIONS.SAVE_AND_BACK} — {liveStats.pct.toFixed(1)}%
                  </button>
                </div>
              );
            })()}

          {/* SCREEN 4: TIMETABLE & CALENDAR */}
          {screen === SCREENS.TIMETABLE && (
            <div className="space-y-6">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h1 className="text-2xl font-extrabold tracking-tight">
                    {STRINGS.TIMETABLE.TITLE}
                  </h1>
                  <p className="text-xs text-[#14171F]/65 dark:text-[#F7EFE1]/70 mt-1">
                    {STRINGS.TIMETABLE.SUBTITLE}
                  </p>
                </div>
                <div className="md:hidden">
                  <ThemeToggleButton isDark={isDark} onToggle={toggleDarkMode} compact />
                </div>
              </div>

              <ScheduleUploader
                onCalendarImported={handleCalendarImported}
                onTimetableImported={handleTimetableImported}
                calendarSummary={dateWindow ? `${termDisplay} (${dateWindow})` : termDisplay}
                timetableSummary={`${subjects.length} courses • ${roughScheduleSummary.weeklySlots} weekly slots`}
              />

              <div className="rounded-3xl border border-[#14171F]/20 dark:border-[#F7EFE1]/15 bg-[#EFE5D4]/60 dark:bg-[#1A1A1E] p-5 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <div className="text-sm font-extrabold text-[#032B8D] dark:text-[#F7EFE1]">
                      {termDisplay}
                    </div>
                    <div className="text-xs text-[#14171F]/65 dark:text-[#F7EFE1]/70">
                      {dateWindow ? `${dateWindow} • ` : ''}~{roughScheduleSummary.totalWorkingDays}{' '}
                      working days • ~{calendarEstimate.estimatedHolidaysAndBreaks} breaks • ~
                      {roughScheduleSummary.roughTotalSemClasses} classes
                    </div>
                  </div>
                  <button
                    onClick={() => setCalendarEstimate(EMPTY_CALENDAR_ESTIMATE)}
                    className="inline-flex items-center gap-1 px-3 py-1 rounded-full border border-[#14171F]/20 dark:border-[#F7EFE1]/20 text-[11px] font-bold hover:border-[#032B8D] dark:hover:border-[#F7EFE1]"
                  >
                    <IconRefreshCw className="w-3 h-3" />
                    {STRINGS.ACTIONS.RESET_CALENDAR}
                  </button>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                  <div
                    className={`rounded-2xl bg-[#F7EFE1] dark:bg-[#111113] border p-2.5 ${
                      calendarEstimate.academicYear && !calendarYearValid
                        ? 'border-[#B91C1C] dark:border-[#F87171]'
                        : 'border-[#14171F]/15 dark:border-[#F7EFE1]/15'
                    }`}
                  >
                    <div className="text-[10px] font-bold text-[#14171F]/60 dark:text-[#F7EFE1]/60">
                      {STRINGS.TIMETABLE.ACADEMIC_YEAR}
                    </div>
                    <input
                      type="text"
                      maxLength={LIMITS.MAX_YEAR_LEN}
                      placeholder={STRINGS.TIMETABLE.ACADEMIC_YEAR_PLACEHOLDER}
                      value={calendarEstimate.academicYear}
                      onChange={(e) => {
                        const academicYear = sanitizeAcademicYearInput(e.target.value);
                        setCalendarEstimate((prev) => ({
                          ...prev,
                          academicYear,
                          termLabel: [academicYear, prev.semesterName].filter(Boolean).join(' ')
                        }));
                      }}
                      className="mt-0.5 w-full bg-transparent text-xs font-extrabold text-[#032B8D] dark:text-[#F7EFE1] focus:outline-none"
                    />
                    {calendarEstimate.academicYear && !calendarYearValid && (
                      <p className="text-[10px] font-bold text-[#B91C1C] dark:text-[#F87171] mt-0.5">
                        {STRINGS.VALIDATION.YEAR_INVALID}
                      </p>
                    )}
                  </div>

                  <div className="rounded-2xl bg-[#F7EFE1] dark:bg-[#111113] border border-[#14171F]/15 dark:border-[#F7EFE1]/15 p-2.5">
                    <div className="text-[10px] font-bold text-[#14171F]/60 dark:text-[#F7EFE1]/60">
                      {STRINGS.TIMETABLE.SEMESTER}
                    </div>
                    <input
                      type="text"
                      maxLength={LIMITS.MAX_SEMESTER_LEN}
                      placeholder={STRINGS.TIMETABLE.SEMESTER_PLACEHOLDER}
                      value={calendarEstimate.semesterName}
                      onChange={(e) => {
                        const semesterName = sanitizeSemesterInput(e.target.value);
                        setCalendarEstimate((prev) => ({
                          ...prev,
                          semesterName,
                          termLabel: [prev.academicYear, semesterName].filter(Boolean).join(' ')
                        }));
                      }}
                      className="mt-0.5 w-full bg-transparent text-xs font-extrabold text-[#032B8D] dark:text-[#F7EFE1] focus:outline-none"
                    />
                  </div>

                  <div className="rounded-2xl bg-[#F7EFE1] dark:bg-[#111113] border border-[#14171F]/15 dark:border-[#F7EFE1]/15 p-2.5">
                    <div className="text-[10px] font-bold text-[#14171F]/60 dark:text-[#F7EFE1]/60">
                      {STRINGS.TIMETABLE.START_DATE}
                    </div>
                    <input
                      type="date"
                      value={isoCalStart}
                      onChange={(e) =>
                        setCalendarEstimate((prev) => ({ ...prev, startDate: e.target.value }))
                      }
                      className="mt-0.5 w-full bg-transparent text-xs font-extrabold focus:outline-none"
                    />
                  </div>

                  <div
                    className={`rounded-2xl bg-[#F7EFE1] dark:bg-[#111113] border p-2.5 ${
                      !calendarDatesValid
                        ? 'border-[#B91C1C] dark:border-[#F87171]'
                        : 'border-[#14171F]/15 dark:border-[#F7EFE1]/15'
                    }`}
                  >
                    <div className="text-[10px] font-bold text-[#14171F]/60 dark:text-[#F7EFE1]/60">
                      {STRINGS.TIMETABLE.END_DATE}
                    </div>
                    <input
                      type="date"
                      min={isoCalStart || undefined}
                      value={isoCalEnd}
                      onChange={(e) =>
                        setCalendarEstimate((prev) => ({ ...prev, endDate: e.target.value }))
                      }
                      className="mt-0.5 w-full bg-transparent text-xs font-extrabold focus:outline-none"
                    />
                    {!calendarDatesValid && (
                      <p className="text-[10px] font-bold text-[#B91C1C] dark:text-[#F87171] mt-0.5">
                        {STRINGS.VALIDATION.END_AFTER_START}
                      </p>
                    )}
                  </div>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                  <div className="rounded-2xl bg-[#F7EFE1] dark:bg-[#111113] border border-[#14171F]/15 dark:border-[#F7EFE1]/15 p-3">
                    <div className="text-[11px] font-bold text-[#14171F]/60 dark:text-[#F7EFE1]/60">
                      {STRINGS.TIMETABLE.BASE_WORKING_DAYS}
                    </div>
                    <input
                      type="number"
                      min="0"
                      max={LIMITS.MAX_WORKING_DAYS}
                      value={calendarEstimate.estimatedWorkingDays}
                      onChange={(e) =>
                        setCalendarEstimate((prev) => ({
                          ...prev,
                          estimatedWorkingDays: clampInt(
                            sanitizeDigitsInput(e.target.value, 3),
                            0,
                            LIMITS.MAX_WORKING_DAYS
                          )
                        }))
                      }
                      className="mt-1 w-full bg-transparent text-base font-extrabold text-[#032B8D] dark:text-[#F7EFE1] focus:outline-none"
                    />
                  </div>

                  <div className="rounded-2xl bg-[#F7EFE1] dark:bg-[#111113] border border-[#14171F]/15 dark:border-[#F7EFE1]/15 p-3">
                    <div className="text-[11px] font-bold text-[#14171F]/60 dark:text-[#F7EFE1]/60">
                      {STRINGS.TIMETABLE.TENTATIVE_DAYS}
                    </div>
                    <div className="mt-1 flex items-center justify-between">
                      <button
                        type="button"
                        onClick={() =>
                          setCalendarEstimate((prev) => ({
                            ...prev,
                            tentativeExtraDays: Math.max(
                              -LIMITS.MAX_TENTATIVE_DAYS,
                              prev.tentativeExtraDays - 1
                            )
                          }))
                        }
                        className="w-7 h-7 rounded-full border border-[#14171F]/20 dark:border-[#F7EFE1]/20 flex items-center justify-center font-bold"
                      >
                        -
                      </button>
                      <span className="text-base font-extrabold">
                        {calendarEstimate.tentativeExtraDays > 0
                          ? `+${calendarEstimate.tentativeExtraDays}`
                          : calendarEstimate.tentativeExtraDays}
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          setCalendarEstimate((prev) => ({
                            ...prev,
                            tentativeExtraDays: Math.min(
                              LIMITS.MAX_TENTATIVE_DAYS,
                              prev.tentativeExtraDays + 1
                            )
                          }))
                        }
                        className="w-7 h-7 rounded-full border border-[#14171F]/20 dark:border-[#F7EFE1]/20 flex items-center justify-center font-bold"
                      >
                        +
                      </button>
                    </div>
                  </div>

                  <div className="rounded-2xl bg-[#F7EFE1] dark:bg-[#111113] border border-[#14171F]/15 dark:border-[#F7EFE1]/15 p-3 col-span-2 sm:col-span-1">
                    <div className="text-[11px] font-bold text-[#14171F]/60 dark:text-[#F7EFE1]/60">
                      {STRINGS.TIMETABLE.HOLIDAYS_BREAKS}
                    </div>
                    <input
                      type="number"
                      min="0"
                      max={LIMITS.MAX_WORKING_DAYS}
                      value={calendarEstimate.estimatedHolidaysAndBreaks}
                      onChange={(e) =>
                        setCalendarEstimate((prev) => ({
                          ...prev,
                          estimatedHolidaysAndBreaks: clampInt(
                            sanitizeDigitsInput(e.target.value, 3),
                            0,
                            LIMITS.MAX_WORKING_DAYS
                          )
                        }))
                      }
                      className="mt-1 w-full bg-transparent text-base font-extrabold text-[#032B8D] dark:text-[#F7EFE1] focus:outline-none"
                    />
                  </div>
                </div>

                <div className="pt-1 space-y-2.5">
                  <div className="text-[11px] font-extrabold uppercase tracking-wider text-[#14171F]/60 dark:text-[#F7EFE1]/60">
                    {STRINGS.TIMETABLE.SPECIAL_OVERRIDES}
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {(calendarEstimate.overrides || []).length === 0 ? (
                      <span className="text-xs text-[#14171F]/50 dark:text-[#F7EFE1]/50 italic">
                        {STRINGS.TIMETABLE.NO_OVERRIDES}
                      </span>
                    ) : (
                      (calendarEstimate.overrides || []).map((ov) => (
                        <span
                          key={ov.id}
                          className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#F7EFE1] dark:bg-[#111113] border border-[#14171F]/20 dark:border-[#F7EFE1]/20 text-xs font-semibold"
                        >
                          <span>
                            <strong className="text-[#032B8D] dark:text-[#F7EFE1]">
                              {ov.dateLabel}:
                            </strong>{' '}
                            {ov.effectiveDay}
                          </span>
                          <button
                            type="button"
                            onClick={() =>
                              setCalendarEstimate((prev) => ({
                                ...prev,
                                overrides: (prev.overrides || []).filter((item) => item.id !== ov.id)
                              }))
                            }
                            className="text-[#14171F]/50 dark:text-[#F7EFE1]/50 hover:text-[#B91C1C] dark:hover:text-[#F87171]"
                            aria-label="Remove override"
                          >
                            <IconX className="w-3 h-3" />
                          </button>
                        </span>
                      ))
                    )}
                  </div>

                  <form onSubmit={handleAddOverride} className="flex flex-wrap gap-2 pt-1">
                    <input
                      type="text"
                      maxLength={LIMITS.MAX_OVERRIDE_DATE_LEN}
                      placeholder={STRINGS.TIMETABLE.OVERRIDE_DATE_PLACEHOLDER}
                      value={newOverride.dateLabel}
                      onChange={(e) =>
                        setNewOverride((prev) => ({
                          ...prev,
                          dateLabel: sanitizeOverrideDateInput(e.target.value)
                        }))
                      }
                      className="flex-1 min-w-[130px] rounded-full border border-[#14171F]/20 dark:border-[#F7EFE1]/20 bg-[#F7EFE1] dark:bg-[#111113] px-3 py-1.5 text-xs focus:border-[#032B8D] dark:focus:border-[#F7EFE1] focus:outline-none"
                    />
                    <select
                      value={newOverride.effectiveDay}
                      onChange={(e) =>
                        setNewOverride((prev) => ({ ...prev, effectiveDay: e.target.value }))
                      }
                      className="rounded-full border border-[#14171F]/20 dark:border-[#F7EFE1]/20 bg-[#F7EFE1] dark:bg-[#111113] px-3 py-1.5 text-xs font-bold text-[#032B8D] dark:text-[#F7EFE1] focus:outline-none"
                    >
                      {DAYS.map((d) => (
                        <option key={d} value={d}>
                          {d}
                        </option>
                      ))}
                    </select>
                    <button
                      type="submit"
                      disabled={!newOverride.dateLabel.trim()}
                      className="px-3.5 py-1.5 rounded-full bg-[#032B8D] dark:bg-[#F7EFE1] dark:text-[#111113] text-[#F7EFE1] text-xs font-bold disabled:opacity-40 whitespace-nowrap"
                    >
                      + Override
                    </button>
                  </form>
                </div>
              </div>

              <div className="space-y-3.5">
                {DAYS.map((day) => {
                  const dayCounts = normalizeDayCounts(timetable[day]);
                  const dayEntries = Object.entries(dayCounts).filter(([subId]) =>
                    subjects.some((s) => s.id === subId)
                  );
                  const dayTotal = dayEntries.reduce((sum, [, count]) => sum + count, 0);

                  return (
                    <div
                      key={day}
                      className="rounded-3xl border border-[#14171F]/20 dark:border-[#F7EFE1]/15 p-4 sm:p-5 bg-[#F7EFE1] dark:bg-[#1A1A1E]"
                    >
                      <div className="flex items-center justify-between mb-3">
                        <div className="flex items-center gap-2">
                          <span className="text-sm font-extrabold text-[#032B8D] dark:text-[#F7EFE1]">
                            {day}
                          </span>
                          {dayTotal > 0 && (
                            <span className="text-[11px] font-bold text-[#14171F]/55 dark:text-[#F7EFE1]/60">
                              • {dayTotal} {dayTotal === 1 ? 'class' : 'classes'}
                            </span>
                          )}
                        </div>
                        <button
                          onClick={() => setAddingToDay(addingToDay === day ? null : day)}
                          className="inline-flex items-center gap-1 px-3 py-1 rounded-full border border-[#14171F]/20 dark:border-[#F7EFE1]/20 hover:border-[#032B8D] dark:hover:border-[#F7EFE1] text-xs font-bold"
                        >
                          <IconPlus className="w-3 h-3" />
                          {STRINGS.ACTIONS.ADD}
                        </button>
                      </div>

                      <div className="flex flex-wrap gap-2">
                        {dayEntries.length === 0 ? (
                          <span className="text-xs text-[#14171F]/45 dark:text-[#F7EFE1]/45 italic">
                            {STRINGS.TIMETABLE.FREE_DAY}
                          </span>
                        ) : (
                          dayEntries.map(([subId, count]) => {
                            const sub = subjects.find((s) => s.id === subId);
                            if (!sub) return null;
                            return (
                              <div
                                key={subId}
                                className="inline-flex items-center gap-1.5 pl-3.5 pr-1.5 py-1 rounded-full bg-[#032B8D] dark:bg-[#2A2A30] dark:border dark:border-[#F7EFE1]/15 text-[#F7EFE1] text-xs font-bold"
                              >
                                <span className="mr-1">{sub.name}</span>
                                <button
                                  type="button"
                                  onClick={() => updateDaySubjectCount(day, subId, -1)}
                                  className="w-5 h-5 rounded-full bg-white/15 hover:bg-white/25 flex items-center justify-center transition"
                                  aria-label={`Decrease ${sub.name}`}
                                >
                                  <IconMinus className="w-3 h-3" />
                                </button>
                                <span className="min-w-[1rem] text-center font-extrabold">
                                  {count}
                                </span>
                                <button
                                  type="button"
                                  onClick={() => updateDaySubjectCount(day, subId, 1)}
                                  className="w-5 h-5 rounded-full bg-white/15 hover:bg-white/25 flex items-center justify-center transition"
                                  aria-label={`Increase ${sub.name}`}
                                >
                                  <IconPlus className="w-3 h-3" />
                                </button>
                              </div>
                            );
                          })
                        )}
                      </div>

                      {addingToDay === day && (
                        <div className="mt-3 pt-3 border-t border-[#14171F]/10 dark:border-[#F7EFE1]/10 flex flex-wrap gap-1.5">
                          {subjects.length === 0 ? (
                            <span className="text-xs text-[#14171F]/60 dark:text-[#F7EFE1]/65">
                              {STRINGS.TIMETABLE.NEED_COURSE_HINT}
                            </span>
                          ) : (
                            subjects.map((sub) => {
                              const currentCount = dayCounts[sub.id] || 0;
                              return (
                                <button
                                  key={sub.id}
                                  onClick={() => {
                                    updateDaySubjectCount(day, sub.id, 1);
                                    setAddingToDay(null);
                                  }}
                                  className="px-3 py-1 rounded-full border border-[#032B8D]/40 dark:border-[#F7EFE1]/30 text-[#032B8D] dark:text-[#F7EFE1] hover:bg-[#032B8D] hover:text-[#F7EFE1] dark:hover:bg-[#F7EFE1] dark:hover:text-[#111113] text-xs font-bold transition"
                                >
                                  + {sub.code}
                                  {currentCount > 0 ? ` (${currentCount})` : ''}
                                </button>
                              );
                            })
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* SCREEN 5: CHAT */}
          {screen === SCREENS.CHAT && (
            <div className="flex-1 flex flex-col justify-between">
              <div className="pb-4 border-b border-[#14171F]/15 dark:border-[#F7EFE1]/15 flex items-center justify-between gap-2">
                <div>
                  <h1 className="text-2xl font-extrabold tracking-tight">{STRINGS.CHAT.TITLE}</h1>
                  <p className="text-xs text-[#14171F]/65 dark:text-[#F7EFE1]/70">
                    Uses your live courses, timetable & {termDisplay} estimates
                  </p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <div className="md:hidden">
                    <ThemeToggleButton isDark={isDark} onToggle={toggleDarkMode} compact />
                  </div>
                  <button
                    onClick={() =>
                      setChatMessages([
                        {
                          id: Date.now(),
                          role: 'model',
                          text: `Fresh litter box! Ask me about safe skips, recovery, or ${termDisplay} estimates.`
                        }
                      ])
                    }
                    className="px-3.5 py-1.5 rounded-full border border-[#14171F]/20 dark:border-[#F7EFE1]/20 text-xs font-bold hover:border-[#032B8D] dark:hover:border-[#F7EFE1]"
                  >
                    {STRINGS.ACTIONS.CLEAR}
                  </button>
                </div>
              </div>

              <div className="flex-1 overflow-y-auto py-5 space-y-3.5 min-h-[300px] max-h-[55vh]">
                {chatMessages.map((msg) => {
                  const isUser = msg.role === 'user';
                  return (
                    <div key={msg.id} className={`flex ${isUser ? 'justify-end' : 'justify-start'}`}>
                      <div
                        className={`max-w-[84%] rounded-3xl px-5 py-3.5 text-sm leading-relaxed ${
                          isUser
                            ? 'bg-[#032B8D] dark:bg-[#2A2A30] text-[#F7EFE1] rounded-br-md'
                            : 'border border-[#14171F]/20 dark:border-[#F7EFE1]/15 bg-[#F7EFE1] dark:bg-[#1A1A1E] text-[#14171F] dark:text-[#F7EFE1] rounded-bl-md'
                        }`}
                      >
                        {isUser ? msg.text : formatChatBubble(msg.text)}
                      </div>
                    </div>
                  );
                })}

                {isAiLoading && (
                  <div className="flex justify-start">
                    <div className="rounded-3xl rounded-bl-md border border-[#14171F]/20 dark:border-[#F7EFE1]/15 px-5 py-3 text-xs font-bold text-[#032B8D] dark:text-[#F7EFE1] animate-pulse">
                      {STRINGS.CHAT.CALCULATING}
                    </div>
                  </div>
                )}
                <div ref={chatEndRef} />
              </div>

              <div className="pt-2">
                <div className="flex gap-2 overflow-x-auto pb-2">
                  {STRINGS.CHAT.QUICK_CHIPS.map((chip) => (
                    <button
                      key={chip}
                      onClick={() => handleSendChat(chip)}
                      disabled={isAiLoading}
                      className="px-3.5 py-1.5 rounded-full border border-[#14171F]/25 dark:border-[#F7EFE1]/20 hover:border-[#032B8D] dark:hover:border-[#F7EFE1] text-xs font-bold text-[#032B8D] dark:text-[#F7EFE1] whitespace-nowrap transition disabled:opacity-50"
                    >
                      {chip}
                    </button>
                  ))}
                </div>

                <div className="flex justify-end pr-5 -mb-2 relative z-10 pointer-events-none">
                  <PeekingCatSVG className="w-28 h-12" />
                </div>

                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    handleSendChat();
                  }}
                  className="flex items-center gap-2 rounded-full border border-[#14171F]/30 dark:border-[#F7EFE1]/20 bg-[#F7EFE1] dark:bg-[#1A1A1E] pl-5 pr-2 py-1.5 focus-within:border-[#032B8D] dark:focus-within:border-[#F7EFE1]"
                >
                  <input
                    type="text"
                    maxLength={LIMITS.MAX_CHAT_LEN}
                    value={chatInput}
                    onChange={(e) => setChatInput(e.target.value)}
                    placeholder={STRINGS.CHAT.PLACEHOLDER}
                    className="flex-1 bg-transparent text-sm text-[#14171F] dark:text-[#F7EFE1] placeholder:text-[#14171F]/45 dark:placeholder:text-[#F7EFE1]/45 focus:outline-none"
                  />
                  <button
                    type="submit"
                    disabled={!chatInput.trim() || isAiLoading}
                    className="w-10 h-10 rounded-full bg-[#032B8D] dark:bg-[#F7EFE1] dark:text-[#111113] text-[#F7EFE1] flex items-center justify-center hover:bg-[#02216e] dark:hover:bg-white disabled:opacity-40 transition shrink-0"
                    aria-label="Send message"
                  >
                    <IconSend className="w-4 h-4" />
                  </button>
                </form>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* MOBILE BOTTOM NAVIGATION */}
      <nav className="md:hidden fixed bottom-0 inset-x-0 z-30 bg-[#F7EFE1]/95 dark:bg-[#111113]/95 backdrop-blur-md border-t border-[#14171F]/15 dark:border-[#F7EFE1]/15 px-4 py-2.5">
        <div className="max-w-md mx-auto flex items-center justify-around gap-2">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active =
              screen === item.id ||
              (screen === SCREENS.DETAIL && item.id === SCREENS.DASHBOARD);
            return (
              <button
                key={item.id}
                onClick={() => setScreen(item.id)}
                className={`flex-1 flex items-center justify-center gap-2 py-2.5 px-3 rounded-full text-xs font-extrabold whitespace-nowrap transition ${
                  active
                    ? 'bg-[#032B8D] dark:bg-[#F7EFE1] dark:text-[#111113] text-[#F7EFE1]'
                    : 'text-[#14171F]/70 dark:text-[#F7EFE1]/70 hover:text-[#032B8D] dark:hover:text-[#F7EFE1]'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </div>
      </nav>

      {/* PROFILE MODAL */}
      {showProfileModal && (
        <ModalShell
          title={STRINGS.AUTH.PROFILE_MODAL_TITLE}
          subtitle={profile.email}
          onClose={() => setShowProfileModal(false)}
        >
          {rollMeta && (
            <div className="rounded-2xl bg-[#EFE5D4]/80 dark:bg-[#111113] px-4 py-2.5 text-xs font-bold text-[#032B8D] dark:text-[#F7EFE1]">
              Campus: {rollMeta.campus} • School: {rollMeta.school}
              {rollMeta.branch ? ` • Branch: ${rollMeta.branch}` : ''}
              {rollMeta.batchYear ? ` • Batch: ${rollMeta.batchYear}` : ''}
            </div>
          )}

          <form onSubmit={handleSaveProfileModal} className="space-y-3.5" noValidate>
            <div>
              <label className="block text-xs font-bold mb-1">{STRINGS.AUTH.FULL_NAME}</label>
              <input
                type="text"
                required
                maxLength={LIMITS.MAX_NAME_LEN}
                value={profileDraft.fullName}
                onChange={(e) =>
                  setProfileDraft((prev) => ({
                    ...prev,
                    fullName: sanitizeNameInput(e.target.value)
                  }))
                }
                className={`w-full rounded-full border bg-transparent px-4 py-2.5 text-sm focus:outline-none ${inputBorderClass(
                  true,
                  profileNameValid
                )}`}
              />
              {!profileNameValid && (
                <FieldFeedback state="error" message={STRINGS.VALIDATION.NAME_INVALID} />
              )}
            </div>

            <div>
              <label className="block text-xs font-bold mb-1">{STRINGS.AUTH.ROLL_NUMBER}</label>
              <input
                type="text"
                required
                maxLength={LIMITS.MAX_ROLL_LEN}
                placeholder={STRINGS.AUTH.ROLL_PLACEHOLDER}
                value={profileDraft.rollNumber}
                onChange={(e) =>
                  setProfileDraft((prev) => ({
                    ...prev,
                    rollNumber: sanitizeRollInput(e.target.value)
                  }))
                }
                className={`w-full rounded-full border bg-transparent px-4 py-2.5 text-sm uppercase focus:outline-none ${inputBorderClass(
                  true,
                  profileRollValid
                )}`}
              />
              {!profileRollValid && (
                <FieldFeedback state="error" message={STRINGS.VALIDATION.ROLL_INVALID} />
              )}
            </div>

            <div className="pt-2 flex items-center gap-2.5">
              <button
                type="button"
                onClick={handleSignOut}
                className="inline-flex items-center justify-center gap-1.5 px-4 py-3 rounded-full border border-[#B91C1C]/40 dark:border-[#F87171]/40 text-xs font-bold text-[#B91C1C] dark:text-[#FCA5A5] hover:bg-[#B91C1C]/10 whitespace-nowrap"
              >
                <IconLogOut className="w-3.5 h-3.5" />
                {STRINGS.ACTIONS.SIGN_OUT}
              </button>
              <button
                type="submit"
                disabled={!canSaveProfile}
                className="flex-1 py-3 rounded-full bg-[#032B8D] dark:bg-[#F7EFE1] dark:text-[#111113] text-[#F7EFE1] text-sm font-extrabold disabled:opacity-45"
              >
                {STRINGS.ACTIONS.SAVE_PROFILE}
              </button>
            </div>
          </form>
        </ModalShell>
      )}

      {/* ADD SUBJECT MODAL (Consistent Course Code & Course Name styling) */}
      {showAddModal && (
        <ModalShell
          title={STRINGS.COURSES.ADD_NEW_COURSE}
          onClose={() => setShowAddModal(false)}
        >
          <form onSubmit={handleCreateSubject} className="space-y-4" noValidate>
            <div>
              <label className="block text-xs font-bold mb-1">{STRINGS.COURSES.COURSE_CODE}</label>
              <input
                type="text"
                maxLength={LIMITS.MAX_COURSE_CODE_LEN}
                placeholder={STRINGS.COURSES.COURSE_CODE_PLACEHOLDER}
                value={newSubForm.code}
                onChange={(e) =>
                  setNewSubForm({
                    ...newSubForm,
                    code: sanitizeCourseCodeInput(e.target.value)
                  })
                }
                className={`w-full rounded-full border bg-transparent px-4 py-2.5 text-sm uppercase focus:outline-none ${inputBorderClass(
                  cleanNewCourseCode.length > 0,
                  newCourseCodeValid
                )}`}
              />
              {!newCourseCodeValid && (
                <FieldFeedback state="error" message={STRINGS.VALIDATION.COURSE_CODE_INVALID} />
              )}
            </div>

            <div>
              <label className="block text-xs font-bold mb-1">{STRINGS.COURSES.COURSE_NAME}</label>
              <input
                type="text"
                required
                maxLength={LIMITS.MAX_COURSE_NAME_LEN}
                placeholder={STRINGS.COURSES.COURSE_NAME_PLACEHOLDER}
                value={newSubForm.name}
                onChange={(e) =>
                  setNewSubForm({
                    ...newSubForm,
                    name: sanitizeCourseNameInput(e.target.value)
                  })
                }
                className={`w-full rounded-full border bg-transparent px-4 py-2.5 text-sm focus:outline-none ${inputBorderClass(
                  newSubForm.name.length > 0,
                  newCourseNameValid
                )}`}
              />
              {newSubForm.name.length > 0 && !newCourseNameValid && (
                <FieldFeedback state="error" message={STRINGS.VALIDATION.NAME_INVALID} />
              )}
            </div>

            <div className="grid grid-cols-3 gap-3">
              {countInputFields.map((field) => (
                <div key={field.key}>
                  <label className="block text-xs font-bold mb-1">{field.label}</label>
                  <input
                    type="number"
                    min="0"
                    max={LIMITS.MAX_COURSE_COUNT}
                    value={newSubForm[field.key]}
                    onChange={(e) =>
                      setNewSubForm({
                        ...newSubForm,
                        [field.key]: sanitizeDigitsInput(e.target.value, 3)
                      })
                    }
                    className="w-full rounded-full border border-[#14171F]/25 dark:border-[#F7EFE1]/20 bg-transparent px-3 py-2 text-center text-sm font-bold focus:border-[#032B8D] dark:focus:border-[#F7EFE1] focus:outline-none"
                  />
                </div>
              ))}
            </div>

            <div className="pt-2 flex gap-3">
              <button
                type="button"
                onClick={() => setShowAddModal(false)}
                className="flex-1 py-3 rounded-full border border-[#14171F]/25 dark:border-[#F7EFE1]/20 text-sm font-bold"
              >
                {STRINGS.ACTIONS.CANCEL}
              </button>
              <button
                type="submit"
                disabled={!canCreateCourse}
                className="flex-1 py-3 rounded-full bg-[#032B8D] dark:bg-[#F7EFE1] dark:text-[#111113] text-[#F7EFE1] text-sm font-extrabold disabled:opacity-45"
              >
                {STRINGS.ACTIONS.ADD_COURSE}
              </button>
            </div>
          </form>
        </ModalShell>
      )}
    </div>
  );
}
