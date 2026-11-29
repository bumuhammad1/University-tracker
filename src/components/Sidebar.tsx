import {
  CalendarClock,
  CheckCircle2,
  Cloud,
  LayoutDashboard,
  Moon,
  Network,
  Settings,
  ShieldCheck,
  SlidersHorizontal,
  Sun,
} from 'lucide-react';
import type { User } from 'firebase/auth';
import type { LocaleDict } from '../locales';
import type { Language, NavTab, ThemeMode, UniversityConfig } from '../types/academic';
import { LanguageMenu, UniversityLogoBadge, UserAvatar } from './BrandElements';
import { PWAInstallButton } from './PWAInstallButton';

interface SidebarProps {
  activeTab: NavTab;
  lang: Language;
  theme: ThemeMode;
  config: UniversityConfig;
  dict: LocaleDict;
  user: User | null;
  userPhotoUrl?: string;
  syncing: boolean;
  onSelectTab: (tab: NavTab) => void;
  onChangeLanguage: (lang: Language) => void;
  onToggleTheme: () => void;
  onOpenSettings: () => void;
  onOpenAuth: () => void;
}

export function Sidebar({
  activeTab,
  lang,
  theme,
  config,
  dict,
  user,
  userPhotoUrl,
  syncing,
  onSelectTab,
  onChangeLanguage,
  onToggleTheme,
  onOpenSettings,
  onOpenAuth,
}: SidebarProps) {
  const brandTitle = config.universityName.trim() || dict.appName;
  const subtitle = config.universityName.trim()
    ? config.majorName.trim() || dict.appName
    : dict.universalTagline;

  const navItems: {
    id: NavTab;
    label: string;
    shortLabel: string;
    icon: typeof LayoutDashboard;
  }[] = [
    { id: 'dashboard', label: dict.navDashboard, shortLabel: dict.navShortDash, icon: LayoutDashboard },
    { id: 'simulator', label: dict.navSimulator, shortLabel: dict.navShortSim, icon: SlidersHorizontal },
    { id: 'plan', label: dict.navPlan, shortLabel: dict.navShortPlan, icon: Network },
    { id: 'planner', label: dict.navPlanner, shortLabel: dict.navShortPlanner, icon: CalendarClock },
    { id: 'completed', label: dict.navCompleted, shortLabel: dict.navShortCompleted, icon: CheckCircle2 },
  ];

  return (
    <>
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:flex-col lg:w-64 lg:fixed lg:inset-y-0 bg-white/90 dark:bg-[#161617]/95 backdrop-blur-xl border-e border-black/[0.08] dark:border-white/[0.08] z-40">
        {/* Brand with Auto-Fetched University Logo */}
        <div className="px-5 py-5 border-b border-black/[0.06] dark:border-white/[0.08]">
          <div className="flex items-center gap-3">
            <UniversityLogoBadge config={config} size="md" />
            <div className="min-w-0">
              <h1 className="text-sm font-extrabold text-[#1D1D1F] dark:text-[#F5F5F7] truncate tracking-tight">
                {brandTitle}
              </h1>
              <p className="text-[11px] font-medium text-[#6E6E73] dark:text-[#86868B] truncate">
                {subtitle}
              </p>
            </div>
          </div>
        </div>

        {/* Clean 4-Page Navigation + Settings */}
        <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectTab(item.id)}
                className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-semibold transition-all ${
                  active
                    ? 'bg-[#0071E3] text-white shadow-sm'
                    : 'text-[#6E6E73] dark:text-[#A1A1A6] hover:bg-black/[0.04] dark:hover:bg-white/[0.06] hover:text-[#1D1D1F] dark:hover:text-[#F5F5F7]'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}

          <div className="pt-4 mt-4 border-t border-black/[0.06] dark:border-white/[0.08]">
            <button
              type="button"
              onClick={onOpenSettings}
              className="w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-xs font-semibold text-[#6E6E73] dark:text-[#A1A1A6] hover:bg-black/[0.04] dark:hover:bg-white/[0.06] hover:text-[#1D1D1F] dark:hover:text-[#F5F5F7] transition-colors"
            >
              <Settings className="w-4 h-4 shrink-0" />
              <span className="truncate">{dict.settings}</span>
            </button>
          </div>
        </nav>

        {/* Bottom Account + Compact Language Icon & Theme Row */}
        <div className="p-3 border-t border-black/[0.06] dark:border-white/[0.08] space-y-2.5">
          {/* Account Card with Google Profile Picture */}
          <button
            type="button"
            onClick={onOpenAuth}
            className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl bg-[#F5F5F7] dark:bg-[#1D1D1F] hover:bg-black/[0.06] dark:hover:bg-white/[0.08] border border-black/[0.06] dark:border-white/[0.08] transition-colors text-start"
          >
            <UserAvatar user={user} photoUrlOverride={userPhotoUrl} size="md" />
            <div className="min-w-0 flex-1">
              <div className="text-xs font-bold text-[#1D1D1F] dark:text-[#F5F5F7] truncate">
                {user ? user.displayName || user.email : dict.signIn}
              </div>
              <div className="text-[10px] font-medium text-[#6E6E73] dark:text-[#86868B] flex items-center gap-1 truncate">
                {user?.emailVerified ? (
                  <>
                    <Cloud className="w-3 h-3 text-[#248A3D] dark:text-[#30D158] shrink-0" />
                    <span className="truncate">{syncing ? dict.syncingNow : dict.cloudSynced}</span>
                  </>
                ) : (
                  <span className="truncate">{dict.localOnly}</span>
                )}
              </div>
            </div>
          </button>

          {/* Compact Utility Row: Language Icon Only + Theme Switch */}
          <div className="flex items-center gap-2">
            <LanguageMenu
              lang={lang}
              ariaLabel={dict.changeLanguageLbl}
              placement="up"
              onChangeLanguage={onChangeLanguage}
              buttonClassName="h-9 w-10 rounded-xl bg-[#F5F5F7] dark:bg-[#1D1D1F] hover:bg-black/[0.06] dark:hover:bg-white/[0.08] border border-black/[0.06] dark:border-white/[0.08] text-[#1D1D1F] dark:text-[#F5F5F7] flex items-center justify-center shrink-0 transition-colors"
            />
            <button
              type="button"
              onClick={onToggleTheme}
              className="flex-1 h-9 flex items-center justify-center gap-2 rounded-xl bg-[#F5F5F7] dark:bg-[#1D1D1F] hover:bg-black/[0.06] dark:hover:bg-white/[0.08] border border-black/[0.06] dark:border-white/[0.08] text-xs font-semibold text-[#1D1D1F] dark:text-[#F5F5F7] transition-colors"
            >
              {theme === 'dark' ? (
                <>
                  <Sun className="w-3.5 h-3.5 text-[#FF9F0A]" />
                  <span>{dict.lightMode}</span>
                </>
              ) : (
                <>
                  <Moon className="w-3.5 h-3.5 text-[#0071E3]" />
                  <span>{dict.darkMode}</span>
                </>
              )}
            </button>
          </div>
          {/* In-App PWA Install Prompt (auto-hides when installed) */}
          <PWAInstallButton lang={lang} />

          {/* Subtle Privacy Policy Link */}
          <a
            href="./privacy.html"
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center justify-center gap-1.5 pt-1 text-[11px] font-medium text-[#6E6E73] dark:text-[#86868B] hover:text-[#0071E3] dark:hover:text-[#2997FF] transition-colors"
          >
            <ShieldCheck className="w-3 h-3 shrink-0" />
            <span>
              {lang === 'ar' ? 'سياسة الخصوصية' : lang === 'fr' ? 'Confidentialité' : 'Privacy Policy'}
            </span>
          </a>
        </div>
      </aside>

      {/* Mobile Bottom Navigation */}
      <nav className="lg:hidden fixed bottom-0 inset-x-0 z-40 bg-white/90 dark:bg-[#161617]/95 backdrop-blur-xl border-t border-black/[0.08] dark:border-white/[0.1] px-1.5 py-1.5">
        <div className="grid grid-cols-5 gap-0.5 max-w-lg mx-auto">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectTab(item.id)}
                className={`flex flex-col items-center justify-center gap-1 py-1.5 px-0.5 rounded-xl text-[10px] font-bold transition-colors ${
                  active
                    ? 'text-[#0071E3] dark:text-[#2997FF]'
                    : 'text-[#6E6E73] dark:text-[#86868B]'
                }`}
              >
                <Icon className="w-[18px] h-[18px] shrink-0" />
                <span className="truncate max-w-full">{item.shortLabel}</span>
              </button>
            );
          })}
        </div>
      </nav>
    </>
  );
}
