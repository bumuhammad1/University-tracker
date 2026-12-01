import { useState } from 'react';
import { Download, Share, WifiOff, X } from 'lucide-react';
import type { Language } from '../types/academic';
import { useModalBehavior } from '../hooks/useModalBehavior';
import { useOnlineStatus, usePWAInstall } from '../hooks/usePWAInstall';

export function PWAInstallButton({
  lang,
  compact = false,
}: {
  lang: Language;
  compact?: boolean;
}) {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  useModalBehavior(showIOSGuide, () => setShowIOSGuide(false));

  if (isInstalled) return null;

  const label =
    lang === 'ar' ? 'تثبيت التطبيق' : lang === 'fr' ? 'Installer l’app' : 'Install App';

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={() => void install()}
        className={
          compact
            ? 'inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md bg-[#1B365D] hover:bg-[#132847] dark:bg-[#2563EB] dark:hover:bg-[#3B82F6] text-white text-[11px] font-semibold transition-colors shrink-0'
            : 'w-full flex items-center justify-center gap-2 px-3.5 py-2 rounded-md bg-[#1B365D] hover:bg-[#132847] dark:bg-[#2563EB] dark:hover:bg-[#3B82F6] text-white text-xs font-semibold transition-colors'
        }
      >
        <Download className="w-3.5 h-3.5 shrink-0" />
        <span className="truncate">{label}</span>
      </button>
    );
  }

  if (isIOS) {
    return (
      <>
        <button
          type="button"
          onClick={() => setShowIOSGuide(true)}
          className={
            compact
              ? 'inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-[#1B365D] dark:text-[#60A5FA] text-[11px] font-semibold transition-colors shrink-0'
              : 'w-full flex items-center justify-center gap-2 px-3.5 py-2 rounded-md bg-slate-100 dark:bg-slate-800 hover:bg-slate-200/70 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-700 text-[#1B365D] dark:text-[#60A5FA] text-xs font-semibold transition-colors'
          }
        >
          <Share className="w-3.5 h-3.5 shrink-0" />
          <span className="truncate">{label}</span>
        </button>

        {showIOSGuide && (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs"
            onClick={() => setShowIOSGuide(false)}
          >
            <div
              className="w-full max-w-sm rounded-lg bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 p-5 shadow-2xl space-y-4"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between gap-2 pb-3 border-b border-slate-200 dark:border-slate-800">
                <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                  {lang === 'ar'
                    ? 'تثبيت التطبيق على iPhone / iPad'
                    : lang === 'fr'
                      ? 'Installer sur iPhone / iPad'
                      : 'Install on iPhone / iPad'}
                </h3>
                <button
                  type="button"
                  onClick={() => setShowIOSGuide(false)}
                  className="w-7 h-7 rounded-md bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 flex items-center justify-center text-slate-500"
                  aria-label="Close"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <ol className="text-xs text-slate-600 dark:text-slate-300 space-y-2 list-decimal ps-4 leading-relaxed">
                <li>
                  {lang === 'ar'
                    ? 'اضغط على زر المشاركة (Share) في شريط متصفح Safari.'
                    : lang === 'fr'
                      ? 'Appuyez sur le bouton Partager dans la barre Safari.'
                      : 'Tap the Share button in the Safari toolbar.'}
                </li>
                <li>
                  {lang === 'ar'
                    ? 'مرّر للأسفل واختر «إضافة إلى الشاشة الرئيسية» (Add to Home Screen).'
                    : lang === 'fr'
                      ? 'Sélectionnez « Sur l’écran d’accueil ».'
                      : 'Scroll down and tap "Add to Home Screen".'}
                </li>
              </ol>
              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                className="w-full py-2 rounded-md bg-[#1B365D] hover:bg-[#132847] dark:bg-[#2563EB] dark:hover:bg-[#3B82F6] text-white text-xs font-semibold"
              >
                {lang === 'ar' ? 'حسناً' : lang === 'fr' ? 'Compris' : 'Got it'}
              </button>
            </div>
          </div>
        )}
      </>
    );
  }

  return null;
}

export function OfflineBanner({ lang }: { lang: Language }) {
  const isOnline = useOnlineStatus();
  if (isOnline) return null;

  return (
    <div className="fixed bottom-20 lg:bottom-6 start-4 z-50 flex items-center gap-2 px-3.5 py-2 rounded-md bg-amber-800 border border-amber-700 text-white text-xs font-semibold shadow-lg">
      <WifiOff className="w-3.5 h-3.5 shrink-0" />
      <span>
        {lang === 'ar'
          ? 'وضع عدم الاتصال — يتم عرض البيانات المحفوظة'
          : lang === 'fr'
            ? 'Hors ligne — données locales affichées'
            : 'Offline Mode — Using cached data'}
      </span>
    </div>
  );
}
