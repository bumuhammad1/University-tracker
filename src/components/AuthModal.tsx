import { useState, type FormEvent } from 'react';
import {
  CheckCircle2,
  Cloud,
  KeyRound,
  LogOut,
  Mail,
  RefreshCw,
  ShieldCheck,
  User as UserIcon,
  X,
} from 'lucide-react';
import type { User } from 'firebase/auth';
import type { LocaleDict } from '../locales';
import type { Language } from '../types/academic';
import { useModalBehavior } from '../hooks/useModalBehavior';
import { UserAvatar } from './BrandElements';

interface AuthModalProps {
  open: boolean;
  user: User | null;
  userPhotoUrl?: string;
  lang: Language;
  dict: LocaleDict;
  syncing: boolean;
  onClose: () => void;
  onEmailSignIn: (email: string, password: string) => Promise<void>;
  onEmailSignUp: (email: string, password: string, displayName: string) => Promise<void>;
  onGoogleSignIn: () => Promise<void>;
  onLinkGoogle: () => Promise<void>;
  onResetPassword: (email: string) => Promise<void>;
  onResendVerification: () => Promise<void>;
  onRefreshUser: () => Promise<void>;
  onSignOut: () => Promise<void>;
}

type AuthMode = 'signin' | 'signup' | 'reset';

