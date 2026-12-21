import React from 'react';
import { CREATOR_INFO } from '../constants/appConstants.js';
import { STRINGS } from '../constants/localStrings.js';

export const IconArrowLeft = ({ className = 'w-6 h-6' }) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" className={className}>
    <path d="M19 12H5" />
    <path d="m12 19-7-7 7-7" />
  </svg>
);

export const IconPlus = ({ className = 'w-4 h-4' }) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" className={className}>
    <path d="M12 5v14" />
    <path d="M5 12h14" />
  </svg>
);

export const IconMinus = ({ className = 'w-4 h-4' }) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" className={className}>
    <path d="M5 12h14" />
  </svg>
);

export const IconTrash = ({ className = 'w-5 h-5' }) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" className={className}>
    <path d="M3 6h18" />
    <path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6" />
    <path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2" />
  </svg>
);

export const IconSend = ({ className = 'w-4 h-4' }) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round" className={className}>
    <path d="m22 2-7 20-4-9-9-4Z" />
    <path d="M22 2 11 13" />
  </svg>
);

export const IconCalendar = ({ className = 'w-4 h-4' }) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" className={className}>
    <rect x="3" y="4" width="18" height="18" rx="2" />
    <path d="M16 2v4" />
    <path d="M8 2v4" />
    <path d="M3 10h18" />
  </svg>
);

export const IconMessageCircle = ({ className = 'w-4 h-4' }) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" className={className}>
    <path d="M7.9 20A9 9 0 1 0 4 16.1L2 22Z" />
  </svg>
);

export const IconX = ({ className = 'w-4 h-4' }) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" className={className}>
    <path d="M18 6 6 18" />
    <path d="m6 6 12 12" />
  </svg>
);

export const IconHome = ({ className = 'w-4 h-4' }) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" className={className}>
    <path d="m3 9 9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />
    <polyline points="9 22 9 12 15 12 15 22" />
  </svg>
);

export const IconChevronRight = ({ className = 'w-4 h-4' }) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" className={className}>
    <path d="m9 18 6-6-6-6" />
  </svg>
);

export const IconUserCheck = ({ className = 'w-3.5 h-3.5' }) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" className={className}>
    <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
    <circle cx="9" cy="7" r="4" />
    <polyline points="16 11 18 13 22 9" />
  </svg>
);

export const IconLogOut = ({ className = 'w-3.5 h-3.5' }) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" className={className}>
    <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
    <polyline points="16 17 21 12 16 7" />
    <line x1="21" y1="12" x2="9" y2="12" />
  </svg>
);

export const IconCloud = ({ className = 'w-3.5 h-3.5' }) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" className={className}>
    <path d="M17.5 19H9a7 7 0 1 1 6.71-9h1.79a4.5 4.5 0 1 1 0 9Z" />
  </svg>
);

export const IconUpload = ({ className = 'w-4 h-4' }) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" className={className}>
    <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
    <polyline points="17 8 12 3 7 8" />
    <line x1="12" y1="3" x2="12" y2="15" />
  </svg>
);

export const IconRefreshCw = ({ className = 'w-3 h-3' }) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round" className={className}>
    <path d="M3 12a9 9 0 0 1 9-9 9.75 9.75 0 0 1 6.74 2.74L21 8" />
    <path d="M21 3v5h-5" />
    <path d="M21 12a9 9 0 0 1-9 9 9.75 9.75 0 0 1-6.74-2.74L3 16" />
    <path d="M8 16H3v5" />
  </svg>
);

export const IconLinkedIn = ({ className = 'w-3.5 h-3.5' }) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" className={className}>
    <path d="M16 8a6 6 0 0 1 6 6v7h-4v-7a2 2 0 0 0-2-2 2 2 0 0 0-2 2v7h-4v-7a6 6 0 0 1 6-6z" />
    <rect x="2" y="9" width="4" height="12" />
    <circle cx="4" cy="4" r="2" />
  </svg>
);

export const IconInstagram = ({ className = 'w-3.5 h-3.5' }) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" className={className}>
    <rect x="2" y="2" width="20" height="20" rx="5" ry="5" />
    <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
    <line x1="17.5" y1="6.5" x2="17.51" y2="6.5" />
  </svg>
);

export const IconSun = ({ className = 'w-4 h-4' }) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" className={className}>
    <circle cx="12" cy="12" r="4" />
    <path d="M12 2v2" />
    <path d="M12 20v2" />
    <path d="m4.93 4.93 1.41 1.41" />
    <path d="m17.66 17.66 1.41 1.41" />
    <path d="M2 12h2" />
    <path d="M20 12h2" />
    <path d="m6.34 17.66-1.41 1.41" />
    <path d="m19.07 4.93-1.41 1.41" />
  </svg>
);

