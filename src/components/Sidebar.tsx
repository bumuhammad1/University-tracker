import {
  BookOpen,
  CalendarClock,
  FolderOpen,
  GraduationCap,
  Languages,
  LayoutDashboard,
  Moon,
  Network,
  Settings,
  SlidersHorizontal,
  Sun,
} from 'lucide-react';
import type { I18nDict } from '../data/i18n';
import type { Language, NavTab, ThemeMode, UniversityConfig } from '../types/academic';

interface SidebarProps {
  activeTab: NavTab;
  lang: Language;
  theme: ThemeMode;
  config: UniversityConfig;
  dict: I18nDict;
  onSelectTab: (tab: NavTab) => void;
  onToggleLanguage: () => void;
  onToggleTheme: () => void;
  onOpenCurriculum: () => void;
  onOpenAcademicRecord: () => void;
  onOpenSettings: () => void;
}

export function Sidebar({
  activeTab,
  lang,
  theme,
  config,
  dict,
  onSelectTab,
  onToggleLanguage,
  onToggleTheme,
  onOpenCurriculum,
  onOpenAcademicRecord,
  onOpenSettings,
}: SidebarProps) {
  const isAr = lang === 'ar';
  const uniName = isAr ? config.uniNameAr : config.uniNameEn;
  const majorName = isAr ? config.majorNameAr : config.majorNameEn;

  const navItems: { id: NavTab; label: string; shortLabel: string; icon: typeof LayoutDashboard }[] = [
    { id: 'dashboard', label: dict.navDashboard, shortLabel: dict.navShortDash, icon: LayoutDashboard },
    { id: 'simulator', label: dict.navSimulator, shortLabel: dict.navShortSim, icon: SlidersHorizontal },
    { id: 'plan', label: dict.navPlan, shortLabel: dict.navShortPlan, icon: Network },
    { id: 'planner', label: dict.navPlanner, shortLabel: dict.navShortPlanner, icon: CalendarClock },
  ];

  return (
    <>
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:flex-col lg:w-64 lg:fixed lg:inset-y-0 bg-white dark:bg-[#10141C] border-e border-slate-200 dark:border-white/[0.07] z-40">
        {/* Brand */}
        <div className="px-5 py-5 border-b border-slate-200/80 dark:border-white/[0.07]">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-amber-500 text-slate-950 flex items-center justify-center shrink-0">
              <GraduationCap className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h1 className="font-extrabold text-base text-slate-900 dark:text-slate-100 truncate">
                {dict.appName}
              </h1>
              <p className="text-xs text-slate-500 dark:text-slate-400 truncate mt-0.5">
                {uniName} · {majorName}
              </p>
            </div>
          </div>
        </div>

        {/* Primary Navigation */}
        <nav className="flex-1 px-3 py-5 space-y-1 overflow-y-auto" aria-label="Primary Navigation">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectTab(item.id)}
                className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-semibold transition-colors whitespace-nowrap ${
                  isActive
                    ? 'bg-amber-500/12 text-amber-700 dark:text-amber-400 font-bold'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-white/[0.04]'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}

          <div className="pt-4 mt-4 border-t border-slate-200/80 dark:border-white/[0.07] space-y-1">
            <button
              type="button"
              onClick={onOpenCurriculum}
              className="w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-white/[0.04] transition-colors whitespace-nowrap"
            >
              <BookOpen className="w-4 h-4 shrink-0" />
              <span className="truncate">{dict.curriculumLibrary}</span>
            </button>
            <button
              type="button"
              onClick={onOpenAcademicRecord}
              className="w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-white/[0.04] transition-colors whitespace-nowrap"
            >
              <FolderOpen className="w-4 h-4 shrink-0" />
              <span className="truncate">{dict.academicRecord}</span>
            </button>
          </div>
        </nav>

        {/* Bottom Preferences */}
        <div className="p-3 border-t border-slate-200/80 dark:border-white/[0.07] space-y-2">
          <div className="grid grid-cols-3 gap-1.5">
            <button
              type="button"
              onClick={onToggleTheme}
              title={theme === 'dark' ? dict.lightMode : dict.darkMode}
              className="flex items-center justify-center py-2.5 px-2 rounded-xl bg-slate-100 dark:bg-white/[0.05] hover:bg-slate-200/80 dark:hover:bg-white/[0.09] text-slate-700 dark:text-slate-300 transition-colors"
            >
              {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>
            <button
              type="button"
              onClick={onToggleLanguage}
              className="flex items-center justify-center gap-1 py-2.5 px-2 rounded-xl bg-slate-100 dark:bg-white/[0.05] hover:bg-slate-200/80 dark:hover:bg-white/[0.09] text-xs font-bold text-slate-700 dark:text-slate-200 transition-colors whitespace-nowrap"
            >
              <Languages className="w-3.5 h-3.5" />
              <span>{dict.switchLang}</span>
            </button>
            <button
              type="button"
              onClick={onOpenSettings}
              title={dict.settings}
              className="flex items-center justify-center py-2.5 px-2 rounded-xl bg-slate-100 dark:bg-white/[0.05] hover:bg-slate-200/80 dark:hover:bg-white/[0.09] text-slate-700 dark:text-slate-300 transition-colors"
            >
              <Settings className="w-4 h-4" />
            </button>
          </div>
        </div>
      </aside>

      {/* Mobile Compact Bottom Navigation (<= 60px height) */}
      <nav
        className="lg:hidden fixed bottom-0 inset-x-0 z-40 bg-white/95 dark:bg-[#10141C]/95 backdrop-blur-md border-t border-slate-200 dark:border-white/[0.08] px-2 py-1.5"
        aria-label="Mobile Navigation"
      >
        <div className="grid grid-cols-4 gap-1 max-w-md mx-auto">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectTab(item.id)}
                className={`flex flex-col items-center justify-center py-1.5 rounded-xl transition-colors min-h-[44px] ${
                  isActive
                    ? 'text-amber-600 dark:text-amber-400 bg-amber-500/10 font-bold'
                    : 'text-slate-500 dark:text-slate-400'
                }`}
              >
                <Icon className="w-4 h-4 mb-0.5" />
                <span className="text-[11px] leading-tight whitespace-nowrap">{item.shortLabel}</span>
              </button>
            );
          })}
        </div>
      </nav>
    </>
  );
}
