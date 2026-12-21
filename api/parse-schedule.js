import { parseJsonBody, callGeminiWithFallback } from './_gemini.js';

const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

function buildPrompt(kind) {
  if (kind === 'calendar') {
    return `Extract the academic calendar details from the uploaded file/text into strict JSON with this exact schema:
{
  "academicYear": "string, e.g. 2026-27",
  "semesterName": "string, e.g. Odd Sem or Even Sem or S5",
  "termLabel": "string, concise title combining year & semester, e.g. 2026-27 Odd Sem",
  "startDate": "string, e.g. Jul 8, 2026",
  "endDate": "string, e.g. Nov 13, 2026",
  "estimatedWorkingDays": number (count of instructional/working days; estimate from date range minus weekends/holidays if not explicitly printed),
  "estimatedHolidaysAndBreaks": number (count of holidays, exam breaks, and non-instructional days),
  "overrides": [
    {
      "dateLabel": "string, e.g. 01-Oct (Thu)",
      "effectiveDay": "one of Monday, Tuesday, Wednesday, Thursday, Friday, Saturday",
      "note": "string, short note"
    }
  ]
}
Return ONLY valid JSON.`;
  }

  return `Extract the weekly class timetable and course list from the uploaded file/text into strict JSON with this exact schema:
{
  "courses": [
    {
      "code": "string, short course code e.g. 22AIE302",
      "name": "string, full course name"
    }
  ],
  "timetable": {
    "Monday": ["course code strings in order of periods"],
    "Tuesday": ["..."],
    "Wednesday": ["..."],
    "Thursday": ["..."],
    "Friday": ["..."],
    "Saturday": ["..."]
  }
}
Make sure every code inside timetable exists in courses. Do not include lunch/breaks as courses. Return ONLY valid JSON.`;
}

function normalizeCalendar(parsed) {
  const academicYear = String(parsed?.academicYear || '').trim();
  const semesterName = String(parsed?.semesterName || '').trim();
  const termLabel =
    String(parsed?.termLabel || '').trim() ||
    [academicYear, semesterName].filter(Boolean).join(' ') ||
    'Uploaded Semester';
  const startDate = String(parsed?.startDate || '').trim();
  const endDate = String(parsed?.endDate || '').trim();
  const overrides = Array.isArray(parsed?.overrides)
    ? parsed.overrides
        .filter((o) => o && o.dateLabel && DAYS.includes(o.effectiveDay))
        .map((o, i) => ({
          id: `ov-${Date.now()}-${i}`,
          dateLabel: String(o.dateLabel).trim(),
          effectiveDay: o.effectiveDay,
          note: String(o.note || `${o.effectiveDay} Timetable`).trim()
        }))
    : [];

  return {
    academicYear,
    semesterName,
    termLabel,
    startDate,
    endDate,
    estimatedWorkingDays: Math.max(1, Math.round(Number(parsed?.estimatedWorkingDays) || 80)),
    estimatedHolidaysAndBreaks: Math.max(
      0,
      Math.round(Number(parsed?.estimatedHolidaysAndBreaks) || 15)
    ),
    overrides
  };
}

function normalizeTimetable(parsed) {
  const rawCourses = Array.isArray(parsed?.courses) ? parsed.courses : [];
  const courses = rawCourses
    .filter((c) => c && (c.code || c.name))
    .map((c, idx) => {
      const code = String(c.code || `COURSE${idx + 1}`).trim().toUpperCase();
      return {
        id: code,
        code,
        name: String(c.name || code).trim()
      };
    });

  const codeSet = new Set(courses.map((c) => c.code));
  const rawTt = parsed?.timetable && typeof parsed.timetable === 'object' ? parsed.timetable : {};
  const timetable = {};

  DAYS.forEach((day) => {
    const list = Array.isArray(rawTt[day]) ? rawTt[day] : [];
    timetable[day] = list
      .map((item) => String(item || '').trim().toUpperCase())
      .filter((code) => code && codeSet.has(code));
  });

  return { courses, timetable };
}

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    const { kind, mimeType, base64Data, textData } = parseJsonBody(req);
    if (kind !== 'calendar' && kind !== 'timetable') {
      return res.status(400).json({ error: 'kind must be "calendar" or "timetable".' });
    }

    const parts = [{ text: buildPrompt(kind) }];
    if (base64Data && mimeType) {
      parts.push({ inlineData: { mimeType: String(mimeType), data: String(base64Data) } });
    } else if (textData) {
      parts.push({ text: `UPLOADED CONTENT:\n${String(textData).slice(0, 60000)}` });
    } else {
      return res.status(400).json({ error: 'No file or text content provided.' });
    }

    const result = await callGeminiWithFallback({
      contents: [{ role: 'user', parts }],
      generationConfig: { responseMimeType: 'application/json' }
    });

    if (!result.ok) {
      return res.status(result.status).json({ error: result.error });
    }

    const cleanedJson = result.text.replace(/^```json\s*/i, '').replace(/```$/i, '').trim();
    const parsed = JSON.parse(cleanedJson);
    const normalized =
      kind === 'calendar' ? normalizeCalendar(parsed) : normalizeTimetable(parsed);

    return res.status(200).json({ result: normalized });
  } catch {
    return res.status(500).json({
      error: 'Could not extract schedule from this file. Try a clearer image/PDF or a .json/.ics/.csv file.'
    });
  }
}