export const IconMoon = ({ className = 'w-4 h-4' }) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" className={className}>
    <path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z" />
  </svg>
);

export function ThemeToggleButton({ isDark, onToggle, compact = false, onBlueBg = false }) {
  const styleClass = onBlueBg
    ? 'border-[#F7EFE1]/35 text-[#F7EFE1] hover:bg-[#F7EFE1]/10'
    : 'border-[#14171F]/20 dark:border-[#F7EFE1]/20 text-[#032B8D] dark:text-[#F7EFE1] hover:border-[#032B8D] dark:hover:border-[#F7EFE1]';

  return (
    <button
      type="button"
      onClick={onToggle}
      aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
      title={isDark ? 'Light mode' : 'Dark mode'}
      className={`inline-flex items-center justify-center gap-1.5 rounded-full border font-bold transition shrink-0 ${
        compact ? 'w-9 h-9' : 'px-3.5 py-2 text-xs'
      } ${styleClass}`}
    >
      {isDark ? <IconSun className="w-4 h-4" /> : <IconMoon className="w-4 h-4" />}
      {!compact && <span>{isDark ? 'Light' : 'Dark'}</span>}
    </button>
  );
}

export function CreatorCredit({ dark = false, compact = false }) {
  const textTone = dark
    ? 'text-[#F7EFE1]/85'
    : 'text-[#14171F]/70 dark:text-[#F7EFE1]/65';
  const linkTone = dark
    ? 'text-[#F7EFE1] hover:text-white border-[#F7EFE1]/30 hover:border-[#F7EFE1]'
    : 'text-[#032B8D] dark:text-[#F7EFE1] hover:bg-[#032B8D]/5 dark:hover:bg-[#F7EFE1]/10 border-[#14171F]/20 dark:border-[#F7EFE1]/20 hover:border-[#032B8D] dark:hover:border-[#F7EFE1]';

  return (
    <div className={`flex flex-col items-center gap-1.5 ${compact ? 'text-[11px]' : 'text-xs'} ${textTone}`}>
      <span>
        {STRINGS.APP.CREATED_BY}{' '}
        <strong className={dark ? 'text-[#F7EFE1]' : 'text-[#032B8D] dark:text-[#F7EFE1]'}>
          {CREATOR_INFO.NAME}
        </strong>
      </span>
      <div className="flex flex-wrap items-center justify-center gap-2">
        <a
          href={CREATOR_INFO.LINKEDIN_URL}
          target="_blank"
          rel="noopener noreferrer"
          className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full border font-bold transition ${linkTone}`}
        >
          <IconLinkedIn className="w-3 h-3" />
          <span>{STRINGS.APP.LINKEDIN}</span>
        </a>
        <a
          href={CREATOR_INFO.INSTAGRAM_URL}
          target="_blank"
          rel="noopener noreferrer"
          className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full border font-bold transition ${linkTone}`}
        >
          <IconInstagram className="w-3 h-3" />
          <span>{CREATOR_INFO.INSTAGRAM_HANDLE}</span>
        </a>
      </div>
    </div>
  );
}

export function CoolCatHeroSVG({ className = 'w-56 h-56' }) {
  return (
    <svg viewBox="0 0 240 240" fill="none" className={`text-[#032B8D] dark:text-[#111113] ${className}`} xmlns="http://www.w3.org/2000/svg">
      <path d="M84 148C62 146 56 122 65 104C70 94 64 86 58 88" stroke="#F7EFE1" strokeWidth="4.5" strokeLinecap="round" />
      <path d="M92 92L88 182M144 92L148 182" stroke="#F7EFE1" strokeWidth="4.5" strokeLinecap="round" />
      <path d="M88 182L84 212C84 216 94 216 96 212L104 185L124 185L132 212C134 216 144 216 144 212L148 182" stroke="#F7EFE1" strokeWidth="4.5" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M86 92L82 54L104 68C112 66 122 66 130 68L152 54L148 92C152 104 144 114 118 114C92 114 82 104 86 92Z" fill="currentColor" stroke="#F7EFE1" strokeWidth="4.5" strokeLinejoin="round" />
      <path d="M89 83H145M93 83H113V94C113 97 109 99 103 99C97 99 93 97 93 94V83ZM121 83H141V94C141 97 137 99 131 99C125 99 121 97 121 94V83Z" fill="#F7EFE1" stroke="#F7EFE1" strokeWidth="3" strokeLinejoin="round" />
      <path d="M97 87L102 93M125 87L130 93" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
      <path d="M113 103C116 106 121 106 124 103" stroke="#F7EFE1" strokeWidth="3.2" strokeLinecap="round" />
      <path d="M146 112C162 114 170 108 174 100" stroke="#F7EFE1" strokeWidth="4.5" strokeLinecap="round" />
      <path d="M168 78H188L185 104H171L168 78Z" fill="currentColor" stroke="#F7EFE1" strokeWidth="3.8" strokeLinejoin="round" />
      <path d="M165 78H191M169 73H187" stroke="#F7EFE1" strokeWidth="3.8" strokeLinecap="round" />
      <g transform="translate(54, 132) rotate(-8)">
        <path d="M24 18C44 4 82 4 104 18C82 32 44 32 24 18Z" fill="currentColor" stroke="#F7EFE1" strokeWidth="4.2" strokeLinejoin="round" />
        <path d="M24 18L6 8L11 18L6 28L24 18Z" fill="currentColor" stroke="#F7EFE1" strokeWidth="4" strokeLinejoin="round" />
        <path d="M84 10C80 15 80 21 84 26" stroke="#F7EFE1" strokeWidth="3.2" strokeLinecap="round" />
        <path d="M92 15L96 19M96 15L92 19" stroke="#F7EFE1" strokeWidth="2.5" strokeLinecap="round" />
        <path d="M56 15C52 15 52 21 56 21" stroke="#F7EFE1" strokeWidth="2.8" strokeLinecap="round" />
      </g>
      <path d="M90 116C84 134 94 148 110 146" stroke="#F7EFE1" strokeWidth="4.5" strokeLinecap="round" />
    </svg>
  );
}

