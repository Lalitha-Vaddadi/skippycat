import React, { useState, useEffect } from 'react';
import {
  SkippyStampSVG,
  IconArrowLeft,
  IconUserCheck,
  IconLogOut,
  CreatorCredit,
  ThemeToggleButton
} from './CatIllustrations.jsx';
import { FieldFeedback, inputBorderClass } from './FormControls.jsx';
import ScheduleUploader from './ScheduleUploader.jsx';
import { LIMITS } from '../constants/appConstants.js';
import { STRINGS } from '../constants/localStrings.js';
import {
  normalizeRollNumber,
  validateRollNumber,
  parseRollNumberMeta,
  validateEmail,
  sanitizeNameInput,
  validateFullName,
  sanitizeEmailInput,
  sanitizeRollInput,
  sanitizeAcademicYearInput,
  validateAcademicYear,
  sanitizeSemesterInput
} from '../utils/validators.js';
import {
  formatTermDisplay,
  formatDateWindow,
  toISODate
} from '../utils/scheduleParsers.js';

function formatRollSummary(rollMeta) {
  if (!rollMeta) return '';
  return `${rollMeta.campus} • ${rollMeta.school}${
    rollMeta.branch ? ` • ${rollMeta.branch}` : ''
  }${rollMeta.batchYear ? ` • ${rollMeta.batchYear}` : ''}`;
}

