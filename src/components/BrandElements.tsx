import { useEffect, useMemo, useRef, useState } from 'react';
import { Check, GraduationCap, Languages, UserCheck, UserCircle2 } from 'lucide-react';
import type { User } from 'firebase/auth';
import { LANGUAGE_OPTIONS } from '../locales';
import type { Language, UniversityConfig } from '../types/academic';
import { getLogoCandidateUrls } from '../utils/universityLogo';

export function UniversityLogoBadge({
  config,
  size = 'md',
}: {
  config: UniversityConfig;
  size?: 'sm' | 'md' | 'lg';
}) {
  const candidates = useMemo(
    () =>
      getLogoCandidateUrls(config.universityLogo, config.universityDomain, config.universityName),
    [config.universityLogo, config.universityDomain, config.universityName]
  );
  const candidatesKey = candidates.join('|');
  const [candidateIdx, setCandidateIdx] = useState(0);

  useEffect(() => {
    setCandidateIdx(0);
  }, [candidatesKey]);

  const logoSrc = candidates[candidateIdx] || '';

  const boxClass =
    size === 'sm'
      ? 'w-8 h-8 rounded-md'
      : size === 'lg'
        ? 'w-12 h-12 rounded-lg'
        : 'w-9 h-9 rounded-md';
  const iconClass = size === 'sm' ? 'w-4 h-4' : size === 'lg' ? 'w-6 h-6' : 'w-4 h-4';

  if (logoSrc) {
    return (
      <div
        className={`${boxClass} bg-white border border-slate-200 dark:border-slate-700 p-1 flex items-center justify-center shrink-0 overflow-hidden`}
      >
        <img
          key={logoSrc}
          src={logoSrc}
          alt={config.universityName || 'University logo'}
          referrerPolicy="no-referrer"
          onError={() => setCandidateIdx((i) => i + 1)}
          className="w-full h-full object-contain rounded-xs"
        />
      </div>
    );
  }

  return (
    <div
      className={`${boxClass} bg-[#1B365D] dark:bg-slate-800 border border-[#1B365D] dark:border-slate-700 text-white flex items-center justify-center shrink-0`}
    >
      <GraduationCap className={iconClass} />
    </div>
  );
}

function buildAvatarCandidates(user: User | null, overridePhotoUrl?: string): string[] {
  const rawList = [
    overridePhotoUrl || '',
    user?.photoURL || '',
    ...(user?.providerData?.map((p) => p?.photoURL || '') || []),
  ];
  const out: string[] = [];
  const pushUnique = (u: string) => {
    const clean = u.trim();
    if (clean && /^https:\/\//i.test(clean) && !out.includes(clean)) {
      out.push(clean);
    }
  };

  for (const raw of rawList) {
    if (!raw) continue;
    pushUnique(raw);
    if (raw.includes('googleusercontent.com')) {
      const normalized = raw.replace(/=s\d+(-c)?$/i, '=s128-c');
      pushUnique(normalized);
      const stripped = raw.replace(/=s\d+(-c)?$/i, '');
      pushUnique(stripped);
    }
  }
  return out;
}

export function UserAvatar({
  user,
  photoUrlOverride,
  size = 'md',
}: {
  user: User | null;
  photoUrlOverride?: string;
  size?: 'sm' | 'md' | 'lg';
}) {
  const candidates = useMemo(
    () => buildAvatarCandidates(user, photoUrlOverride),
    [user, photoUrlOverride]
  );
  const key = candidates.join('|');
  const [idx, setIdx] = useState(0);

  useEffect(() => {
    setIdx(0);
  }, [key]);

  const photoUrl = candidates[idx] || '';

  const boxClass =
    size === 'sm'
      ? 'w-6 h-6 text-[10px]'
      : size === 'lg'
        ? 'w-11 h-11 text-base'
        : 'w-7 h-7 text-xs';
  const iconClass = size === 'sm' ? 'w-3.5 h-3.5' : size === 'lg' ? 'w-5 h-5' : 'w-4 h-4';

  if (user && photoUrl) {
    return (
      <div
        className={`${boxClass} rounded-full overflow-hidden shrink-0 border border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-slate-800`}
      >
        <img
          key={photoUrl}
          src={photoUrl}
          alt={user.displayName || user.email || 'Profile'}
          referrerPolicy="no-referrer"
          onError={() => setIdx((i) => i + 1)}
          className="w-full h-full object-cover"
        />
      </div>
    );
  }

  if (user) {
    const initial = (user.displayName || user.email || 'U').trim().charAt(0).toUpperCase();
    return (
      <div
        className={`${boxClass} rounded-full bg-[#1B365D] dark:bg-[#2563EB] text-white font-bold flex items-center justify-center shrink-0`}
      >
        {size === 'sm' ? <UserCheck className="w-3.5 h-3.5" /> : initial}
      </div>
    );
  }

  return (
    <div
      className={`${boxClass} rounded-full bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-[#1B365D] dark:text-[#60A5FA] flex items-center justify-center shrink-0`}
    >
      <UserCircle2 className={iconClass} />
    </div>
  );
}

export function LanguageMenu({
  lang,
  ariaLabel,
  placement = 'down',
  buttonClassName,
  onChangeLanguage,
}: {
  lang: Language;
  ariaLabel: string;
  placement?: 'up' | 'down';
  buttonClassName?: string;
  onChangeLanguage: (next: Language) => void;
}) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (e: MouseEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [open]);

  return (
    <div ref={rootRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-label={ariaLabel}
        aria-expanded={open}
        aria-haspopup="menu"
        className={
          buttonClassName ||
          'p-2 rounded-md bg-slate-100 dark:bg-slate-800/80 hover:bg-slate-200/70 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 flex items-center justify-center transition-colors'
        }
      >
        <Languages className="w-4 h-4" />
      </button>

      {open && (
        <div
          role="menu"
          className={`absolute z-50 min-w-[144px] p-1 rounded-lg bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-700 shadow-lg ${
            placement === 'up' ? 'bottom-full mb-2 start-0' : 'top-full mt-2 end-0'
          }`}
        >
          {LANGUAGE_OPTIONS.map((opt) => {
            const active = lang === opt.code;
            return (
              <button
                key={opt.code}
                type="button"
                role="menuitemradio"
                aria-checked={active}
                onClick={() => {
                  onChangeLanguage(opt.code);
                  setOpen(false);
                }}
                className={`w-full flex items-center justify-between gap-2 px-3 py-2 rounded-md text-xs font-semibold transition-colors ${
                  active
                    ? 'bg-[#1B365D]/10 dark:bg-[#2563EB]/20 text-[#1B365D] dark:text-[#60A5FA]'
                    : 'text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800'
                }`}
              >
                <span>{opt.label}</span>
                {active && <Check className="w-3.5 h-3.5 shrink-0" />}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