export function SkippyStampSVG({ className = 'w-14 h-14' }) {
  return (
    <svg viewBox="0 0 100 100" fill="none" className={`text-[#032B8D] dark:text-[#F7EFE1] ${className}`} xmlns="http://www.w3.org/2000/svg">
      <circle cx="50" cy="50" r="44" stroke="currentColor" strokeWidth="2.5" strokeDasharray="3 3" />
      <circle cx="50" cy="50" r="35" stroke="currentColor" strokeWidth="2" />
      <path d="M32 54L30 34L42 42C47 41 53 41 58 42L70 34L68 54C70 62 63 68 50 68C37 68 30 62 32 54Z" fill="#F7EFE1" stroke="currentColor" strokeWidth="2.8" strokeLinejoin="round" />
      <path d="M34 49H66M36 49H48V56C48 58 45 59 42 59C39 59 36 58 36 56V49ZM52 49H64V56C64 58 61 59 58 59C55 59 52 58 52 56V49Z" fill="#032B8D" stroke="#032B8D" strokeWidth="1.8" />
      <path d="M47 62C49 64 51 64 53 62" stroke="#032B8D" strokeWidth="2.2" strokeLinecap="round" />
    </svg>
  );
}

export function OnboardingCatDoodleSVG({ className = 'w-60 h-52' }) {
  return (
    <svg viewBox="0 0 260 210" fill="none" className={className} xmlns="http://www.w3.org/2000/svg">
      <path d="M24 186H236" stroke="#14171F" strokeWidth="3.5" strokeLinecap="round" />
      <rect x="44" y="164" width="76" height="22" rx="4" fill="#F7EFE1" stroke="#14171F" strokeWidth="3.5" />
      <path d="M52 171H112M52 178H112" stroke="#14171F" strokeWidth="2" strokeLinecap="round" />
      <rect x="52" y="144" width="66" height="20" rx="4" fill="#032B8D" stroke="#14171F" strokeWidth="3.5" />
      <path d="M74 144L72 114C70 98 76 84 82 78L78 58L90 66C95 65 101 65 106 66L116 58L114 78C120 86 120 102 114 118L108 144" fill="#F7EFE1" stroke="#14171F" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M72 124C54 122 48 106 56 94" stroke="#14171F" strokeWidth="3.5" strokeLinecap="round" />
      <circle cx="91" cy="82" r="5" fill="#FFFFFF" stroke="#14171F" strokeWidth="2.5" />
      <circle cx="92" cy="82" r="2" fill="#14171F" />
      <circle cx="106" cy="82" r="5" fill="#FFFFFF" stroke="#14171F" strokeWidth="2.5" />
      <circle cx="107" cy="82" r="2" fill="#14171F" />
      <circle cx="99" cy="91" r="2.5" stroke="#14171F" strokeWidth="2.2" />
      <path d="M114 96L146 92" stroke="#14171F" strokeWidth="3.5" strokeLinecap="round" />
      <path d="M144 84H162V100C162 103 159 105 153 105C147 105 144 103 144 100V84Z" fill="#032B8D" stroke="#14171F" strokeWidth="3" />
      <path d="M150 118H224V186" stroke="#14171F" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" />
      <rect x="166" y="46" width="54" height="72" rx="8" fill="#F7EFE1" stroke="#14171F" strokeWidth="3.5" />
      <rect x="176" y="56" width="34" height="16" rx="3" fill="#032B8D" />
      <text x="193" y="68" textAnchor="middle" fill="#F7EFE1" fontSize="10" fontWeight="bold" fontFamily="sans-serif">
        75%+
      </text>
      <path d="M186 72V82M200 72V82" stroke="#14171F" strokeWidth="3" strokeLinecap="round" />
    </svg>
  );
}