export function AuthScreen({
  firebaseEnabled,
  isDark,
  onToggleDark,
  onSignIn,
  onRegister,
  onForgotPassword,
  onBackToSplash
}) {
  const [mode, setMode] = useState('signin');
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [rollNumber, setRollNumber] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');

  const nameValid = validateFullName(fullName);
  const emailValid = validateEmail(email);
  const rollValid = validateRollNumber(rollNumber);
  const rollMeta = rollValid ? parseRollNumberMeta(rollNumber) : null;
  const passwordValid = password.length >= LIMITS.MIN_PASSWORD_LEN;
  const confirmValid = passwordValid && confirmPassword === password;

  const canSubmit =
    mode === 'signin'
      ? emailValid && passwordValid
      : nameValid && rollValid && emailValid && passwordValid && confirmValid;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setInfo('');
    if (!canSubmit) return;

    setSubmitting(true);
    try {
      if (mode === 'signin') {
        await onSignIn({ email: email.trim(), password });
      } else {
        await onRegister({
          fullName: fullName.trim(),
          email: email.trim(),
          rollNumber: normalizeRollNumber(rollNumber),
          password
        });
      }
    } catch (err) {
      setError(err?.message || 'Authentication failed. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleReset = async () => {
    setError('');
    setInfo('');
    if (!emailValid) {
      setError(STRINGS.VALIDATION.RESET_NEEDS_EMAIL);
      return;
    }
    try {
      const msg = await onForgotPassword(email.trim());
      setInfo(msg);
    } catch (err) {
      setError(err?.message || 'Could not send reset email.');
    }
  };

  return (
    <div className="min-h-screen bg-[#F7EFE1] dark:bg-[#111113] text-[#14171F] dark:text-[#F7EFE1] flex flex-col justify-center px-5 py-10 transition-colors">
      <div className="w-full max-w-md mx-auto space-y-6">
        <div className="flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={onBackToSplash}
            className="inline-flex items-center gap-1.5 text-xs font-bold text-[#032B8D] dark:text-[#F7EFE1] hover:underline"
          >
            <IconArrowLeft className="w-4 h-4" />
            {STRINGS.ACTIONS.BACK}
          </button>

          <div className="flex items-center gap-2">
            <span className="text-[11px] font-bold px-3 py-1 rounded-full border border-[#14171F]/20 dark:border-[#F7EFE1]/20 text-[#14171F]/70 dark:text-[#F7EFE1]/75">
              {firebaseEnabled ? STRINGS.AUTH.CLOUD_BADGE : STRINGS.AUTH.LOCAL_BADGE}
            </span>
            <ThemeToggleButton isDark={isDark} onToggle={onToggleDark} compact />
          </div>
        </div>

        {!firebaseEnabled && (
          <div className="rounded-2xl border border-[#B91C1C]/25 dark:border-[#F87171]/30 bg-[#B91C1C]/10 dark:bg-[#F87171]/10 px-3.5 py-2 text-[11px] font-bold text-[#B91C1C] dark:text-[#FCA5A5]">
            {STRINGS.AUTH.LOCAL_MODE_WARN}
          </div>
        )}

        <div className="flex items-center gap-3">
          <SkippyStampSVG className="w-14 h-14 shrink-0" />
          <div>
            <h1
              style={{ fontFamily: "'Anton', sans-serif" }}
              className="text-3xl tracking-wide text-[#032B8D] dark:text-[#F7EFE1] leading-none"
            >
              {STRINGS.APP.NAME}
            </h1>
            <p className="text-xs text-[#14171F]/65 dark:text-[#F7EFE1]/70 mt-1">
              {STRINGS.AUTH.SUBTITLE}
            </p>
          </div>
        </div>

        <div className="rounded-3xl border border-[#14171F]/20 dark:border-[#F7EFE1]/15 bg-[#EFE5D4]/55 dark:bg-[#1A1A1E] p-6 space-y-5 shadow-sm">
          <div className="grid grid-cols-2 gap-2 p-1 rounded-full border border-[#14171F]/15 dark:border-[#F7EFE1]/15 bg-[#F7EFE1] dark:bg-[#111113]">
            {[
              { id: 'signin', label: STRINGS.ACTIONS.SIGN_IN },
              { id: 'signup', label: STRINGS.ACTIONS.CREATE_ACCOUNT }
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => {
                  setMode(tab.id);
                  setError('');
                  setInfo('');
                }}
                className={`py-2 rounded-full text-xs font-extrabold transition ${
                  mode === tab.id
                    ? 'bg-[#032B8D] dark:bg-[#F7EFE1] dark:text-[#111113] text-[#F7EFE1]'
                    : 'text-[#14171F]/70 dark:text-[#F7EFE1]/70 hover:text-[#032B8D] dark:hover:text-[#F7EFE1]'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <form onSubmit={handleSubmit} className="space-y-3.5" noValidate>
            {mode === 'signup' && (
              <>
                <div>
                  <label className="block text-xs font-bold mb-1">{STRINGS.AUTH.FULL_NAME}</label>
                  <input
                    type="text"
                    required
                    maxLength={LIMITS.MAX_NAME_LEN}
                    placeholder={STRINGS.AUTH.FULL_NAME_PLACEHOLDER}
                    value={fullName}
                    onChange={(e) => setFullName(sanitizeNameInput(e.target.value))}
                    className={`w-full rounded-full border bg-[#F7EFE1] dark:bg-[#111113] px-4 py-2.5 text-sm focus:outline-none transition ${inputBorderClass(
                      fullName.length > 0,
                      nameValid
                    )}`}
                  />
                  {fullName.length > 0 && !nameValid && (
                    <FieldFeedback state="error" message={STRINGS.VALIDATION.NAME_INVALID} />
                  )}
                </div>

                <div>
                  <label className="block text-xs font-bold mb-1">
                    {STRINGS.AUTH.ROLL_NUMBER}{' '}
                    <span className="font-normal text-[#14171F]/55 dark:text-[#F7EFE1]/55">
                      ({STRINGS.AUTH.ROLL_PLACEHOLDER})
                    </span>
                  </label>
                  <input
                    type="text"
                    required
                    maxLength={LIMITS.MAX_ROLL_LEN}
                    placeholder={STRINGS.AUTH.ROLL_PLACEHOLDER}
                    value={rollNumber}
                    onChange={(e) => setRollNumber(sanitizeRollInput(e.target.value))}
                    className={`w-full rounded-full border bg-[#F7EFE1] dark:bg-[#111113] px-4 py-2.5 text-sm tracking-wide uppercase focus:outline-none transition ${inputBorderClass(
                      rollNumber.length > 0,
                      rollValid
                    )}`}
                  />
                  {rollMeta ? (
                    <FieldFeedback state="valid" message={`✓ ${formatRollSummary(rollMeta)}`} />
                  ) : rollNumber.length > 0 ? (
                    <FieldFeedback state="error" message={STRINGS.VALIDATION.ROLL_INVALID} />
                  ) : null}
                </div>
              </>
            )}

            <div>
              <label className="block text-xs font-bold mb-1">{STRINGS.AUTH.EMAIL}</label>
              <input
                type="email"
                required
                maxLength={LIMITS.MAX_EMAIL_LEN}
                placeholder={STRINGS.AUTH.EMAIL_PLACEHOLDER}
                value={email}
                onChange={(e) => setEmail(sanitizeEmailInput(e.target.value))}
                className={`w-full rounded-full border bg-[#F7EFE1] dark:bg-[#111113] px-4 py-2.5 text-sm focus:outline-none transition ${inputBorderClass(
                  email.length > 0,
                  emailValid
                )}`}
              />
              {email.length > 0 && !emailValid && (
                <FieldFeedback state="error" message={STRINGS.VALIDATION.EMAIL_INVALID} />
              )}
            </div>

            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="block text-xs font-bold">{STRINGS.AUTH.PASSWORD}</label>
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  className="text-[11px] font-bold text-[#032B8D] dark:text-[#F7EFE1] hover:underline"
                >
                  {showPassword ? STRINGS.AUTH.HIDE : STRINGS.AUTH.SHOW}
                </button>
              </div>
              <input
                type={showPassword ? 'text' : 'password'}
                required
                minLength={LIMITS.MIN_PASSWORD_LEN}
                maxLength={LIMITS.MAX_PASSWORD_LEN}
                placeholder={STRINGS.AUTH.PASSWORD_PLACEHOLDER}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className={`w-full rounded-full border bg-[#F7EFE1] dark:bg-[#111113] px-4 py-2.5 text-sm focus:outline-none transition ${inputBorderClass(
                  password.length > 0,
                  passwordValid
                )}`}
              />
              {password.length > 0 && !passwordValid && (
                <FieldFeedback
                  state="error"
                  message={`At least ${LIMITS.MIN_PASSWORD_LEN} characters (${password.length}/${LIMITS.MIN_PASSWORD_LEN})`}
                />
              )}
            </div>

            {mode === 'signup' && (
              <div>
                <label className="block text-xs font-bold mb-1">
                  {STRINGS.AUTH.CONFIRM_PASSWORD}
                </label>
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  minLength={LIMITS.MIN_PASSWORD_LEN}
                  maxLength={LIMITS.MAX_PASSWORD_LEN}
                  placeholder={STRINGS.AUTH.CONFIRM_PLACEHOLDER}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  className={`w-full rounded-full border bg-[#F7EFE1] dark:bg-[#111113] px-4 py-2.5 text-sm focus:outline-none transition ${inputBorderClass(
                    confirmPassword.length > 0,
                    confirmValid
                  )}`}
                />
                {confirmPassword.length > 0 && !confirmValid && (
                  <FieldFeedback state="error" message={STRINGS.VALIDATION.PASS_MATCH_INVALID} />
                )}
              </div>
            )}

            {error && (
              <div className="rounded-2xl bg-[#B91C1C]/10 dark:bg-[#F87171]/15 border border-[#B91C1C]/25 dark:border-[#F87171]/30 px-3.5 py-2 text-xs font-bold text-[#B91C1C] dark:text-[#FCA5A5]">
                {error}
              </div>
            )}
            {info && (
              <div className="rounded-2xl bg-[#032B8D]/10 dark:bg-[#F7EFE1]/10 border border-[#032B8D]/25 dark:border-[#F7EFE1]/20 px-3.5 py-2 text-xs font-bold text-[#032B8D] dark:text-[#F7EFE1]">
                {info}
              </div>
            )}

            <button
              type="submit"
              disabled={submitting || !canSubmit}
              className="w-full py-3.5 rounded-full bg-[#032B8D] dark:bg-[#F7EFE1] dark:text-[#111113] text-[#F7EFE1] text-sm font-extrabold hover:bg-[#02216e] dark:hover:bg-white disabled:opacity-45 transition shadow-md"
            >
              {submitting
                ? STRINGS.AUTH.PLEASE_WAIT
                : mode === 'signin'
                ? STRINGS.AUTH.SUBMIT_SIGN_IN
                : STRINGS.AUTH.SUBMIT_CREATE}
            </button>

            {mode === 'signin' && (
              <div className="text-center pt-1">
                <button
                  type="button"
                  onClick={handleReset}
                  className="text-xs font-bold text-[#032B8D] dark:text-[#F7EFE1] hover:underline"
                >
                  {STRINGS.ACTIONS.FORGOT_PASSWORD}
                </button>
              </div>
            )}
          </form>
        </div>

        <div className="pt-2">
          <CreatorCredit compact />
        </div>
      </div>
    </div>
  );
}

export function EmailVerifyScreen({
  email,
  isDark,
  onToggleDark,
  onCheckVerified,
  onResend,
  onSignOut
}) {
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');

  const handleCheck = async () => {
    setBusy(true);
    setMsg('');
    setErr('');
    try {
      const ok = await onCheckVerified();
      if (!ok) {
        setErr('Email is not verified yet. Open the link in your inbox (check Spam), then click again.');
      }
    } catch (e) {
      setErr(e?.message || 'Could not check verification status.');
    } finally {
      setBusy(false);
    }
  };

  const handleResend = async () => {
    setBusy(true);
    setMsg('');
    setErr('');
    try {
      await onResend();
      setMsg(`Verification link sent to ${email}. Check your inbox and Spam folder.`);
    } catch (e) {
      setErr(e?.message || 'Could not resend verification email.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F7EFE1] dark:bg-[#111113] text-[#14171F] dark:text-[#F7EFE1] flex flex-col justify-center px-5 py-10 transition-colors">
      <div className="w-full max-w-md mx-auto space-y-6">
        <div className="flex items-center justify-between">
          <SkippyStampSVG className="w-12 h-12" />
          <ThemeToggleButton isDark={isDark} onToggle={onToggleDark} compact />
        </div>

        <div className="rounded-3xl border border-[#14171F]/20 dark:border-[#F7EFE1]/15 bg-[#EFE5D4]/55 dark:bg-[#1A1A1E] p-6 space-y-4 shadow-sm">
          <h1 className="text-2xl font-extrabold tracking-tight">{STRINGS.AUTH.VERIFY_TITLE}</h1>
          <p className="text-xs text-[#14171F]/75 dark:text-[#F7EFE1]/75 leading-relaxed">
            We sent a verification link to <strong>{email}</strong>. Verify your email to prevent duplicate or unauthorized accounts and enable cross-device sync.
          </p>

          {err && (
            <div className="rounded-2xl bg-[#B91C1C]/10 dark:bg-[#F87171]/15 border border-[#B91C1C]/25 dark:border-[#F87171]/30 px-3.5 py-2 text-xs font-bold text-[#B91C1C] dark:text-[#FCA5A5]">
              {err}
            </div>
          )}
          {msg && (
            <div className="rounded-2xl bg-[#032B8D]/10 dark:bg-[#F7EFE1]/10 border border-[#032B8D]/25 dark:border-[#F7EFE1]/20 px-3.5 py-2 text-xs font-bold text-[#032B8D] dark:text-[#F7EFE1]">
              {msg}
            </div>
          )}

          <div className="space-y-2.5 pt-1">
            <button
              type="button"
              disabled={busy}
              onClick={handleCheck}
              className="w-full py-3.5 rounded-full bg-[#032B8D] dark:bg-[#F7EFE1] text-[#F7EFE1] dark:text-[#111113] text-sm font-extrabold hover:bg-[#02216e] dark:hover:bg-white disabled:opacity-45 transition"
            >
              {busy ? STRINGS.AUTH.PLEASE_WAIT : STRINGS.AUTH.VERIFY_BTN}
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={handleResend}
              className="w-full py-3 rounded-full border border-[#14171F]/25 dark:border-[#F7EFE1]/25 text-xs font-bold hover:border-[#032B8D] dark:hover:border-[#F7EFE1] disabled:opacity-45 transition"
            >
              {STRINGS.AUTH.VERIFY_RESEND}
            </button>
            <button
              type="button"
              onClick={onSignOut}
              className="w-full py-2.5 text-xs font-bold text-[#B91C1C] dark:text-[#FCA5A5] hover:underline"
            >
              {STRINGS.ACTIONS.SIGN_OUT}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

export function ProfileSetupScreen({
  profile,
  calendarEstimate,
  subjectsCount,
  weeklySlotsCount,
  targetPctInput,
  dutyCountsAsPresent,
  isDark,
  onToggleDark,
  onTargetChange,
  onTargetBlur,
  onToggleDuty,
  onCalendarImported,
  onTimetableImported,
  onUpdateCalendarMeta,
  onCompleteSetup,
  onSignOut
}) {
  const [fullName, setFullName] = useState(profile?.fullName || '');
  const [rollNumber, setRollNumber] = useState(profile?.rollNumber || '');
  const [academicYear, setAcademicYear] = useState(
    calendarEstimate?.academicYear || profile?.academicYear || ''
  );
  const [semesterName, setSemesterName] = useState(
    calendarEstimate?.semesterName || profile?.semester || ''
  );
  const [startDate, setStartDate] = useState(calendarEstimate?.startDate || '');
  const [endDate, setEndDate] = useState(calendarEstimate?.endDate || '');
  const [error, setError] = useState('');

  useEffect(() => {
    if (profile?.fullName && !fullName) setFullName(profile.fullName);
    if (profile?.rollNumber && !rollNumber) setRollNumber(profile.rollNumber);
  }, [profile?.fullName, profile?.rollNumber, fullName, rollNumber]);

  const handleCalendarImportAndSync = (parsed) => {
    onCalendarImported(parsed);
    if (parsed.academicYear) setAcademicYear(parsed.academicYear);
    if (parsed.semesterName) setSemesterName(parsed.semesterName);
    if (parsed.startDate) setStartDate(parsed.startDate);
    if (parsed.endDate) setEndDate(parsed.endDate);
  };

  const resolvedName = (fullName || profile?.fullName || '').trim();
  const resolvedRoll = rollNumber || profile?.rollNumber || '';
  const nameValid = validateFullName(resolvedName);
  const rollValid = validateRollNumber(resolvedRoll);
  const yearValid = validateAcademicYear(academicYear);
  const isoStart = toISODate(startDate);
  const isoEnd = toISODate(endDate);
  const datesValid = !(isoStart && isoEnd && isoStart > isoEnd);

  const canFinish = nameValid && rollValid && yearValid && datesValid;

  const handleFinish = (e) => {
    e.preventDefault();
    setError('');
    if (!canFinish) {
      setError(STRINGS.VALIDATION.FORM_FIX_ERRORS);
      return;
    }

    const cleanYear = academicYear.trim();
    const cleanSem = semesterName.trim();
    const termLabel =
      [cleanYear, cleanSem].filter(Boolean).join(' ') || STRINGS.APP.DEFAULT_TERM;

    onUpdateCalendarMeta({
      academicYear: cleanYear,
      semesterName: cleanSem,
      termLabel,
      startDate: startDate.trim(),
      endDate: endDate.trim()
    });

    onCompleteSetup({
      fullName: resolvedName,
      rollNumber: normalizeRollNumber(resolvedRoll),
      academicYear: cleanYear,
      semester: cleanSem
    });
  };

  const needsIdentityFields =
    !profile?.fullName?.trim() || !validateRollNumber(profile?.rollNumber || '');

  const rollMeta = rollValid ? parseRollNumberMeta(resolvedRoll) : null;
  const termPreview = formatTermDisplay({
    academicYear,
    semesterName,
    termLabel: [academicYear, semesterName].filter(Boolean).join(' ')
  });
  const dateWindow = formatDateWindow({ startDate, endDate });

  return (
    <div className="min-h-screen bg-[#F7EFE1] dark:bg-[#111113] text-[#14171F] dark:text-[#F7EFE1] px-5 py-8 sm:py-12 transition-colors">
      <div className="w-full max-w-2xl mx-auto space-y-6">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <SkippyStampSVG className="w-12 h-12 shrink-0" />
            <div className="min-w-0">
              <h1 className="text-xl sm:text-2xl font-extrabold tracking-tight truncate">
                {STRINGS.AUTH.SETUP_TITLE}
              </h1>
              <p className="text-xs text-[#14171F]/65 dark:text-[#F7EFE1]/70 truncate">
                {profile?.fullName ? <strong>{profile.fullName}</strong> : null}
                {profile?.rollNumber ? ` (${profile.rollNumber})` : null}
                {profile?.email ? ` • ${profile.email}` : ''}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <ThemeToggleButton isDark={isDark} onToggle={onToggleDark} compact />
            <button
              type="button"
              onClick={onSignOut}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full border border-[#B91C1C]/35 dark:border-[#F87171]/40 text-xs font-bold text-[#B91C1C] dark:text-[#FCA5A5] hover:bg-[#B91C1C]/10 whitespace-nowrap"
            >
              <IconLogOut className="w-3.5 h-3.5" />
              {STRINGS.ACTIONS.SIGN_OUT}
            </button>
          </div>
        </div>

        <form onSubmit={handleFinish} className="space-y-6" noValidate>
          <div className="rounded-3xl border border-[#14171F]/20 dark:border-[#F7EFE1]/15 bg-[#EFE5D4]/55 dark:bg-[#1A1A1E] p-5 sm:p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-[#032B8D] dark:text-[#F7EFE1]">
                <IconUserCheck className="w-4 h-4" />
                {STRINGS.AUTH.SETUP_STEP_1}
              </div>
              {!needsIdentityFields && rollMeta && (
                <span className="text-[11px] font-bold text-[#032B8D] dark:text-[#F7EFE1]">
                  {formatRollSummary(rollMeta)}
                </span>
              )}
            </div>

            {needsIdentityFields && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="block text-xs font-bold mb-1">{STRINGS.AUTH.FULL_NAME}</label>
                  <input
                    type="text"
                    required
                    maxLength={LIMITS.MAX_NAME_LEN}
                    value={fullName}
                    onChange={(e) => setFullName(sanitizeNameInput(e.target.value))}
                    className={`w-full rounded-full border bg-[#F7EFE1] dark:bg-[#111113] px-4 py-2.5 text-sm focus:outline-none ${inputBorderClass(
                      fullName.length > 0,
                      nameValid
                    )}`}
                  />
                  {fullName.length > 0 && !nameValid && (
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
                    value={rollNumber}
                    onChange={(e) => setRollNumber(sanitizeRollInput(e.target.value))}
                    className={`w-full rounded-full border bg-[#F7EFE1] dark:bg-[#111113] px-4 py-2.5 text-sm uppercase focus:outline-none ${inputBorderClass(
                      rollNumber.length > 0,
                      rollValid
                    )}`}
                  />
                  {rollMeta ? (
                    <FieldFeedback state="valid" message={`✓ ${formatRollSummary(rollMeta)}`} />
                  ) : rollNumber.length > 0 ? (
                    <FieldFeedback state="error" message={STRINGS.VALIDATION.ROLL_INVALID} />
                  ) : null}
                </div>
              </div>
            )}

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div>
                <label className="block text-xs font-bold mb-1">
                  {STRINGS.TIMETABLE.ACADEMIC_YEAR}
                </label>
                <input
                  type="text"
                  maxLength={LIMITS.MAX_YEAR_LEN}
                  placeholder={STRINGS.TIMETABLE.ACADEMIC_YEAR_PLACEHOLDER}
                  value={academicYear}
                  onChange={(e) => setAcademicYear(sanitizeAcademicYearInput(e.target.value))}
                  className={`w-full rounded-full border bg-[#F7EFE1] dark:bg-[#111113] px-3.5 py-2 text-xs font-bold focus:outline-none ${inputBorderClass(
                    academicYear.length > 0,
                    yearValid
                  )}`}
                />
                {academicYear.length > 0 && !yearValid && (
                  <FieldFeedback state="error" message={STRINGS.VALIDATION.YEAR_INVALID} />
                )}
              </div>
              <div>
                <label className="block text-xs font-bold mb-1">{STRINGS.TIMETABLE.SEMESTER}</label>
                <input
                  type="text"
                  maxLength={LIMITS.MAX_SEMESTER_LEN}
                  placeholder={STRINGS.TIMETABLE.SEMESTER_PLACEHOLDER}
                  value={semesterName}
                  onChange={(e) => setSemesterName(sanitizeSemesterInput(e.target.value))}
                  className="w-full rounded-full border border-[#14171F]/25 dark:border-[#F7EFE1]/20 bg-[#F7EFE1] dark:bg-[#111113] px-3.5 py-2 text-xs font-bold focus:border-[#032B8D] dark:focus:border-[#F7EFE1] focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-bold mb-1">
                  {STRINGS.TIMETABLE.START_DATE}
                </label>
                <input
                  type="date"
                  value={isoStart}
                  onChange={(e) => setStartDate(e.target.value)}
                  className="w-full rounded-full border border-[#14171F]/25 dark:border-[#F7EFE1]/20 bg-[#F7EFE1] dark:bg-[#111113] px-3 py-2 text-xs font-bold focus:border-[#032B8D] dark:focus:border-[#F7EFE1] focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-bold mb-1">{STRINGS.TIMETABLE.END_DATE}</label>
                <input
                  type="date"
                  min={isoStart || undefined}
                  value={isoEnd}
                  onChange={(e) => setEndDate(e.target.value)}
                  className={`w-full rounded-full border bg-[#F7EFE1] dark:bg-[#111113] px-3 py-2 text-xs font-bold focus:outline-none ${inputBorderClass(
                    Boolean(isoEnd),
                    datesValid
                  )}`}
                />
                {!datesValid && (
                  <FieldFeedback state="error" message={STRINGS.VALIDATION.END_AFTER_START} />
                )}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <label className="inline-flex items-center gap-2 text-xs font-bold">
                <span>{STRINGS.ATTENDANCE.TARGET_CUTOFF}:</span>
                <input
                  type="number"
                  min={LIMITS.MIN_TARGET_PCT}
                  max={LIMITS.MAX_TARGET_PCT}
                  value={targetPctInput}
                  onChange={(e) => onTargetChange(e.target.value)}
                  onBlur={onTargetBlur}
                  className="w-14 text-center rounded-full border border-[#14171F]/25 dark:border-[#F7EFE1]/20 bg-[#F7EFE1] dark:bg-[#111113] py-1 font-extrabold text-[#032B8D] dark:text-[#F7EFE1]"
                />
                <span>%</span>
              </label>

              <button
                type="button"
                onClick={onToggleDuty}
                className={`px-3.5 py-1.5 rounded-full text-xs font-bold border transition whitespace-nowrap ${
                  dutyCountsAsPresent
                    ? 'bg-[#032B8D] dark:bg-[#F7EFE1] border-[#032B8D] dark:border-[#F7EFE1] text-[#F7EFE1] dark:text-[#111113]'
                    : 'border-[#14171F]/25 dark:border-[#F7EFE1]/20 text-[#14171F] dark:text-[#F7EFE1]'
                }`}
              >
                {STRINGS.ATTENDANCE.DUTY_PREFIX}:{' '}
                {dutyCountsAsPresent
                  ? STRINGS.ATTENDANCE.DUTY_COUNTED_BTN
                  : STRINGS.ATTENDANCE.EXCLUDED_LABEL}
              </button>
            </div>
          </div>

          <div className="rounded-3xl border border-[#14171F]/20 dark:border-[#F7EFE1]/15 bg-[#EFE5D4]/55 dark:bg-[#1A1A1E] p-5 sm:p-6 space-y-4">
            <div>
              <div className="text-xs font-extrabold uppercase tracking-wider text-[#032B8D] dark:text-[#F7EFE1]">
                {STRINGS.AUTH.SETUP_STEP_2}
              </div>
              <p className="text-xs text-[#14171F]/70 dark:text-[#F7EFE1]/70 mt-1">
                {STRINGS.AUTH.SETUP_STEP_2_DESC}
              </p>
            </div>

            <ScheduleUploader
              onCalendarImported={handleCalendarImportAndSync}
              onTimetableImported={onTimetableImported}
              calendarSummary={dateWindow ? `${termPreview} (${dateWindow})` : termPreview}
              timetableSummary={
                subjectsCount > 0
                  ? `${subjectsCount} courses • ${weeklySlotsCount} weekly slots`
                  : 'No courses loaded yet'
              }
            />
          </div>

          {error && (
            <div className="rounded-2xl bg-[#B91C1C]/10 dark:bg-[#F87171]/15 border border-[#B91C1C]/25 dark:border-[#F87171]/30 px-4 py-2.5 text-xs font-bold text-[#B91C1C] dark:text-[#FCA5A5]">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={!canFinish}
            className="w-full py-4 rounded-full bg-[#032B8D] dark:bg-[#F7EFE1] dark:text-[#111113] hover:bg-[#02216e] dark:hover:bg-white disabled:opacity-45 text-[#F7EFE1] text-sm font-extrabold tracking-wide shadow-lg transition"
          >
            {STRINGS.AUTH.SETUP_SUBMIT}
          </button>
        </form>
      </div>
    </div>
  );
}
