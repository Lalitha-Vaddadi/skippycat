import { LIMITS } from '../constants/appConstants.js';

export function getAttendanceStats(subject, targetPct, dutyAsPresent = true) {
  const present = Math.max(0, Number(subject?.present) || 0);
  const duty = Math.max(0, Number(subject?.duty) || 0);
  const absent = Math.max(0, Number(subject?.absent) || 0);

  const parsedTarget = Number(targetPct);
  const clampedTarget = Number.isFinite(parsedTarget)
    ? Math.min(LIMITS.MAX_TARGET_PCT, Math.max(LIMITS.MIN_TARGET_PCT, Math.round(parsedTarget)))
    : LIMITS.DEFAULT_TARGET_PCT;

  const attended = present + (dutyAsPresent ? duty : 0);
  const total = present + duty + absent;
  const pct = total === 0 ? 100 : (attended / total) * 100;
  const isSafe = total === 0 || 100 * attended >= clampedTarget * total;

  let canSkip = 0;
  let needToAttend = 0;
  let strictlyAbove = 0;
  let impossibleTarget = false;

  if (total > 0) {
    if (isSafe) {
      canSkip = Math.max(
        0,
        Math.floor((100 * attended - clampedTarget * total) / clampedTarget)
      );
    } else if (clampedTarget >= LIMITS.MAX_TARGET_PCT) {
      impossibleTarget = true;
    } else {
      const deficit = clampedTarget * total - 100 * attended;
      const denom = LIMITS.MAX_TARGET_PCT - clampedTarget;
      needToAttend = Math.max(0, Math.ceil(deficit / denom));
      strictlyAbove = Math.floor(deficit / denom) + 1;
    }
  }

  return {
    attended,
    total,
    pct,
    canSkip,
    needToAttend,
    strictlyAbove,
    isSafe,
    impossibleTarget
  };
}
