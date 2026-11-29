import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Briefcase,
  CheckCircle2,
  FolderOpen,
  KeyRound,
  LockOpen,
  Minus,
  Plus,
  Settings,
  UserCheck,
} from 'lucide-react';
import type { LocaleDict } from '../locales';
import type { AppState, OverallStats } from '../types/academic';
import { calcCourseMetrics, isCourseAvailable, normalizeCodeKey } from '../utils/academicEngine';
import { FreeNumberInput } from './FreeNumberInput';

interface DashboardViewProps {
  state: AppState;
  stats: OverallStats;
  dict: LocaleDict;
  onUpdatePrevCh: (val: number) => void;
  onUpdatePrevGpa: (val: number) => void;
  onOpenCourseDrawer: (code: string) => void;
  onOpenAddActiveCourse: () => void;
  onOpenAddPlanCourse: () => void;
  onOpenSimulator: () => void;
  onOpenPlanAvailable: () => void;
  onOpenSettings: (tab?: 'identity' | 'features' | 'data') => void;
  onOpenCurriculum: () => void;
  onRegisterPlanCourse: (code: string) => void;
  onUpdateAttendance: (code: string, nextValue: number) => void;
  onToggleExcuse: (code: string, checked: boolean) => void;
  onUpdateExcuseNote: (code: string, note: string) => void;
}

