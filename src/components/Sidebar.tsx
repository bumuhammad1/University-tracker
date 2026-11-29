import {
  CalendarClock,
  Cloud,
  Database,
  FolderOpen,
  GraduationCap,
  LayoutDashboard,
  Moon,
  Network,
  Settings,
  SlidersHorizontal,
  Sun,
  UserCheck,
  UserCircle2,
} from 'lucide-react';
import type { User } from 'firebase/auth';
import { LANGUAGE_OPTIONS, type LocaleDict } from '../locales';
import type { Language, NavTab, ThemeMode, UniversityConfig } from '../types/academic';

interface SidebarProps {
  activeTab: NavTab;
  lang: Language;
  theme: ThemeMode;
  config: UniversityConfig;
  dict: LocaleDict;
  user: User | null;
  syncing: boolean;
  onSelectTab: (tab: NavTab) => void;
  onChangeLanguage: (lang: Language) => void;
  onToggleTheme: () => void;
  onOpenCurriculum: () => void;
  onOpenBackup: () => void;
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
  syncing,
  onSelectTab,
  onChangeLanguage,
  onToggleTheme,
  onOpenCurriculum,
  onOpenBackup,
  onOpenSettings,
  onOpenAuth,
}: SidebarProps) {
  const subtitle = config.universityName.trim()
    ? `${config.universityName}${config.majorName.trim() ? ` · ${config.majorName}` : ''}`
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
  ];

  return (
    <>
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:flex-col lg:w-64 lg:fixed lg:inset-y-0 bg-white/90 dark:bg-[#161617]/95 backdrop-blur-xl border-e border-black/[0.08] dark:border-white/[0.08] z-40">
        {/* Brand */}
        <div className="px-5 py-5 border-b border-black/[0.06] dark:border-white/[0.08]">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-[#1D1D1F] dark:bg-[#F5F5F7] text-white dark:text-[#1D1D1F] flex items-center justify-center shrink-0">
              <GraduationCap className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h1 className="text-sm font-extrabold text-[#1D1D1F] dark:text-[#F5F5F7] truncate tracking-tight">
                {dict.appName}
              </h1>
              <p className="text-[11px] font-medium text-[#6E6E73] dark:text-[#86868B] truncate">
                {subtitle}
              </p>
            </div>
          </div>
        </div>

        {/* Main Navigation */}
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

          <div className="pt-4 mt-4 border-t border-black/[0.06] dark:border-white/[0.08] space-y-1">
            <button
              type="button"
              onClick={onOpenCurriculum}
              className="w-full flex items-center gap-3 px-3.5 py-2 rounded-xl text-xs font-semibold text-[#6E6E73] dark:text-[#A1A1A6] hover:bg-black/[0.04] dark:hover:bg-white/[0.06] hover:text-[#1D1D1F] dark:hover:text-[#F5F5F7] transition-colors"
            >
              <FolderOpen className="w-4 h-4 shrink-0" />
              <span className="truncate">{dict.curriculumLibrary}</span>
            </button>
            <button
              type="button"
              onClick={onOpenBackup}
              className="w-full flex items-center gap-3 px-3.5 py-2 rounded-xl text-xs font-semibold text-[#6E6E73] dark:text-[#A1A1A6] hover:bg-black/[0.04] dark:hover:bg-white/[0.06] hover:text-[#1D1D1F] dark:hover:text-[#F5F5F7] transition-colors"
            >
              <Database className="w-4 h-4 shrink-0" />
              <span className="truncate">{dict.backupExport}</span>
            </button>
            <button
              type="button"
              onClick={onOpenSettings}
              className="w-full flex items-center gap-3 px-3.5 py-2 rounded-xl text-xs font-semibold text-[#6E6E73] dark:text-[#A1A1A6] hover:bg-black/[0.04] dark:hover:bg-white/[0.06] hover:text-[#1D1D1F] dark:hover:text-[#F5F5F7] transition-colors"
            >
              <Settings className="w-4 h-4 shrink-0" />
              <span className="truncate">{dict.settings}</span>
            </button>
          </div>
        </nav>

        {/* Bottom Account + Language + Theme controls */}
        <div className="p-3 border-t border-black/[0.06] dark:border-white/[0.08] space-y-2.5">
          {/* Email Account Card */}
          <button
            type="button"
            onClick={onOpenAuth}
            className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl bg-[#F5F5F7] dark:bg-[#1D1D1F] hover:bg-black/[0.06] dark:hover:bg-white/[0.08] border border-black/[0.06] dark:border-white/[0.08] transition-colors text-start"
          >
            <div className="w-7 h-7 rounded-full bg-[#0071E3]/12 dark:bg-[#2997FF]/15 text-[#0071E3] dark:text-[#2997FF] flex items-center justify-center shrink-0">
              {user ? <UserCheck className="w-3.5 h-3.5" /> : <UserCircle2 className="w-4 h-4" />}
            </div>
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

          {/* Segmented AR | EN | FR Language Switcher */}
          <div className="grid grid-cols-3 gap-1 p-1 rounded-xl bg-[#F5F5F7] dark:bg-[#1D1D1F] border border-black/[0.06] dark:border-white/[0.08]">
            {LANGUAGE_OPTIONS.map((opt) => (
              <button
                key={opt.code}
                type="button"
                onClick={() => onChangeLanguage(opt.code)}
                className={`py-1.5 rounded-lg text-[11px] font-bold transition-all ${
                  lang === opt.code
                    ? 'bg-white dark:bg-[#2C2C2E] text-[#1D1D1F] dark:text-[#F5F5F7] shadow-xs'
                    : 'text-[#6E6E73] dark:text-[#86868B] hover:text-[#1D1D1F] dark:hover:text-[#F5F5F7]'
                }`}
              >
                {opt.short}
              </button>
            ))}
          </div>

          {/* Apple Light / Dark Mode Switch */}
          <button
            type="button"
            onClick={onToggleTheme}
            className="w-full flex items-center justify-center gap-2 py-2 rounded-xl bg-[#F5F5F7] dark:bg-[#1D1D1F] hover:bg-black/[0.06] dark:hover:bg-white/[0.08] border border-black/[0.06] dark:border-white/[0.08] text-xs font-semibold text-[#1D1D1F] dark:text-[#F5F5F7] transition-colors"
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
      </aside>

      {/* Mobile Bottom Navigation */}
      <nav className="lg:hidden fixed bottom-0 inset-x-0 z-40 bg-white/90 dark:bg-[#161617]/95 backdrop-blur-xl border-t border-black/[0.08] dark:border-white/[0.1] px-2 py-1.5">
        <div className="grid grid-cols-4 gap-1 max-w-md mx-auto">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectTab(item.id)}
                className={`flex flex-col items-center justify-center gap-1 py-1.5 rounded-xl text-[11px] font-bold transition-colors ${
                  active
                    ? 'text-[#0071E3] dark:text-[#2997FF]'
                    : 'text-[#6E6E73] dark:text-[#86868B]'
                }`}
              >
                <Icon className="w-5 h-5" />
                <span className="truncate">{item.shortLabel}</span>
              </button>
            );
          })}
        </div>
      </nav>
    </>
  );
}
