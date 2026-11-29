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
      ? 'w-8 h-8 rounded-xl'
      : size === 'lg'
        ? 'w-12 h-12 rounded-2xl'
        : 'w-10 h-10 rounded-2xl';
  const iconClass = size === 'sm' ? 'w-4 h-4' : size === 'lg' ? 'w-6 h-6' : 'w-5 h-5';

  if (logoSrc) {
    return (
      <div
        className={`${boxClass} bg-white border border-black/[0.08] dark:border-white/[0.14] p-1 flex items-center justify-center shrink-0 overflow-hidden shadow-xs`}
      >
        <img
          key={logoSrc}
          src={logoSrc}
          alt={config.universityName || 'University logo'}
          referrerPolicy="no-referrer"
          onError={() => setCandidateIdx((i) => i + 1)}
          className="w-full h-full object-contain rounded-lg"
        />
      </div>
    );
  }

  return (
    <div
      className={`${boxClass} bg-[#1D1D1F] dark:bg-[#F5F5F7] text-white dark:text-[#1D1D1F] flex items-center justify-center shrink-0`}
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
        ? 'w-12 h-12 text-base'
        : 'w-7 h-7 text-xs';
  const iconClass = size === 'sm' ? 'w-4 h-4' : size === 'lg' ? 'w-6 h-6' : 'w-4 h-4';

  if (user && photoUrl) {
    return (
      <div
        className={`${boxClass} rounded-full overflow-hidden shrink-0 border border-black/[0.08] dark:border-white/[0.14] bg-[#F5F5F7] dark:bg-[#1D1D1F]`}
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
        className={`${boxClass} rounded-full bg-[#0071E3] text-white font-bold flex items-center justify-center shrink-0`}
      >
        {size === 'sm' ? <UserCheck className="w-3.5 h-3.5" /> : initial}
      </div>
    );
  }

  return (
    <div
      className={`${boxClass} rounded-full bg-[#0071E3]/12 dark:bg-[#2997FF]/15 text-[#0071E3] dark:text-[#2997FF] flex items-center justify-center shrink-0`}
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
          'p-2 rounded-xl bg-[#F5F5F7] dark:bg-[#1D1D1F] hover:bg-black/[0.06] dark:hover:bg-white/[0.08] border border-black/[0.06] dark:border-white/[0.08] text-[#1D1D1F] dark:text-[#F5F5F7] flex items-center justify-center transition-colors'
        }
      >
        <Languages className="w-4 h-4" />
      </button>

      {open && (
        <div
          role="menu"
          className={`absolute z-50 min-w-[144px] p-1.5 rounded-2xl bg-white dark:bg-[#1C1C1E] border border-black/[0.08] dark:border-white/[0.12] shadow-xl ${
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
                className={`w-full flex items-center justify-between gap-2 px-3 py-2 rounded-xl text-xs font-bold transition-colors ${
                  active
                    ? 'bg-[#0071E3]/10 dark:bg-[#2997FF]/15 text-[#0071E3] dark:text-[#2997FF]'
                    : 'text-[#1D1D1F] dark:text-[#F5F5F7] hover:bg-black/[0.04] dark:hover:bg-white/[0.06]'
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