export function SubjectReactionCatSVG({ isSafe }) {
  if (isSafe) {
    return (
      <svg viewBox="0 0 180 120" fill="none" className="w-40 h-28 mx-auto" xmlns="http://www.w3.org/2000/svg">
        <path d="M20 102H160" stroke="#14171F" strokeWidth="3" strokeLinecap="round" />
        <path d="M52 102C52 78 66 66 86 66H118C132 66 140 78 136 102" fill="#F7EFE1" stroke="#14171F" strokeWidth="3.2" strokeLinecap="round" />
        <path d="M54 68L50 42L66 52C73 50 81 50 88 52L102 42L98 68" fill="#F7EFE1" stroke="#14171F" strokeWidth="3.2" strokeLinejoin="round" />
        <path d="M56 60H96M58 60H74V68C74 70 70 72 66 72C62 72 58 70 58 68V60ZM78 60H94V68C94 70 90 72 86 72C82 72 78 70 78 68V60Z" fill="#032B8D" stroke="#14171F" strokeWidth="2.2" />
        <path d="M72 76C75 79 79 79 82 76" stroke="#14171F" strokeWidth="2.5" strokeLinecap="round" />
        <path d="M126 36V46M121 41H131M36 48V56M32 52H40" stroke="#032B8D" strokeWidth="2.5" strokeLinecap="round" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 180 120" fill="none" className="w-40 h-28 mx-auto" xmlns="http://www.w3.org/2000/svg">
      <path d="M20 102H160" stroke="#14171F" strokeWidth="3" strokeLinecap="round" />
      <path d="M68 102L72 68L68 42L84 52C90 50 96 50 102 52L116 42L112 68L116 102" fill="#F7EFE1" stroke="#14171F" strokeWidth="3.2" strokeLinejoin="round" />
      <circle cx="83" cy="63" r="6" fill="#FFFFFF" stroke="#14171F" strokeWidth="2.5" />
      <circle cx="83" cy="63" r="2" fill="#14171F" />
      <circle cx="101" cy="63" r="6" fill="#FFFFFF" stroke="#14171F" strokeWidth="2.5" />
      <circle cx="101" cy="63" r="2" fill="#14171F" />
      <path d="M85 75C88 73 90 77 92 75C94 73 96 77 99 75" stroke="#14171F" strokeWidth="2.4" strokeLinecap="round" />
      <path d="M56 50C54 54 54 57 56 57C58 57 58 54 56 50Z" fill="#032B8D" />
      <path d="M126 48C124 52 124 55 126 55C128 55 128 52 126 48Z" fill="#032B8D" />
      <rect x="82" y="80" width="20" height="22" rx="3" fill="#032B8D" stroke="#14171F" strokeWidth="2.5" />
      <path d="M88 32C86 27 90 24 88 20M96 32C94 27 98 24 96 20" stroke="#14171F" strokeWidth="2.2" strokeLinecap="round" />
    </svg>
  );
}

export function PeekingCatSVG({ className = 'w-28 h-12' }) {
  return (
    <svg viewBox="0 0 130 56" fill="none" className={className} xmlns="http://www.w3.org/2000/svg">
      <path d="M18 36H34L32 52H20L18 36Z" fill="#F7EFE1" stroke="#14171F" strokeWidth="2.6" strokeLinejoin="round" />
      <path d="M34 40C38 40 38 47 33 47" stroke="#14171F" strokeWidth="2.4" strokeLinecap="round" />
      <path d="M23 29C22 25 25 23 24 20M29 29C28 25 31 23 30 20" stroke="#14171F" strokeWidth="2" strokeLinecap="round" />
      <path d="M52 52L50 24L66 34C73 32 81 32 88 34L104 24L102 52" fill="#F7EFE1" stroke="#14171F" strokeWidth="2.8" strokeLinejoin="round" />
      <circle cx="68" cy="42" r="2.8" fill="#14171F" />
      <circle cx="86" cy="42" r="2.8" fill="#14171F" />
      <path d="M75 46L77 48L79 46" stroke="#14171F" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
      <rect x="44" y="47" width="14" height="7" rx="3.5" fill="#F7EFE1" stroke="#14171F" strokeWidth="2.5" />
      <rect x="96" y="47" width="14" height="7" rx="3.5" fill="#F7EFE1" stroke="#14171F" strokeWidth="2.5" />
    </svg>
  );
}