export function DashboardView({
  state,
  stats,
  dict,
  onUpdatePrevCh,
  onUpdatePrevGpa,
  onOpenCourseDrawer,
  onOpenAddActiveCourse,
  onOpenAddPlanCourse,
  onOpenSimulator,
  onOpenPlanAvailable,
  onOpenSettings,
  onOpenCurriculum,
  onRegisterPlanCourse,
  onUpdateAttendance,
  onToggleExcuse,
  onUpdateExcuseNote,
}: DashboardViewProps) {
  const isRtl = state.lang === 'ar';
  const ArrowIcon = isRtl ? ArrowLeft : ArrowRight;

  const standing =
    stats.cumGpa >= stats.maxGpa * 0.875
      ? { label: dict.standingHonors, color: 'text-emerald-700 dark:text-emerald-400' }
      : stats.cumGpa >= stats.maxGpa * 0.75
        ? { label: dict.standingVeryGood, color: 'text-[#1E40AF] dark:text-[#60A5FA]' }
        : stats.cumGpa >= stats.maxGpa * 0.5
          ? { label: dict.standingGood, color: 'text-slate-600 dark:text-slate-400' }
          : { label: dict.standingWarning, color: 'text-red-700 dark:text-red-400' };

  const completedKeys = new Set(
    state.plan.filter((p) => p.status === 'completed').map((p) => normalizeCodeKey(p.code))
  );

  const internshipTarget = Math.max(0, Number(state.config.internshipCh) || 0);
  const showInternshipCard = Boolean(state.config.internshipEnabled) && internshipTarget > 0;
  const internPct = Math.min(100, Math.round((stats.completedCh / Math.max(1, internshipTarget)) * 100));
  const internRem = Math.max(0, internshipTarget - stats.completedCh);
  const completedCount = state.plan.filter((p) => p.status === 'completed').length;
  const remainingCount = state.plan.filter((p) => p.status !== 'completed').length;
  const absenceLimit = Number(state.config.absenceLimit) || 25;
  const minSafeAtt = Math.max(0, 100 - absenceLimit);

  const ringRadius = 46;
  const ringCircumference = 2 * Math.PI * ringRadius;
  const ringOffset = ringCircumference * (1 - stats.pct / 100);

  const gateways = [...state.plan]
    .filter((p) => p.isGateway && p.status !== 'completed')
    .sort((a, b) => (b.unlocksCount || 0) - (a.unlocksCount || 0))
    .slice(0, 5);

  const readyCourses = state.plan
    .filter(
      (p) =>
        (p.status === 'remaining' || p.status === 'retake') &&
        isCourseAvailable(p, completedKeys, stats.completedCh, internshipTarget)
    )
    .sort((a, b) => (b.unlocksCount || 0) - (a.unlocksCount || 0))
    .slice(0, 6);

  const needsSetup = !state.config.universityName.trim() && !state.config.majorName.trim();
  const showGettingStarted = state.plan.length === 0 || needsSetup;

  return (
    <div className="space-y-5">
      {/* Getting Started Card: 3 Equal Paths */}
      {showGettingStarted && (
        <section className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-lg px-5 py-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-0.5">
            <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100">
              {dict.welcomeEmptyTitle}
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {dict.welcomeEmptySub}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={onOpenCurriculum}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md bg-[#1B365D] hover:bg-[#132847] dark:bg-[#2563EB] dark:hover:bg-[#3B82F6] text-white text-xs font-semibold transition-colors whitespace-nowrap"
            >
              <FolderOpen className="w-3.5 h-3.5" />
              <span>{dict.startUploadBtn}</span>
            </button>
            <button
              type="button"
              onClick={onOpenAddPlanCourse}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md bg-slate-100 dark:bg-slate-800 hover:bg-slate-200/70 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-800 dark:text-slate-200 transition-colors whitespace-nowrap"
            >
              <Plus className="w-3.5 h-3.5 text-[#1B365D] dark:text-[#60A5FA]" />
              <span>{dict.startManualBtn}</span>
            </button>
            <button
              type="button"
              onClick={() => onOpenSettings('identity')}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md bg-slate-100 dark:bg-slate-800 hover:bg-slate-200/70 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-800 dark:text-slate-200 transition-colors whitespace-nowrap"
            >
              <Settings className="w-3.5 h-3.5" />
              <span>{dict.startSetupUniBtn}</span>
            </button>
          </div>
        </section>
      )}

      {/* Executive KPI Row */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
        {/* GPA Summary Card */}
        <section className="lg:col-span-5 bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-lg overflow-hidden flex flex-col">
          <div className="px-5 py-3 border-b border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/50 flex items-center justify-between gap-2">
            <h3 className="text-xs font-bold text-slate-700 dark:text-slate-300">
              {dict.cumulativeGpa}
            </h3>
            <span className={`text-xs font-bold ${standing.color}`}>{standing.label}</span>
          </div>

          <div className="p-5 flex-1 flex flex-col justify-between gap-5">
            <div className="grid grid-cols-2 divide-x rtl:divide-x-reverse divide-slate-200 dark:divide-slate-800">
              <div className="pe-4">
                <p className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                  {dict.cumulativeGpa}
                </p>
                <div className="mt-1.5 flex items-baseline gap-1.5">
                  <span className="text-4xl font-extrabold tracking-tight text-slate-900 dark:text-slate-100 font-mono tabular-nums">
                    {stats.cumGpa.toFixed(2)}
                  </span>
                  <span className="text-xs font-semibold text-slate-400 font-mono">
                    / {stats.maxGpa.toFixed(2)}
                  </span>
                </div>
              </div>

              <div className="ps-4">
                <p className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                  {dict.semesterGpa}
                </p>
                <div className="mt-1.5 text-3xl font-extrabold text-[#1E40AF] dark:text-[#60A5FA] font-mono tabular-nums">
                  {stats.semGpa.toFixed(2)}
                </div>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 tabular-nums">
                  {stats.semCh} {dict.enrolledChSuffix}
                </p>
              </div>
            </div>

            {/* Inline Previous Cumulative Credits & GPA */}
            <div className="pt-4 border-t border-slate-200 dark:border-slate-800">
              <p className="text-[11px] font-bold text-slate-500 dark:text-slate-400 mb-2.5">
                {dict.prevGpaTitle}
              </p>
              <div className="grid grid-cols-2 gap-3">
                <label className="block">
                  <span className="block text-[11px] font-medium text-slate-500 dark:text-slate-400 mb-1">
                    {dict.prevCh}
                  </span>
                  <FreeNumberInput
                    value={state.prevCh}
                    min={0}
                    max={400}
                    allowEmpty
                    placeholder="0"
                    onChange={onUpdatePrevCh}
                    className="w-full px-3 py-1.5 rounded-md bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm font-bold font-mono text-slate-900 dark:text-slate-100 focus:outline-none focus:border-[#1B365D] dark:focus:border-[#3B82F6]"
                  />
                </label>
                <label className="block">
                  <span className="block text-[11px] font-medium text-slate-500 dark:text-slate-400 mb-1">
                    {dict.prevGpa} (0 - {stats.maxGpa.toFixed(1)})
                  </span>
                  <FreeNumberInput
                    value={state.prevGpa}
                    min={0}
                    max={stats.maxGpa}
                    allowEmpty
                    placeholder="0.00"
                    onChange={onUpdatePrevGpa}
                    className="w-full px-3 py-1.5 rounded-md bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm font-bold font-mono text-slate-900 dark:text-slate-100 focus:outline-none focus:border-[#1B365D] dark:focus:border-[#3B82F6]"
                  />
                </label>
              </div>
            </div>
          </div>
        </section>

        {/* Degree Progress Card */}
        <section className="lg:col-span-4 bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-lg overflow-hidden flex flex-col">
          <div className="px-5 py-3 border-b border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/50 flex items-center justify-between gap-2">
            <h3 className="text-xs font-bold text-slate-700 dark:text-slate-300">
              {dict.completedLabel}
            </h3>
            <span className="text-xs font-bold font-mono tabular-nums text-[#1E40AF] dark:text-[#60A5FA]">
              {stats.pct}%
            </span>
          </div>

          <div className="p-5 flex-1 flex items-center justify-between gap-4">
            <div className="space-y-4 flex-1">
              <div>
                <div className="flex items-baseline gap-1.5">
                  <span className="text-3xl font-extrabold text-slate-900 dark:text-slate-100 font-mono tabular-nums">
                    {stats.completedCh}
                  </span>
                  <span className="text-xs font-semibold text-slate-400 font-mono">
                    / {stats.totalTarget} {dict.chUnit}
                  </span>
                </div>
              </div>

              <div className="space-y-2 pt-3 border-t border-slate-200 dark:border-slate-800">
                <div className="flex items-center justify-between gap-4 text-xs">
                  <span className="text-slate-500 dark:text-slate-400">{dict.statusCurrent}</span>
                  <span className="font-bold font-mono tabular-nums text-[#1E40AF] dark:text-[#60A5FA]">
                    {stats.currentCh} {dict.chShort}
                  </span>
                </div>
                <div className="flex items-center justify-between gap-4 text-xs">
                  <span className="text-slate-500 dark:text-slate-400">{dict.remainingLabel}</span>
                  <span className="font-bold font-mono tabular-nums text-slate-900 dark:text-slate-100">
                    {stats.remainingCh} {dict.chShort}
                  </span>
                </div>
              </div>
            </div>

            <div className="relative w-24 h-24 shrink-0">
              <svg viewBox="0 0 112 112" className="w-full h-full -rotate-90">
                <circle
                  cx="56"
                  cy="56"
                  r={ringRadius}
                  fill="none"
                  strokeWidth="8"
                  className="stroke-slate-200 dark:stroke-slate-800"
                />
                <circle
                  cx="56"
                  cy="56"
                  r={ringRadius}
                  fill="none"
                  strokeWidth="8"
                  strokeLinecap="butt"
                  strokeDasharray={ringCircumference}
                  strokeDashoffset={ringOffset}
                  className="stroke-[#1B365D] dark:stroke-[#3B82F6] transition-all duration-500"
                />
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <span className="text-lg font-extrabold font-mono tabular-nums text-slate-900 dark:text-slate-100">
                  {stats.pct}%
                </span>
              </div>
            </div>
          </div>
        </section>

        {/* Adaptive 3rd Hero Card: Internship Milestone OR Courses Summary */}
        {showInternshipCard ? (
          <section className="lg:col-span-3 bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-lg overflow-hidden flex flex-col">
            <div className="px-5 py-3 border-b border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/50 flex items-center justify-between gap-2">
              <h3 className="text-xs font-bold text-slate-700 dark:text-slate-300">
                {dict.internshipTracker}
              </h3>
              <Briefcase className="w-3.5 h-3.5 text-[#1B365D] dark:text-[#60A5FA]" />
            </div>

            <div className="p-5 flex-1 flex flex-col justify-between">
              <div>
                <div className="flex items-baseline gap-1.5">
                  <span className="text-3xl font-extrabold font-mono tabular-nums text-slate-900 dark:text-slate-100">
                    {internPct}%
                  </span>
                  <span className="text-xs text-slate-400 font-mono tabular-nums">
                    ({stats.completedCh}/{internshipTarget})
                  </span>
                </div>
                <div className="mt-3.5 h-2 rounded-xs bg-slate-200 dark:bg-slate-800 overflow-hidden">
                  <div
                    className={`h-full rounded-xs transition-all duration-500 ${
                      internRem === 0
                        ? 'bg-emerald-700 dark:bg-emerald-500'
                        : 'bg-[#1B365D] dark:bg-[#3B82F6]'
                    }`}
                    style={{ width: `${internPct}%` }}
                  />
                </div>
              </div>

              <div className="mt-4 pt-3 border-t border-slate-200 dark:border-slate-800">
                {internRem === 0 ? (
                  <p className="text-xs font-bold text-emerald-700 dark:text-emerald-400 flex items-center gap-1.5">
                    <CheckCircle2 className="w-4 h-4 shrink-0" />
                    <span>{dict.internshipReady}</span>
                  </p>
                ) : (
                  <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                    <span className="font-bold font-mono tabular-nums text-slate-900 dark:text-slate-100">
                      {internRem}
                    </span>{' '}
                    {dict.internshipRemaining}
                  </p>
                )}
              </div>
            </div>
          </section>
        ) : (
          <section className="lg:col-span-3 bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-lg overflow-hidden flex flex-col">
            <div className="px-5 py-3 border-b border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/50 flex items-center justify-between gap-2">
              <h3 className="text-xs font-bold text-slate-700 dark:text-slate-300">
                {dict.coursesOverviewTitle}
              </h3>
              <CheckCircle2 className="w-3.5 h-3.5 text-[#1B365D] dark:text-[#60A5FA]" />
            </div>

            <div className="p-5 flex-1 flex flex-col justify-between">
              <div className="flex items-baseline gap-1.5">
                <span className="text-3xl font-extrabold font-mono tabular-nums text-slate-900 dark:text-slate-100">
                  {state.plan.length}
                </span>
                <span className="text-xs text-slate-500 dark:text-slate-400">{dict.coursesWord}</span>
              </div>

              <div className="mt-4 pt-3 border-t border-slate-200 dark:border-slate-800 space-y-2 text-xs">
                <div className="flex items-center justify-between">
                  <span className="text-slate-500 dark:text-slate-400">{dict.completedCoursesLbl}</span>
                  <span className="font-bold font-mono tabular-nums text-emerald-700 dark:text-emerald-400">
                    {completedCount}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-slate-500 dark:text-slate-400">{dict.remainingCoursesLbl}</span>
                  <span className="font-bold font-mono tabular-nums text-slate-900 dark:text-slate-100">
                    {remainingCount}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => onOpenSettings('features')}
                  className="pt-1.5 text-[11px] font-semibold text-[#1E40AF] dark:text-[#60A5FA] hover:underline flex items-center gap-1"
                >
                  <Briefcase className="w-3 h-3" />
                  <span>{dict.enableInternshipQuickBtn}</span>
                </button>
              </div>
            </div>
          </section>
        )}
      </div>

      {/* Active Courses Section */}
      <section className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-lg overflow-hidden">
        <div className="px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/50 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100">
              {dict.quickFocusTitle}
            </h2>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
              {dict.quickFocusSub}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onOpenAddActiveCourse}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-[#1B365D] hover:bg-[#132847] dark:bg-[#2563EB] dark:hover:bg-[#3B82F6] text-white text-xs font-semibold transition-colors whitespace-nowrap"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>{dict.addCourse}</span>
            </button>
            <button
              type="button"
              onClick={onOpenSimulator}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-white dark:bg-[#111827] hover:bg-slate-100 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 transition-colors whitespace-nowrap"
            >
              <span>{dict.openFullSim}</span>
              <ArrowIcon className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        <div className="p-5">
          {state.activeCourses.length === 0 ? (
            <div className="py-10 text-center rounded-md bg-slate-50 dark:bg-slate-900/40 border border-dashed border-slate-300 dark:border-slate-700">
              <p className="text-sm font-bold text-slate-900 dark:text-slate-100">
                {dict.noActiveCourses}
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                {dict.noActiveCoursesHint}
              </p>
              <button
                type="button"
                onClick={onOpenAddActiveCourse}
                className="mt-4 inline-flex items-center gap-1.5 px-4 py-2 rounded-md bg-[#1B365D] hover:bg-[#132847] dark:bg-[#2563EB] dark:hover:bg-[#3B82F6] text-white text-xs font-semibold transition-colors"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>{dict.addCourse}</span>
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3.5">
              {state.activeCourses.map((course) => {
                const metrics = calcCourseMetrics(course, state.config.scale);
                const att = Number(course.attendance ?? 100);
                const attRisk = att < minSafeAtt;

                return (
                  <button
                    key={course.code}
                    type="button"
                    onClick={() => onOpenCourseDrawer(course.code)}
                    className="text-start p-4 rounded-md bg-slate-50/70 dark:bg-slate-900/50 hover:bg-white dark:hover:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:border-[#1B365D]/50 dark:hover:border-[#3B82F6]/50 transition-colors group"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <span className="text-[11px] font-bold font-mono text-[#1E40AF] dark:text-[#60A5FA]">
                          {course.code} · {course.ch} {dict.chShort}
                        </span>
                        <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100 truncate mt-0.5">
                          {course.name}
                        </h3>
                      </div>
                      <span className={`text-xl font-extrabold font-mono shrink-0 ${metrics.grade.colorClass}`}>
                        {metrics.grade.letter}
                      </span>
                    </div>

                    <div className="mt-3.5 pt-3 border-t border-slate-200/80 dark:border-slate-800 flex items-center justify-between text-xs">
                      <span className="text-slate-500 dark:text-slate-400 font-mono tabular-nums">
                        {dict.projected}:{' '}
                        <strong className="text-slate-900 dark:text-slate-100">
                          {metrics.projectedTotal}%
                        </strong>
                      </span>
                      <span
                        className={`font-mono font-bold tabular-nums ${
                          attRisk
                            ? 'text-red-700 dark:text-red-400'
                            : 'text-emerald-700 dark:text-emerald-400'
                        }`}
                      >
                        {dict.attendanceLabel}: {att}%
                      </span>
                    </div>

                    <div className="mt-2 h-1.5 rounded-xs bg-slate-200 dark:bg-slate-800 overflow-hidden">
                      <div
                        className="h-full rounded-xs bg-[#1B365D] dark:bg-[#3B82F6] transition-all"
                        style={{ width: `${Math.min(100, metrics.projectedTotal)}%` }}
                      />
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </section>

      {/* Persistent Attendance Monitor */}
      <section className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-lg overflow-hidden">
        <div className="px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/50 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <UserCheck className="w-4 h-4 text-[#1B365D] dark:text-[#60A5FA] shrink-0" />
            <div>
              <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                {dict.attendanceTitle}
              </h2>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                {dict.attendancePolicyPrefix}: <span className="font-mono font-bold">{absenceLimit}%</span> ·{' '}
                {dict.attendanceFloorPrefix}: <span className="font-mono font-bold">{minSafeAtt}%</span>
              </p>
            </div>
          </div>
        </div>

        <div className="px-5 py-3">
          {state.activeCourses.length === 0 ? (
            <p className="text-xs text-slate-500 dark:text-slate-400 py-4">{dict.attendanceEmpty}</p>
          ) : (
            <div className="divide-y divide-slate-200 dark:divide-slate-800">
              {state.activeCourses.map((course) => {
                const att = Math.min(100, Math.max(0, Number(course.attendance ?? 100)));
                const abs = 100 - att;
                const isDanger = att < minSafeAtt;

                return (
                  <div key={course.code} className="py-3.5 space-y-2.5">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-bold font-mono text-[#1E40AF] dark:text-[#60A5FA]">
                            {course.code}
                          </span>
                          <span className="text-sm font-semibold text-slate-900 dark:text-slate-100 truncate">
                            {course.name}
                          </span>
                        </div>
                        <div className="mt-1 flex items-center gap-3 text-xs font-mono tabular-nums">
                          <span
                            className={
                              isDanger
                                ? 'text-red-700 dark:text-red-400 font-bold'
                                : 'text-emerald-700 dark:text-emerald-400 font-bold'
                            }
                          >
                            {dict.attendanceLabel}: {att}%
                          </span>
                          <span className="text-slate-500 dark:text-slate-400">
                            {dict.absenceLabel}: {abs}%
                          </span>
                          {isDanger && (
                            <span className="inline-flex items-center gap-1 text-red-700 dark:text-red-400 font-sans font-bold">
                              <AlertTriangle className="w-3.5 h-3.5" />
                              {dict.attendanceWarning}
                            </span>
                          )}
                        </div>
                      </div>

                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => onUpdateAttendance(course.code, Math.max(0, att - 2))}
                          className="w-8 h-8 rounded-md bg-slate-50 dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-700 flex items-center justify-center text-slate-700 dark:text-slate-200"
                          aria-label="Decrease attendance"
                        >
                          <Minus className="w-3.5 h-3.5" />
                        </button>
                        <FreeNumberInput
                          value={att}
                          min={0}
                          max={100}
                          onChange={(v) => onUpdateAttendance(course.code, Math.round(v))}
                          className="w-16 text-center py-1.5 rounded-md bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs font-bold font-mono text-slate-900 dark:text-slate-100 focus:outline-none focus:border-[#1B365D] dark:focus:border-[#3B82F6]"
                        />
                        <button
                          type="button"
                          onClick={() => onUpdateAttendance(course.code, Math.min(100, att + 2))}
                          className="w-8 h-8 rounded-md bg-slate-50 dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-700 flex items-center justify-center text-slate-700 dark:text-slate-200"
                          aria-label="Increase attendance"
                        >
                          <Plus className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>

                    {(att < 100 || course.pendingExcuse) && (
                      <div className="flex flex-col sm:flex-row sm:items-center gap-2.5">
                        <label className="inline-flex items-center gap-2 text-xs text-slate-600 dark:text-slate-400 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={Boolean(course.pendingExcuse)}
                            onChange={(e) => onToggleExcuse(course.code, e.target.checked)}
                            className="rounded-xs accent-[#1B365D] dark:accent-[#2563EB]"
                          />
                          <span>{dict.excuseFlagLabel}</span>
                        </label>
                        {course.pendingExcuse && (
                          <input
                            type="text"
                            value={course.excuseNote || ''}
                            onChange={(e) => onUpdateExcuseNote(course.code, e.target.value)}
                            placeholder={dict.excuseNotePlaceholder}
                            className="flex-1 px-3 py-1.5 rounded-md bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-slate-100 focus:outline-none focus:border-[#1B365D] dark:focus:border-[#3B82F6]"
                          />
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </section>

      {/* Bottom 2-Column Insights: Ready Next + Gateways */}
      {state.plan.length > 0 && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 items-stretch">
          {/* Ready for Next Registration */}
          <section className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-lg overflow-hidden flex flex-col">
            <div className="px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/50 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <LockOpen className="w-4 h-4 text-emerald-700 dark:text-emerald-400 shrink-0" />
                <div>
                  <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                    {dict.readyNextTitle}
                  </h2>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">
                    {dict.readyNextSub}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={onOpenPlanAvailable}
                className="text-xs font-semibold text-[#1E40AF] dark:text-[#60A5FA] hover:underline whitespace-nowrap"
              >
                {dict.viewAll}
              </button>
            </div>

            <div className="px-5 py-3 flex-1">
              {readyCourses.length === 0 ? (
                <p className="text-xs text-slate-500 dark:text-slate-400 py-4">{dict.noReadyCourses}</p>
              ) : (
                <div className="divide-y divide-slate-200 dark:divide-slate-800">
                  {readyCourses.map((c) => (
                    <div key={c.code} className="py-3 flex items-center justify-between gap-3">
                      <div className="min-w-0">
                        <span className="text-[11px] font-bold font-mono text-[#1E40AF] dark:text-[#60A5FA]">
                          {c.code} · {c.ch} {dict.chShort}
                        </span>
                        <p className="text-xs font-semibold text-slate-900 dark:text-slate-100 truncate">
                          {c.name}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => onRegisterPlanCourse(c.code)}
                        className="shrink-0 px-2.5 py-1.5 rounded-md bg-[#1B365D]/10 dark:bg-[#2563EB]/15 hover:bg-[#1B365D] dark:hover:bg-[#2563EB] hover:text-white text-[#1B365D] dark:text-[#60A5FA] text-[11px] font-semibold transition-colors whitespace-nowrap"
                      >
                        + {dict.statusCurrent}
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </section>

          {/* Gateway Courses */}
          <section className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-lg overflow-hidden flex flex-col">
            <div className="px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/50 flex items-center gap-2">
              <KeyRound className="w-4 h-4 text-amber-700 dark:text-amber-400 shrink-0" />
              <div>
                <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                  {dict.gatewayTitle}
                </h2>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">{dict.gatewaySub}</p>
              </div>
            </div>

            <div className="px-5 py-3 flex-1">
              {gateways.length === 0 ? (
                <p className="text-xs text-slate-500 dark:text-slate-400 py-4">{dict.noGateways}</p>
              ) : (
                <div className="divide-y divide-slate-200 dark:divide-slate-800">
                  {gateways.map((g) => (
                    <div key={g.code} className="py-3 flex items-center justify-between gap-3">
                      <div className="min-w-0">
                        <span className="text-[11px] font-bold font-mono text-amber-700 dark:text-amber-400">
                          {g.code}
                        </span>
                        <p className="text-xs font-semibold text-slate-900 dark:text-slate-100 truncate">
                          {g.name}
                        </p>
                      </div>
                      <span className="shrink-0 text-xs font-semibold font-mono tabular-nums text-slate-500 dark:text-slate-400">
                        {dict.unlocksLabel} {g.unlocksCount} {dict.coursesWord}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </section>
        </div>
      )}
    </div>
  );
}
