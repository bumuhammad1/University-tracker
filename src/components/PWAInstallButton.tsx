import { useState } from 'react';
import { Download, Share, WifiOff, X } from 'lucide-react';
import type { Language } from '../types/academic';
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
            ? 'inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-[#0071E3] hover:bg-[#0077ED] text-white text-[11px] font-bold transition-colors shrink-0'
            : 'w-full flex items-center justify-center gap-2 px-3.5 py-2 rounded-xl bg-[#0071E3] hover:bg-[#0077ED] text-white text-xs font-bold transition-colors'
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
              ? 'inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-[#F5F5F7] dark:bg-[#1D1D1F] border border-black/[0.08] dark:border-white/[0.1] text-[#0071E3] dark:text-[#2997FF] text-[11px] font-bold transition-colors shrink-0'
              : 'w-full flex items-center justify-center gap-2 px-3.5 py-2 rounded-xl bg-[#F5F5F7] dark:bg-[#1D1D1F] hover:bg-black/[0.06] dark:hover:bg-white/[0.08] border border-black/[0.08] dark:border-white/[0.1] text-[#0071E3] dark:text-[#2997FF] text-xs font-bold transition-colors'
          }
        >
          <Share className="w-3.5 h-3.5 shrink-0" />
          <span className="truncate">{label}</span>
        </button>

        {showIOSGuide && (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-md"
            onClick={() => setShowIOSGuide(false)}
          >
            <div
              className="w-full max-w-sm rounded-2xl bg-white dark:bg-[#161617] border border-black/[0.08] dark:border-white/[0.1] p-6 shadow-2xl space-y-4"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-sm font-extrabold text-[#1D1D1F] dark:text-[#F5F5F7]">
                  {lang === 'ar'
                    ? 'تثبيت التطبيق على iPhone / iPad'
                    : lang === 'fr'
                      ? 'Installer sur iPhone / iPad'
                      : 'Install on iPhone / iPad'}
                </h3>
                <button
                  type="button"
                  onClick={() => setShowIOSGuide(false)}
                  className="w-7 h-7 rounded-full bg-black/[0.05] dark:bg-white/[0.08] flex items-center justify-center text-[#6E6E73]"
                  aria-label="Close"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <ol className="text-xs text-[#6E6E73] dark:text-[#A1A1A6] space-y-2 list-decimal ps-4 leading-relaxed">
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
                className="w-full py-2 rounded-xl bg-[#0071E3] text-white text-xs font-bold"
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
    <div className="fixed bottom-20 lg:bottom-6 start-4 z-50 flex items-center gap-2 px-3.5 py-2 rounded-xl bg-[#B25000] text-white text-xs font-bold shadow-xl">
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
