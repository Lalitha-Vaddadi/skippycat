import React, { useState, useRef } from 'react';
import { IconUpload } from './CatIllustrations.jsx';
import { STRINGS } from '../constants/localStrings.js';
import {
  parseUploadedCalendar,
  parseUploadedTimetable
} from '../utils/scheduleParsers.js';

export default function ScheduleUploader({
  onCalendarImported,
  onTimetableImported,
  calendarSummary,
  timetableSummary
}) {
  const calendarInputRef = useRef(null);
  const timetableInputRef = useRef(null);

  const [calLoading, setCalLoading] = useState(false);
  const [ttLoading, setTtLoading] = useState(false);
  const [statusMsg, setStatusMsg] = useState(null);

  const handleUpload = async (file, parser, onSuccess, formatSuccess, setLoading, fallbackErr) => {
    if (!file) return;
    setLoading(true);
    setStatusMsg(null);
    try {
      const parsed = await parser(file);
      onSuccess(parsed);
      setStatusMsg({ type: 'success', text: formatSuccess(parsed, file) });
    } catch (err) {
      setStatusMsg({ type: 'error', text: err.message || fallbackErr });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-3">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div className="rounded-3xl border border-[#14171F]/20 dark:border-[#F7EFE1]/15 bg-[#F7EFE1] dark:bg-[#1A1A1E] p-4 flex flex-col justify-between gap-3">
          <div>
            <div className="text-xs font-extrabold uppercase tracking-wider text-[#032B8D] dark:text-[#F7EFE1]">
              {STRINGS.TIMETABLE.CALENDAR_CARD_TITLE}
            </div>
            <p className="text-xs text-[#14171F]/70 dark:text-[#F7EFE1]/70 mt-1 leading-relaxed">
              {STRINGS.TIMETABLE.CALENDAR_CARD_DESC}
            </p>
            {calendarSummary && (
              <p className="text-[11px] font-bold text-[#032B8D] dark:text-[#F7EFE1]/85 mt-2 truncate">
                Current: {calendarSummary}
              </p>
            )}
          </div>

          <input
            ref={calendarInputRef}
            type="file"
            accept=".pdf,.png,.jpg,.jpeg,.webp,.ics,.json,.txt,.csv"
            onChange={(e) => {
              const file = e.target.files?.[0];
              e.target.value = '';
              handleUpload(
                file,
                parseUploadedCalendar,
                onCalendarImported,
                (parsed, f) =>
                  `Imported calendar "${parsed.termLabel || f.name}" (${parsed.startDate || 'dates set'} – ${parsed.endDate || ''})`,
                setCalLoading,
                'Calendar upload failed.'
              );
            }}
            className="hidden"
          />
          <button
            type="button"
            disabled={calLoading}
            onClick={() => calendarInputRef.current?.click()}
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-full bg-[#032B8D] dark:bg-[#F7EFE1] text-[#F7EFE1] dark:text-[#111113] text-xs font-extrabold hover:bg-[#02216e] dark:hover:bg-white disabled:opacity-50 transition"
          >
            <IconUpload className="w-3.5 h-3.5" />
            {calLoading ? 'Reading Calendar...' : STRINGS.ACTIONS.UPLOAD_CALENDAR}
          </button>
        </div>

        <div className="rounded-3xl border border-[#14171F]/20 dark:border-[#F7EFE1]/15 bg-[#F7EFE1] dark:bg-[#1A1A1E] p-4 flex flex-col justify-between gap-3">
          <div>
            <div className="text-xs font-extrabold uppercase tracking-wider text-[#032B8D] dark:text-[#F7EFE1]">
              {STRINGS.TIMETABLE.TIMETABLE_CARD_TITLE}
            </div>
            <p className="text-xs text-[#14171F]/70 dark:text-[#F7EFE1]/70 mt-1 leading-relaxed">
              {STRINGS.TIMETABLE.TIMETABLE_CARD_DESC}
            </p>
            {timetableSummary && (
              <p className="text-[11px] font-bold text-[#032B8D] dark:text-[#F7EFE1]/85 mt-2 truncate">
                Current: {timetableSummary}
              </p>
            )}
          </div>

          <input
            ref={timetableInputRef}
            type="file"
            accept=".pdf,.png,.jpg,.jpeg,.webp,.csv,.json,.txt"
            onChange={(e) => {
              const file = e.target.files?.[0];
              e.target.value = '';
              handleUpload(
                file,
                parseUploadedTimetable,
                onTimetableImported,
                (parsed) =>
                  `Imported ${parsed.courses?.length || 0} courses into your weekly timetable.`,
                setTtLoading,
                'Timetable upload failed.'
              );
            }}
            className="hidden"
          />
          <button
            type="button"
            disabled={ttLoading}
            onClick={() => timetableInputRef.current?.click()}
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-full border border-[#032B8D] dark:border-[#F7EFE1]/35 text-[#032B8D] dark:text-[#F7EFE1] text-xs font-extrabold hover:bg-[#032B8D] hover:text-[#F7EFE1] dark:hover:bg-[#F7EFE1] dark:hover:text-[#111113] disabled:opacity-50 transition"
          >
            <IconUpload className="w-3.5 h-3.5" />
            {ttLoading ? 'Reading Timetable...' : STRINGS.ACTIONS.UPLOAD_TIMETABLE}
          </button>
        </div>
      </div>

      {statusMsg && (
        <div
          className={`rounded-2xl px-4 py-2.5 text-xs font-bold ${
            statusMsg.type === 'success'
              ? 'bg-[#032B8D]/10 dark:bg-[#F7EFE1]/10 text-[#032B8D] dark:text-[#F7EFE1] border border-[#032B8D]/25 dark:border-[#F7EFE1]/20'
              : 'bg-[#B91C1C]/10 dark:bg-[#F87171]/15 text-[#B91C1C] dark:text-[#FCA5A5] border border-[#B91C1C]/25 dark:border-[#F87171]/30'
          }`}
        >
          {statusMsg.text}
        </div>
      )}
    </div>
  );
}
