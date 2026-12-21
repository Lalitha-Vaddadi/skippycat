import {
  DAYS,
  LIMITS,
  REGEXES,
  EMPTY_TIMETABLE,
  API_ROUTES
} from '../constants/appConstants.js';
import { STRINGS } from '../constants/localStrings.js';

export function normalizeDayCounts(dayValue) {
  const counts = {};
  if (Array.isArray(dayValue)) {
    dayValue.forEach((id) => {
      if (!id) return;
      const key = String(id);
      counts[key] = (counts[key] || 0) + 1;
    });
    return counts;
  }
  if (dayValue && typeof dayValue === 'object') {
    Object.entries(dayValue).forEach(([id, rawCount]) => {
      const n = Math.floor(Number(rawCount) || 0);
      if (id && n > 0) counts[String(id)] = Math.min(LIMITS.MAX_DAY_SLOTS, n);
    });
  }
  return counts;
}

export function normalizeTimetableCounts(rawTimetable) {
  const next = {};
  DAYS.forEach((day) => {
    next[day] = normalizeDayCounts(rawTimetable?.[day]);
  });
  return next;
}

export function getDayTotalSlots(dayValue) {
  const counts = normalizeDayCounts(dayValue);
  return Object.values(counts).reduce((sum, n) => sum + n, 0);
}

export function formatTermDisplay(cal) {
  if (!cal) return STRINGS.APP.DEFAULT_TERM;
  const label =
    cal.termLabel?.trim() ||
    [cal.academicYear?.trim(), cal.semesterName?.trim()].filter(Boolean).join(' ');
  return label || STRINGS.APP.DEFAULT_TERM;
}

export function toISODate(value) {
  const str = String(value || '').trim();
  if (!str) return '';
  if (REGEXES.ISO_DATE.test(str)) return str;
  const parsed = new Date(str);
  if (Number.isNaN(parsed.getTime())) return '';
  const y = parsed.getFullYear();
  const m = String(parsed.getMonth() + 1).padStart(2, '0');
  const d = String(parsed.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function formatDisplayDate(value) {
  const str = String(value || '').trim();
  if (!str) return '';
  const iso = toISODate(str);
  if (!iso) return str;
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(y, m - 1, d).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric'
  });
}

export function formatDateWindow(cal) {
  if (!cal) return '';
  const start = formatDisplayDate(cal.startDate);
  const end = formatDisplayDate(cal.endDate);
  if (start && end) return `${start} – ${end}`;
  return start || end || '';
}

function fileToBase64(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = String(reader.result || '');
      const commaIdx = result.indexOf(',');
      resolve(commaIdx >= 0 ? result.slice(commaIdx + 1) : result);
    };
    reader.onerror = () => reject(new Error('Failed to read file.'));
    reader.readAsDataURL(file);
  });
}

function parseICSContent(text) {
  const events = [];
  const blocks = text.split(/BEGIN:VEVENT/i).slice(1);
  blocks.forEach((block) => {
    const summaryMatch = block.match(/SUMMARY[^:]*:([^\r\n]+)/i);
    const startMatch = block.match(/DTSTART[^:]*:(\d{4})(\d{2})(\d{2})/i);
    if (startMatch) {
      const dateObj = new Date(
        Number(startMatch[1]),
        Number(startMatch[2]) - 1,
        Number(startMatch[3])
      );
      events.push({
        summary: summaryMatch ? summaryMatch[1].trim() : '',
        date: dateObj
      });
    }
  });

  if (events.length === 0) {
    throw new Error('No calendar events found in this .ics file.');
  }

  events.sort((a, b) => a.date - b.date);
  const first = events[0].date;
  const last = events[events.length - 1].date;
  const fmt = (d) =>
    d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });

  const holidayCount = events.filter((e) =>
    /holiday|break|vacation|recess|diwali|pongal|christmas|eid/i.test(e.summary)
  ).length;

  const overrides = [];
  events.forEach((e, idx) => {
    const m = e.summary.match(/(Monday|Tuesday|Wednesday|Thursday|Friday|Saturday)\s+timetable/i);
    if (m) {
      const effectiveDay =
        m[1].charAt(0).toUpperCase() + m[1].slice(1).toLowerCase();
      overrides.push({
        id: `ics-${idx}`,
        dateLabel: e.date.toLocaleDateString('en-US', {
          day: '2-digit',
          month: 'short',
          weekday: 'short'
        }),
        effectiveDay,
        note: e.summary
      });
    }
  });

  const startYear = first.getFullYear();
  const month = first.getMonth();
  const academicYear =
    month >= 6
      ? `${startYear}–${String(startYear + 1).slice(-2)}`
      : `${startYear - 1}–${String(startYear).slice(-2)}`;
  const semesterName = month >= 6 ? 'Odd Sem' : 'Even Sem';

  let working = 0;
  const cursor = new Date(first);
  while (cursor <= last) {
    if (cursor.getDay() !== 0) working += 1;
    cursor.setDate(cursor.getDate() + 1);
  }
  working = Math.max(1, working - holidayCount);

  return {
    academicYear,
    semesterName,
    termLabel: `${academicYear} ${semesterName}`,
    startDate: fmt(first),
    endDate: fmt(last),
    estimatedWorkingDays: working,
    estimatedHolidaysAndBreaks: holidayCount,
    overrides
  };
}