export function AuthModal({
  open,
  user,
  userPhotoUrl,
  lang,
  dict,
  syncing,
  onClose,
  onEmailSignIn,
  onEmailSignUp,
  onGoogleSignIn,
  onLinkGoogle,
  onResetPassword,
  onResendVerification,
  onRefreshUser,
  onSignOut,
}: AuthModalProps) {
  const [mode, setMode] = useState<AuthMode>('signin');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [busy, setBusy] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [infoMsg, setInfoMsg] = useState('');

  useModalBehavior(open, onClose);

  if (!open) return null;

  const mapAuthError = (err: unknown): string => {
    const raw = err instanceof Error ? err.message : String(err);
    if (raw.includes('auth/invalid-credential') || raw.includes('auth/wrong-password')) {
      return lang === 'ar'
        ? 'البريد الإلكتروني أو كلمة المرور غير صحيحة.'
        : lang === 'fr'
          ? 'E-mail ou mot de passe incorrect.'
          : 'Invalid email or password.';
    }
    if (raw.includes('auth/email-already-in-use')) {
      return lang === 'ar'
        ? 'هذا البريد الإلكتروني مسجل مسبقاً. يمكنك تسجيل الدخول مباشرة.'
        : lang === 'fr'
          ? 'Cet e-mail est déjà utilisé. Connectez-vous directement.'
          : 'This email is already registered. Try signing in instead.';
    }
    if (raw.includes('auth/weak-password')) {
      return lang === 'ar'
        ? 'كلمة المرور ضعيفة — يرجى استخدام 6 أحرف أو أرقام على الأقل.'
        : lang === 'fr'
          ? 'Mot de passe trop faible (6 caractères minimum).'
          : 'Password is too weak — please use at least 6 characters.';
    }
    if (raw.includes('auth/invalid-email')) {
      return lang === 'ar'
        ? 'صيغة البريد الإلكتروني غير صحيحة.'
        : lang === 'fr'
          ? 'Format d’adresse e-mail invalide.'
          : 'Please enter a valid email address.';
    }
    if (raw.includes('auth/too-many-requests')) {
      return lang === 'ar'
        ? 'تم تنفيذ محاولات كثيرة مؤخراً. يرجى الانتظار دقيقة ثم المحاولة مجدداً.'
        : lang === 'fr'
          ? 'Trop de tentatives récentes. Veuillez patienter un moment.'
          : 'Too many attempts. Please wait a moment and try again.';
    }
    if (raw.includes('auth/popup-closed-by-user')) {
      return lang === 'ar'
        ? 'تم إغلاق نافذة تسجيل الدخول قبل إتمام العملية.'
        : lang === 'fr'
          ? 'La fenêtre de connexion a été fermée.'
          : 'Sign-in window was closed before completing.';
    }
    if (raw.includes('auth/popup-blocked')) {
      return lang === 'ar'
        ? 'قام المتصفح بحظر النافذة المنبثقة. يرجى السماح بالنوافذ المنبثقة ثم المحاولة مجدداً.'
        : lang === 'fr'
          ? 'La fenêtre pop-up a été bloquée par le navigateur.'
          : 'Pop-up window was blocked by your browser. Please allow pop-ups and try again.';
    }
    if (raw.includes('auth/unauthorized-domain')) {
      return lang === 'ar'
        ? 'هذا النطاق غير مضاف بعد في إعدادات Firebase (Authorized Domains).'
        : lang === 'fr'
          ? 'Ce domaine n’est pas encore autorisé dans Firebase Authentication.'
          : 'This domain is not yet authorized in Firebase Authentication settings.';
    }
    if (
      raw.includes('auth/credential-already-in-use') ||
      raw.includes('auth/provider-already-linked')
    ) {
      return lang === 'ar'
        ? 'حساب Google مرتبط بالفعل. جرّب تسجيل الخروج ثم الدخول عبر Google مباشرة.'
        : lang === 'fr'
          ? 'Ce compte Google est déjà associé. Connectez-vous directement avec Google.'
          : 'This Google account is already linked. Try signing in directly with Google.';
    }
    if (raw.includes('auth/network-request-failed')) {
      return lang === 'ar'
        ? 'تعذر الاتصال بالشبكة. تحقق من اتصالك بالإنترنت ثم أعد المحاولة.'
        : lang === 'fr'
          ? 'Erreur réseau. Vérifiez votre connexion Internet.'
          : 'Network error. Please check your internet connection and try again.';
    }
    return lang === 'ar'
      ? 'حدث خطأ أثناء تسجيل الدخول. يرجى المحاولة مرة أخرى.'
      : lang === 'fr'
        ? 'Une erreur est survenue lors de la connexion. Veuillez réessayer.'
        : 'Unable to complete sign-in right now. Please try again.';
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setInfoMsg('');
    if (!email.trim()) return;

    setBusy(true);
    try {
      if (mode === 'signin') {
        await onEmailSignIn(email, password);
        setPassword('');
        onClose();
      } else if (mode === 'signup') {
        await onEmailSignUp(email, password, displayName);
        setPassword('');
        setInfoMsg(
          lang === 'ar'
            ? 'تم إنشاء حسابك! أرسلنا رابط تفعيل إلى بريدك الإلكتروني لتشغيل المزامنة السحابية الآمنة.'
            : lang === 'fr'
              ? 'Compte créé ! Vérifiez votre boîte mail pour activer la synchronisation sécurisée.'
              : 'Account created! We sent a verification link to your email to activate secure cloud sync.'
        );
      } else {
        await onResetPassword(email);
        setInfoMsg(
          lang === 'ar'
            ? 'تم إرسال رابط إعادة تعيين كلمة المرور إلى بريدك الإلكتروني.'
            : lang === 'fr'
              ? 'Un lien de réinitialisation a été envoyé à votre adresse e-mail.'
              : 'Password reset link has been sent to your email.'
        );
      }
    } catch (err) {
      setErrorMsg(mapAuthError(err));
    } finally {
      setBusy(false);
    }
  };

  const handleGoogle = async () => {
    setErrorMsg('');
    setInfoMsg('');
    setBusy(true);
    try {
      await onGoogleSignIn();
      onClose();
    } catch (err) {
      setErrorMsg(mapAuthError(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-lg shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-900/60 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-md bg-[#1B365D]/10 dark:bg-[#2563EB]/15 text-[#1B365D] dark:text-[#60A5FA] flex items-center justify-center">
              <ShieldCheck className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                {dict.account}
              </h3>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                {user
                  ? user.emailVerified
                    ? dict.cloudSynced
                    : dict.localOnly
                  : lang === 'ar'
                    ? 'سجّل الدخول ببريدك لحفظ ومزامنة خطتك بأمان'
                    : lang === 'fr'
                      ? 'Connectez-vous par e-mail pour synchroniser vos données'
                      : 'Sign in with email to securely sync your academic plan'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-md bg-white dark:bg-[#111827] hover:bg-slate-100 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-700 flex items-center justify-center text-slate-500 dark:text-slate-400 transition-colors"
            aria-label="Close"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="p-5 space-y-4">
          {user ? (
            <div className="space-y-4">
              <div className="p-4 rounded-md bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800 flex items-center gap-3.5">
                <UserAvatar user={user} photoUrlOverride={userPhotoUrl} size="lg" />
                <div className="min-w-0 flex-1">
                  <div className="text-sm font-bold text-slate-900 dark:text-slate-100 truncate">
                    {user.displayName || user.email}
                  </div>
                  <div className="text-xs text-slate-500 dark:text-slate-400 truncate font-mono">
                    {user.email}
                  </div>
                  <div className="mt-1.5 flex items-center gap-1.5 text-[11px] font-semibold">
                    {user.emailVerified ? (
                      <span className="inline-flex items-center gap-1 text-emerald-700 dark:text-emerald-400">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        {syncing ? dict.syncingNow : dict.cloudSynced}
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 text-amber-700 dark:text-amber-400">
                        <Mail className="w-3.5 h-3.5" />
                        {lang === 'ar'
                          ? 'بانتظار تأكيد البريد الإلكتروني'
                          : lang === 'fr'
                            ? 'En attente de confirmation e-mail'
                            : 'Email verification pending'}
                      </span>
                    )}
                  </div>
                </div>
              </div>

              {!user.emailVerified && (
                <div className="p-4 rounded-md bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-900/50 space-y-3">
                  <p className="text-xs text-slate-800 dark:text-slate-200 leading-relaxed">
                    {dict.verifyEmailBanner}
                  </p>
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      disabled={busy}
                      onClick={async () => {
                        setBusy(true);
                        setErrorMsg('');
                        try {
                          await onResendVerification();
                          setInfoMsg(
                            lang === 'ar'
                              ? 'تم إرسال رابط التفعيل مجدداً إلى بريدك.'
                              : lang === 'fr'
                                ? 'Lien de vérification renvoyé.'
                                : 'Verification link resent to your email.'
                          );
                        } catch (err) {
                          setErrorMsg(mapAuthError(err));
                        } finally {
                          setBusy(false);
                        }
                      }}
                      className="px-3 py-1.5 rounded-md bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-800 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
                    >
                      {dict.resendVerification}
                    </button>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={async () => {
                        setBusy(true);
                        try {
                          await onRefreshUser();
                        } finally {
                          setBusy(false);
                        }
                      }}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-[#1B365D] hover:bg-[#132847] dark:bg-[#2563EB] dark:hover:bg-[#3B82F6] text-white text-xs font-semibold transition-colors"
                    >
                      <RefreshCw className="w-3.5 h-3.5" />
                      {dict.refreshStatus}
                    </button>
                  </div>
                </div>
              )}

              {user.emailVerified && (
                <div className="p-3.5 rounded-md bg-emerald-50/80 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-900/50 flex items-center gap-2.5 text-xs text-emerald-800 dark:text-emerald-400">
                  <Cloud className="w-4 h-4 shrink-0" />
                  <span>
                    {lang === 'ar'
                      ? 'بياناتك مشفرة ومحمية بحسابك الخاص فقط وتُحفظ تلقائياً عند كل تعديل.'
                      : lang === 'fr'
                        ? 'Vos données sont privées, sécurisées et enregistrées automatiquement.'
                        : 'Your data is private to your verified account and saves automatically.'}
                  </span>
                </div>
              )}

              {!userPhotoUrl && !user.photoURL && !user.providerData?.some((p) => p?.photoURL) && (
                <button
                  type="button"
                  disabled={busy}
                  onClick={async () => {
                    setBusy(true);
                    setErrorMsg('');
                    setInfoMsg('');
                    try {
                      await onLinkGoogle();
                      setInfoMsg(
                        lang === 'ar'
                          ? 'تم ربط حساب Google وجلب صورتك الشخصية بنجاح.'
                          : lang === 'fr'
                            ? 'Compte Google associé et photo de profil importée.'
                            : 'Google account linked and profile photo synced.'
                      );
                    } catch (err) {
                      setErrorMsg(mapAuthError(err));
                    } finally {
                      setBusy(false);
                    }
                  }}
                  className="w-full py-2.5 px-4 rounded-md bg-slate-50 dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-800 dark:text-slate-200 flex items-center justify-center gap-2 transition-colors"
                >
                  <svg className="w-4 h-4" viewBox="0 0 24 24" aria-hidden="true">
                    <path
                      fill="#4285F4"
                      d="M23.745 12.27c0-.79-.07-1.54-.19-2.27h-11.3v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z"
                    />
                    <path
                      fill="#34A853"
                      d="M12.255 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96h-3.98v3.09C3.515 21.3 7.565 24 12.255 24z"
                    />
                    <path
                      fill="#FBBC05"
                      d="M5.525 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62h-3.98a11.86 11.86 0 0 0 0 10.76l3.98-3.09z"
                    />
                    <path
                      fill="#EA4335"
                      d="M12.255 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C18.205 1.19 15.495 0 12.255 0c-4.69 0-8.74 2.7-10.71 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z"
                    />
                  </svg>
                  <span>
                    {lang === 'ar'
                      ? 'ربط حساب Google لجلب الصورة الشخصية'
                      : lang === 'fr'
                        ? 'Associer Google pour importer la photo'
                        : 'Link Google to sync profile photo'}
                  </span>
                </button>
              )}

              {infoMsg && (
                <div className="p-3 rounded-md bg-blue-50 dark:bg-blue-950/40 border border-blue-200 dark:border-blue-900/50 text-[#1E40AF] dark:text-[#60A5FA] text-xs font-medium">
                  {infoMsg}
                </div>
              )}
              {errorMsg && (
                <div className="p-3 rounded-md bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900/50 text-red-700 dark:text-red-400 text-xs font-medium">
                  {errorMsg}
                </div>
              )}

              <button
                type="button"
                disabled={busy}
                onClick={async () => {
                  setBusy(true);
                  try {
                    await onSignOut();
                    onClose();
                  } finally {
                    setBusy(false);
                  }
                }}
                className="w-full py-2.5 rounded-md bg-red-50 dark:bg-red-950/40 hover:bg-red-100 dark:hover:bg-red-950/70 border border-red-200 dark:border-red-900/50 text-red-700 dark:text-red-400 text-xs font-semibold flex items-center justify-center gap-2 transition-colors"
              >
                <LogOut className="w-4 h-4" />
                <span>{dict.signOut}</span>
              </button>
            </div>
          ) : (
            <>
              {/* Segmented mode switcher */}
              <div className="grid grid-cols-2 p-1 rounded-md bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => {
                    setMode('signin');
                    setErrorMsg('');
                    setInfoMsg('');
                  }}
                  className={`py-2 rounded-sm text-xs font-semibold transition-all ${
                    mode === 'signin'
                      ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 shadow-xs'
                      : 'text-slate-500 dark:text-slate-400'
                  }`}
                >
                  {dict.signIn}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMode('signup');
                    setErrorMsg('');
                    setInfoMsg('');
                  }}
                  className={`py-2 rounded-sm text-xs font-semibold transition-all ${
                    mode === 'signup'
                      ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 shadow-xs'
                      : 'text-slate-500 dark:text-slate-400'
                  }`}
                >
                  {dict.signUp}
                </button>
              </div>

              <form onSubmit={handleSubmit} className="space-y-3.5">
                {mode === 'signup' && (
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1.5">
                      {dict.displayName}
                    </label>
                    <div className="relative">
                      <UserIcon className="w-4 h-4 text-slate-400 absolute top-1/2 -translate-y-1/2 start-3.5" />
                      <input
                        type="text"
                        value={displayName}
                        onChange={(e) => setDisplayName(e.target.value)}
                        placeholder={lang === 'ar' ? 'اسمك الكامل' : 'Full name'}
                        className="w-full ps-10 pe-3.5 py-2.5 rounded-md bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:border-[#1B365D] dark:focus:border-[#3B82F6]"
                      />
                    </div>
                  </div>
                )}

                <div>
                  <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1.5">
                    {dict.email}
                  </label>
                  <div className="relative">
                    <Mail className="w-4 h-4 text-slate-400 absolute top-1/2 -translate-y-1/2 start-3.5" />
                    <input
                      type="email"
                      dir="ltr"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="student@university.edu"
                      className="w-full ps-10 pe-3.5 py-2.5 rounded-md bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:border-[#1B365D] dark:focus:border-[#3B82F6]"
                    />
                  </div>
                </div>

                {mode !== 'reset' && (
                  <div>
                    <div className="flex items-center justify-between mb-1.5">
                      <label className="text-xs font-semibold text-slate-600 dark:text-slate-400">
                        {dict.password}
                      </label>
                      {mode === 'signin' && (
                        <button
                          type="button"
                          onClick={() => {
                            setMode('reset');
                            setErrorMsg('');
                            setInfoMsg('');
                          }}
                          className="text-[11px] font-semibold text-[#1E40AF] dark:text-[#60A5FA] hover:underline"
                        >
                          {dict.forgotPassword}
                        </button>
                      )}
                    </div>
                    <div className="relative">
                      <KeyRound className="w-4 h-4 text-slate-400 absolute top-1/2 -translate-y-1/2 start-3.5" />
                      <input
                        type="password"
                        dir="ltr"
                        required
                        minLength={6}
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder="••••••••"
                        className="w-full ps-10 pe-3.5 py-2.5 rounded-md bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:border-[#1B365D] dark:focus:border-[#3B82F6]"
                      />
                    </div>
                  </div>
                )}

                {errorMsg && (
                  <div className="p-3 rounded-md bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900/50 text-red-700 dark:text-red-400 text-xs font-medium">
                    {errorMsg}
                  </div>
                )}
                {infoMsg && (
                  <div className="p-3 rounded-md bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-900/50 text-emerald-800 dark:text-emerald-400 text-xs font-medium">
                    {infoMsg}
                  </div>
                )}

                <button
                  type="submit"
                  disabled={busy}
                  className="w-full py-2.5 rounded-md bg-[#1B365D] hover:bg-[#132847] dark:bg-[#2563EB] dark:hover:bg-[#3B82F6] disabled:opacity-60 text-white text-sm font-semibold transition-colors"
                >
                  {busy
                    ? '...'
                    : mode === 'signin'
                      ? dict.signIn
                      : mode === 'signup'
                        ? dict.signUp
                        : dict.forgotPassword}
                </button>

                {mode === 'reset' && (
                  <button
                    type="button"
                    onClick={() => setMode('signin')}
                    className="w-full text-center text-xs font-semibold text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100"
                  >
                    {dict.signIn}
                  </button>
                )}
              </form>

              <div className="relative flex items-center justify-center">
                <div className="border-t border-slate-200 dark:border-slate-800 w-full" />
                <span className="px-3 text-[11px] font-semibold text-slate-400 bg-white dark:bg-[#111827] absolute">
                  {lang === 'ar' ? 'أو' : lang === 'fr' ? 'ou' : 'or'}
                </span>
              </div>

              <button
                type="button"
                disabled={busy}
                onClick={handleGoogle}
                className="w-full py-2.5 px-4 rounded-md bg-slate-50 dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-800 dark:text-slate-200 flex items-center justify-center gap-2 transition-colors"
              >
                <svg className="w-4 h-4" viewBox="0 0 24 24" aria-hidden="true">
                  <path
                    fill="#4285F4"
                    d="M23.745 12.27c0-.79-.07-1.54-.19-2.27h-11.3v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z"
                  />
                  <path
                    fill="#34A853"
                    d="M12.255 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96h-3.98v3.09C3.515 21.3 7.565 24 12.255 24z"
                  />
                  <path
                    fill="#FBBC05"
                    d="M5.525 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62h-3.98a11.86 11.86 0 0 0 0 10.76l3.98-3.09z"
                  />
                  <path
                    fill="#EA4335"
                    d="M12.255 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C18.205 1.19 15.495 0 12.255 0c-4.69 0-8.74 2.7-10.71 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z"
                  />
                </svg>
                <span>{dict.continueWithGoogle}</span>
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