function parseCSVTimetable(text) {
  const lines = text
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);
  if (lines.length === 0) throw new Error('CSV file is empty.');

  const coursesMap = new Map();
  const timetable = { ...EMPTY_TIMETABLE };
  DAYS.forEach((d) => {
    timetable[d] = {};
  });

  lines.forEach((line) => {
    const cells = line.split(',').map((c) => c.trim().replace(/^"|"$/g, ''));
    const matchedDay = DAYS.find(
      (d) => d.toLowerCase() === (cells[0] || '').toLowerCase()
    );
    if (matchedDay) {
      cells.slice(1).forEach((entry) => {
        if (!entry || /free|lunch|break|-/i.test(entry)) return;
        const code = entry.split(/\s+/)[0].toUpperCase();
        if (!coursesMap.has(code)) {
          coursesMap.set(code, { id: code, code, name: entry });
        }
        timetable[matchedDay][code] = (timetable[matchedDay][code] || 0) + 1;
      });
    }
  });

  if (coursesMap.size === 0) {
    throw new Error(
      'Could not find day rows (Monday..Saturday) in CSV. Expected: Monday, 22AIE302, 22AIE305'
    );
  }

  return { courses: Array.from(coursesMap.values()), timetable };
}

async function parseWithAI(kind, payload) {
  const parseUrl = import.meta.env?.VITE_PARSE_API_URL || API_ROUTES.PARSE_SCHEDULE;
  const res = await fetch(parseUrl, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ kind, ...payload })
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || 'Failed to parse uploaded file.');
  }
  return data.result;
}

export async function parseUploadedCalendar(file) {
  const name = (file.name || '').toLowerCase();

  if (name.endsWith('.json')) {
    const raw = JSON.parse(await file.text());
    return {
      academicYear: String(raw.academicYear || ''),
      semesterName: String(raw.semesterName || ''),
      termLabel: String(raw.termLabel || ''),
      startDate: String(raw.startDate || ''),
      endDate: String(raw.endDate || ''),
      estimatedWorkingDays: Math.max(1, Number(raw.estimatedWorkingDays) || LIMITS.DEFAULT_WORKING_DAYS),
      estimatedHolidaysAndBreaks: Math.max(
        0,
        Number(raw.estimatedHolidaysAndBreaks) || LIMITS.DEFAULT_HOLIDAYS
      ),
      overrides: Array.isArray(raw.overrides) ? raw.overrides : []
    };
  }

  if (name.endsWith('.ics')) {
    return parseICSContent(await file.text());
  }

  if (file.type.startsWith('text/') || name.endsWith('.txt') || name.endsWith('.csv')) {
    return parseWithAI('calendar', { textData: await file.text() });
  }

  if (file.size > LIMITS.MAX_UPLOAD_BYTES) {
    throw new Error('File must be under 3.2 MB (try a compressed PDF or screenshot).');
  }

  const base64Data = await fileToBase64(file);
  return parseWithAI('calendar', {
    mimeType: file.type || 'application/pdf',
    base64Data
  });
}

export async function parseUploadedTimetable(file) {
  const name = (file.name || '').toLowerCase();

  if (name.endsWith('.json')) {
    const raw = JSON.parse(await file.text());
    const courses = Array.isArray(raw.courses) ? raw.courses : [];
    const timetable = normalizeTimetableCounts(raw.timetable);
    return { courses, timetable };
  }

  if (name.endsWith('.csv')) {
    return parseCSVTimetable(await file.text());
  }

  if (file.type.startsWith('text/') || name.endsWith('.txt')) {
    return parseWithAI('timetable', { textData: await file.text() });
  }

  if (file.size > LIMITS.MAX_UPLOAD_BYTES) {
    throw new Error('File must be under 3.2 MB (try a compressed PDF or screenshot).');
  }

  const base64Data = await fileToBase64(file);
  return parseWithAI('timetable', {
    mimeType: file.type || 'image/png',
    base64Data
  });
}

export function mergeParsedTimetable(parsed, existingSubjects = []) {
  const existingByCode = new Map(
    existingSubjects.map((s) => [String(s.code || s.id).toUpperCase(), s])
  );

  const nextSubjects = (parsed.courses || []).map((c) => {
    const code = String(c.code || c.id).toUpperCase();
    const prev = existingByCode.get(code);
    if (prev) {
      return { ...prev, code, name: c.name || prev.name };
    }
    return {
      id: code,
      code,
      name: c.name || code,
      present: 0,
      duty: 0,
      absent: 0
    };
  });

  const codeToId = new Map(
    nextSubjects.map((s) => [String(s.code).toUpperCase(), s.id])
  );

  const nextTimetable = {};
  DAYS.forEach((day) => {
    const dayCounts = normalizeDayCounts(parsed.timetable?.[day]);
    const mapped = {};
    Object.entries(dayCounts).forEach(([code, count]) => {
      const targetId = codeToId.get(String(code).toUpperCase());
      if (targetId) {
        mapped[targetId] = (mapped[targetId] || 0) + count;
      }
    });
    nextTimetable[day] = mapped;
  });

  return { nextSubjects, nextTimetable };
}
