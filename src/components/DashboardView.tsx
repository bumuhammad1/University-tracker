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
      ? { label: dict.standingHonors, color: 'text-[#248A3D] dark:text-[#30D158]' }
      : stats.cumGpa >= stats.maxGpa * 0.75
        ? { label: dict.standingVeryGood, color: 'text-[#0071E3] dark:text-[#2997FF]' }
        : stats.cumGpa >= stats.maxGpa * 0.5
          ? { label: dict.standingGood, color: 'text-[#6E6E73] dark:text-[#A1A1A6]' }
          : { label: dict.standingWarning, color: 'text-[#D70015] dark:text-[#FF453A]' };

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
    <div className="space-y-6">
      {/* Getting Started Card: 3 Equal Paths (Upload PDF/CSV, Manual Entry, University & Logo Setup) */}
      {showGettingStarted && (
        <section className="bg-white dark:bg-[#161617] border border-black/[0.08] dark:border-white/[0.1] rounded-2xl p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1">
            <h2 className="text-sm font-extrabold text-[#1D1D1F] dark:text-[#F5F5F7]">
              {dict.welcomeEmptyTitle}
            </h2>
            <p className="text-xs text-[#6E6E73] dark:text-[#86868B]">
              {dict.welcomeEmptySub}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={onOpenCurriculum}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#0071E3] hover:bg-[#0077ED] text-white text-xs font-bold transition-colors"
            >
              <FolderOpen className="w-3.5 h-3.5" />
              <span>{dict.startUploadBtn}</span>
            </button>
            <button
              type="button"
              onClick={onOpenAddPlanCourse}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#F5F5F7] dark:bg-[#1D1D1F] hover:bg-black/[0.06] dark:hover:bg-white/[0.08] border border-black/[0.08] dark:border-white/[0.1] text-xs font-bold text-[#1D1D1F] dark:text-[#F5F5F7] transition-colors"
            >
              <Plus className="w-3.5 h-3.5 text-[#0071E3] dark:text-[#2997FF]" />
              <span>{dict.startManualBtn}</span>
            </button>
            <button
              type="button"
              onClick={() => onOpenSettings('identity')}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#F5F5F7] dark:bg-[#1D1D1F] hover:bg-black/[0.06] dark:hover:bg-white/[0.08] border border-black/[0.08] dark:border-white/[0.1] text-xs font-bold text-[#1D1D1F] dark:text-[#F5F5F7] transition-colors"
            >
              <Settings className="w-3.5 h-3.5" />
              <span>{dict.startSetupUniBtn}</span>
            </button>
          </div>
        </section>
      )}

      {/* Hero KPI Row */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* GPA Hero Card */}
        <section className="lg:col-span-5 bg-white dark:bg-[#161617] border border-black/[0.08] dark:border-white/[0.1] rounded-2xl p-6 flex flex-col justify-between">
          <div className="flex items-start justify-between gap-4">
            <div>
              <p className="text-xs font-semibold text-[#6E6E73] dark:text-[#86868B]">
                {dict.cumulativeGpa}
              </p>
              <div className="mt-2 flex items-baseline gap-2">
                <span className="text-5xl font-black tracking-tight text-[#1D1D1F] dark:text-[#F5F5F7] font-mono tabular-nums">
                  {stats.cumGpa.toFixed(2)}
                </span>
                <span className="text-sm font-semibold text-[#86868B] font-mono">
                  / {stats.maxGpa.toFixed(2)}
                </span>
              </div>
              <p className={`mt-2 text-xs font-bold ${standing.color}`}>{standing.label}</p>
            </div>

            <div className="text-end">
              <p className="text-[11px] font-semibold text-[#6E6E73] dark:text-[#86868B]">
                {dict.semesterGpa}
              </p>
              <div className="mt-1 text-2xl font-extrabold text-[#0071E3] dark:text-[#2997FF] font-mono tabular-nums">
                {stats.semGpa.toFixed(2)}
              </div>
              <p className="text-[11px] text-[#86868B] mt-0.5 tabular-nums">
                {stats.semCh} {dict.enrolledChSuffix}
              </p>
            </div>
          </div>

          {/* Inline Previous Cumulative Credits & GPA (Free typing!) */}
          <div className="mt-6 pt-4 border-t border-black/[0.06] dark:border-white/[0.08]">
            <p className="text-[11px] font-bold text-[#6E6E73] dark:text-[#86868B] mb-2.5">
              {dict.prevGpaTitle}
            </p>
            <div className="grid grid-cols-2 gap-3">
              <label className="block">
                <span className="block text-[11px] font-medium text-[#6E6E73] dark:text-[#86868B] mb-1">
                  {dict.prevCh}
                </span>
                <FreeNumberInput
                  value={state.prevCh}
                  min={0}
                  max={400}
                  allowEmpty
                  placeholder="0"
                  onChange={onUpdatePrevCh}
                  className="w-full px-3 py-2 rounded-xl bg-[#F5F5F7] dark:bg-[#1D1D1F] border border-black/[0.08] dark:border-white/[0.1] text-sm font-bold font-mono text-[#1D1D1F] dark:text-[#F5F5F7] focus:outline-none focus:border-[#0071E3] dark:focus:border-[#2997FF]"
                />
              </label>
              <label className="block">
                <span className="block text-[11px] font-medium text-[#6E6E73] dark:text-[#86868B] mb-1">
                  {dict.prevGpa} (0 - {stats.maxGpa.toFixed(1)})
                </span>
                <FreeNumberInput
                  value={state.prevGpa}
                  min={0}
                  max={stats.maxGpa}
                  allowEmpty
                  placeholder="0.00"
                  onChange={onUpdatePrevGpa}
                  className="w-full px-3 py-2 rounded-xl bg-[#F5F5F7] dark:bg-[#1D1D1F] border border-black/[0.08] dark:border-white/[0.1] text-sm font-bold font-mono text-[#1D1D1F] dark:text-[#F5F5F7] focus:outline-none focus:border-[#0071E3] dark:focus:border-[#2997FF]"
                />
              </label>
            </div>
          </div>
        </section>

        {/* Degree Progress Ring Card */}
        <section className="lg:col-span-4 bg-white dark:bg-[#161617] border border-black/[0.08] dark:border-white/[0.1] rounded-2xl p-6 flex items-center justify-between gap-4">
          <div className="space-y-3">
            <div>
              <p className="text-xs font-semibold text-[#6E6E73] dark:text-[#86868B]">
                {dict.completedLabel}
              </p>
              <div className="mt-1 flex items-baseline gap-1.5">
                <span className="text-3xl font-black text-[#1D1D1F] dark:text-[#F5F5F7] font-mono tabular-nums">
                  {stats.completedCh}
                </span>
                <span className="text-xs font-semibold text-[#86868B] font-mono">
                  / {stats.totalTarget} {dict.chUnit}
                </span>
              </div>
            </div>

            <div className="space-y-1.5 pt-2 border-t border-black/[0.06] dark:border-white/[0.08]">
              <div className="flex items-center justify-between gap-4 text-xs">
                <span className="text-[#6E6E73] dark:text-[#86868B]">{dict.statusCurrent}</span>
                <span className="font-bold font-mono text-[#0071E3] dark:text-[#2997FF]">
                  {stats.currentCh} {dict.chShort}
                </span>
              </div>
              <div className="flex items-center justify-between gap-4 text-xs">
                <span className="text-[#6E6E73] dark:text-[#86868B]">{dict.remainingLabel}</span>
                <span className="font-bold font-mono text-[#1D1D1F] dark:text-[#F5F5F7]">
                  {stats.remainingCh} {dict.chShort}
                </span>
              </div>
            </div>
          </div>

          <div className="relative w-28 h-28 shrink-0">
            <svg viewBox="0 0 112 112" className="w-full h-full -rotate-90">
              <circle
                cx="56"
                cy="56"
                r={ringRadius}
                fill="none"
                strokeWidth="9"
                className="stroke-black/[0.06] dark:stroke-white/[0.08]"
              />
              <circle
                cx="56"
                cy="56"
                r={ringRadius}
                fill="none"
                strokeWidth="9"
                strokeLinecap="round"
                strokeDasharray={ringCircumference}
                strokeDashoffset={ringOffset}
                className="stroke-[#0071E3] dark:stroke-[#2997FF] transition-all duration-500"
              />
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center">
              <span className="text-xl font-black font-mono text-[#1D1D1F] dark:text-[#F5F5F7]">
                {stats.pct}%
              </span>
            </div>
          </div>
        </section>

        {/* Adaptive 3rd Hero Card: Internship Milestone (when applicable) OR Universal Courses Summary */}
        {showInternshipCard ? (
          <section className="lg:col-span-3 bg-white dark:bg-[#161617] border border-black/[0.08] dark:border-white/[0.1] rounded-2xl p-6 flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between">
                <p className="text-xs font-semibold text-[#6E6E73] dark:text-[#86868B]">
                  {dict.internshipTracker}
                </p>
                <Briefcase className="w-4 h-4 text-[#0071E3] dark:text-[#2997FF]" />
              </div>
              <div className="mt-3 flex items-baseline gap-1.5">
                <span className="text-2xl font-black font-mono text-[#1D1D1F] dark:text-[#F5F5F7]">
                  {internPct}%
                </span>
                <span className="text-xs text-[#86868B] font-mono">
                  ({stats.completedCh}/{internshipTarget})
                </span>
              </div>
              <div className="mt-3 h-2 rounded-full bg-black/[0.06] dark:bg-white/[0.08] overflow-hidden">
                <div
                  className={`h-full rounded-full transition-all duration-500 ${
                    internRem === 0
                      ? 'bg-[#248A3D] dark:bg-[#30D158]'
                      : 'bg-[#0071E3] dark:bg-[#2997FF]'
                  }`}
                  style={{ width: `${internPct}%` }}
                />
              </div>
            </div>

            <div className="mt-4 pt-3 border-t border-black/[0.06] dark:border-white/[0.08]">
              {internRem === 0 ? (
                <p className="text-xs font-bold text-[#248A3D] dark:text-[#30D158] flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                  <span>{dict.internshipReady}</span>
                </p>
              ) : (
                <p className="text-xs font-medium text-[#6E6E73] dark:text-[#86868B]">
                  <span className="font-bold font-mono text-[#1D1D1F] dark:text-[#F5F5F7]">
                    {internRem}
                  </span>{' '}
                  {dict.internshipRemaining}
                </p>
              )}
            </div>
          </section>
        ) : (
          <section className="lg:col-span-3 bg-white dark:bg-[#161617] border border-black/[0.08] dark:border-white/[0.1] rounded-2xl p-6 flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between">
                <p className="text-xs font-semibold text-[#6E6E73] dark:text-[#86868B]">
                  {dict.coursesOverviewTitle}
                </p>
                <CheckCircle2 className="w-4 h-4 text-[#0071E3] dark:text-[#2997FF]" />
              </div>
              <div className="mt-3 flex items-baseline gap-1.5">
                <span className="text-3xl font-black font-mono text-[#1D1D1F] dark:text-[#F5F5F7]">
                  {state.plan.length}
                </span>
                <span className="text-xs text-[#86868B]">{dict.coursesWord}</span>
              </div>
            </div>

            <div className="mt-4 pt-3 border-t border-black/[0.06] dark:border-white/[0.08] space-y-1.5 text-xs">
              <div className="flex items-center justify-between">
                <span className="text-[#6E6E73] dark:text-[#86868B]">{dict.completedCoursesLbl}</span>
                <span className="font-bold font-mono text-[#248A3D] dark:text-[#30D158]">
                  {completedCount}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-[#6E6E73] dark:text-[#86868B]">{dict.remainingCoursesLbl}</span>
                <span className="font-bold font-mono text-[#1D1D1F] dark:text-[#F5F5F7]">
                  {remainingCount}
                </span>
              </div>
              <button
                type="button"
                onClick={() => onOpenSettings('features')}
                className="pt-1.5 text-[11px] font-bold text-[#0071E3] dark:text-[#2997FF] hover:underline flex items-center gap-1"
              >
                <Briefcase className="w-3 h-3" />
                <span>{dict.enableInternshipQuickBtn}</span>
              </button>
            </div>
          </section>
        )}
      </div>

      {/* Active Courses Section */}
      <section className="bg-white dark:bg-[#161617] border border-black/[0.08] dark:border-white/[0.1] rounded-2xl p-6">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
          <div>
            <h2 className="text-base font-extrabold text-[#1D1D1F] dark:text-[#F5F5F7]">
              {dict.quickFocusTitle}
            </h2>
            <p className="text-xs text-[#6E6E73] dark:text-[#86868B] mt-0.5">
              {dict.quickFocusSub}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onOpenAddActiveCourse}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#0071E3] hover:bg-[#0077ED] text-white text-xs font-bold transition-colors"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>{dict.addCourse}</span>
            </button>
            <button
              type="button"
              onClick={onOpenSimulator}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#F5F5F7] dark:bg-[#1D1D1F] hover:bg-black/[0.06] dark:hover:bg-white/[0.08] border border-black/[0.08] dark:border-white/[0.1] text-xs font-bold text-[#1D1D1F] dark:text-[#F5F5F7] transition-colors"
            >
              <span>{dict.openFullSim}</span>
              <ArrowIcon className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {state.activeCourses.length === 0 ? (
          <div className="py-10 text-center rounded-2xl bg-[#F5F5F7] dark:bg-[#1D1D1F] border border-dashed border-black/[0.12] dark:border-white/[0.14]">
            <p className="text-sm font-bold text-[#1D1D1F] dark:text-[#F5F5F7]">
              {dict.noActiveCourses}
            </p>
            <p className="text-xs text-[#6E6E73] dark:text-[#86868B] mt-1">
              {dict.noActiveCoursesHint}
            </p>
            <button
              type="button"
              onClick={onOpenAddActiveCourse}
              className="mt-4 inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#0071E3] hover:bg-[#0077ED] text-white text-xs font-bold transition-colors"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>{dict.addCourse}</span>
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {state.activeCourses.map((course) => {
              const metrics = calcCourseMetrics(course, state.config.scale);
              const att = Number(course.attendance ?? 100);
              const attRisk = att < minSafeAtt;

              return (
                <button
                  key={course.code}
                  type="button"
                  onClick={() => onOpenCourseDrawer(course.code)}
                  className="text-start p-4 rounded-2xl bg-[#F5F5F7]/80 dark:bg-[#1D1D1F] hover:bg-[#F5F5F7] dark:hover:bg-[#242426] border border-black/[0.06] dark:border-white/[0.08] hover:border-[#0071E3]/40 dark:hover:border-[#2997FF]/40 transition-all group"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <span className="text-[11px] font-bold font-mono text-[#0071E3] dark:text-[#2997FF]">
                        {course.code} · {course.ch} {dict.chShort}
                      </span>
                      <h3 className="text-sm font-bold text-[#1D1D1F] dark:text-[#F5F5F7] truncate mt-0.5">
                        {course.name}
                      </h3>
                    </div>
                    <span className={`text-xl font-black font-mono shrink-0 ${metrics.grade.colorClass}`}>
                      {metrics.grade.letter}
                    </span>
                  </div>

                  <div className="mt-4 flex items-center justify-between text-xs">
                    <span className="text-[#6E6E73] dark:text-[#86868B] font-mono tabular-nums">
                      {dict.projected}: <strong className="text-[#1D1D1F] dark:text-[#F5F5F7]">{metrics.projectedTotal}%</strong>
                    </span>
                    <span
                      className={`font-mono font-bold tabular-nums ${
                        attRisk
                          ? 'text-[#D70015] dark:text-[#FF453A]'
                          : 'text-[#248A3D] dark:text-[#30D158]'
                      }`}
                    >
                      {dict.attendanceLabel}: {att}%
                    </span>
                  </div>

                  <div className="mt-2 h-1.5 rounded-full bg-black/[0.06] dark:bg-white/[0.08] overflow-hidden">
                    <div
                      className="h-full rounded-full bg-[#0071E3] dark:bg-[#2997FF] transition-all"
                      style={{ width: `${Math.min(100, metrics.projectedTotal)}%` }}
                    />
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </section>

      {/* Persistent Attendance Monitor */}
      <section className="bg-white dark:bg-[#161617] border border-black/[0.08] dark:border-white/[0.1] rounded-2xl p-6">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
          <div className="flex items-center gap-2.5">
            <UserCheck className="w-5 h-5 text-[#0071E3] dark:text-[#2997FF]" />
            <div>
              <h2 className="text-base font-extrabold text-[#1D1D1F] dark:text-[#F5F5F7]">
                {dict.attendanceTitle}
              </h2>
              <p className="text-xs text-[#6E6E73] dark:text-[#86868B]">
                {dict.attendancePolicyPrefix}: <span className="font-mono font-bold">{absenceLimit}%</span> ·{' '}
                {dict.attendanceFloorPrefix}: <span className="font-mono font-bold">{minSafeAtt}%</span>
              </p>
            </div>
          </div>
        </div>

        {state.activeCourses.length === 0 ? (
          <p className="text-xs text-[#6E6E73] dark:text-[#86868B] py-4">{dict.attendanceEmpty}</p>
        ) : (
          <div className="divide-y divide-black/[0.06] dark:divide-white/[0.08]">
            {state.activeCourses.map((course) => {
              const att = Math.min(100, Math.max(0, Number(course.attendance ?? 100)));
              const abs = 100 - att;
              const isDanger = att < minSafeAtt;

              return (
                <div key={course.code} className="py-4 first:pt-1 last:pb-1 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-bold font-mono text-[#0071E3] dark:text-[#2997FF]">
                          {course.code}
                        </span>
                        <span className="text-sm font-bold text-[#1D1D1F] dark:text-[#F5F5F7] truncate">
                          {course.name}
                        </span>
                      </div>
                      <div className="mt-1 flex items-center gap-3 text-xs font-mono">
                        <span
                          className={
                            isDanger
                              ? 'text-[#D70015] dark:text-[#FF453A] font-bold'
                              : 'text-[#248A3D] dark:text-[#30D158] font-bold'
                          }
                        >
                          {dict.attendanceLabel}: {att}%
                        </span>
                        <span className="text-[#6E6E73] dark:text-[#86868B]">
                          {dict.absenceLabel}: {abs}%
                        </span>
                        {isDanger && (
                          <span className="inline-flex items-center gap-1 text-[#D70015] dark:text-[#FF453A] font-sans font-bold">
                            <AlertTriangle className="w-3.5 h-3.5" />
                            {dict.attendanceWarning}
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => onUpdateAttendance(course.code, Math.max(0, att - 2))}
                        className="w-8 h-8 rounded-lg bg-[#F5F5F7] dark:bg-[#1D1D1F] hover:bg-black/[0.06] dark:hover:bg-white/[0.1] border border-black/[0.08] dark:border-white/[0.1] flex items-center justify-center text-[#1D1D1F] dark:text-[#F5F5F7]"
                        aria-label="Decrease attendance"
                      >
                        <Minus className="w-3.5 h-3.5" />
                      </button>
                      <FreeNumberInput
                        value={att}
                        min={0}
                        max={100}
                        onChange={(v) => onUpdateAttendance(course.code, Math.round(v))}
                        className="w-16 text-center py-1.5 rounded-lg bg-[#F5F5F7] dark:bg-[#1D1D1F] border border-black/[0.08] dark:border-white/[0.1] text-xs font-bold font-mono text-[#1D1D1F] dark:text-[#F5F5F7] focus:outline-none focus:border-[#0071E3]"
                      />
                      <button
                        type="button"
                        onClick={() => onUpdateAttendance(course.code, Math.min(100, att + 2))}
                        className="w-8 h-8 rounded-lg bg-[#F5F5F7] dark:bg-[#1D1D1F] hover:bg-black/[0.06] dark:hover:bg-white/[0.1] border border-black/[0.08] dark:border-white/[0.1] flex items-center justify-center text-[#1D1D1F] dark:text-[#F5F5F7]"
                        aria-label="Increase attendance"
                      >
                        <Plus className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  {(att < 100 || course.pendingExcuse) && (
                    <div className="flex flex-col sm:flex-row sm:items-center gap-2.5">
                      <label className="inline-flex items-center gap-2 text-xs text-[#6E6E73] dark:text-[#86868B] cursor-pointer">
                        <input
                          type="checkbox"
                          checked={Boolean(course.pendingExcuse)}
                          onChange={(e) => onToggleExcuse(course.code, e.target.checked)}
                          className="rounded accent-[#0071E3]"
                        />
                        <span>{dict.excuseFlagLabel}</span>
                      </label>
                      {course.pendingExcuse && (
                        <input
                          type="text"
                          value={course.excuseNote || ''}
                          onChange={(e) => onUpdateExcuseNote(course.code, e.target.value)}
                          placeholder={dict.excuseNotePlaceholder}
                          className="flex-1 px-3 py-1.5 rounded-lg bg-[#F5F5F7] dark:bg-[#1D1D1F] border border-black/[0.08] dark:border-white/[0.1] text-xs text-[#1D1D1F] dark:text-[#F5F5F7] focus:outline-none focus:border-[#0071E3]"
                        />
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Bottom 2-Column Insights: Ready Next + Gateways (shown once plan has courses) */}
      {state.plan.length > 0 && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* Ready for Next Registration */}
        <section className="bg-white dark:bg-[#161617] border border-black/[0.08] dark:border-white/[0.1] rounded-2xl p-6">
          <div className="flex items-center justify-between gap-2 mb-4">
            <div className="flex items-center gap-2">
              <LockOpen className="w-4 h-4 text-[#248A3D] dark:text-[#30D158]" />
              <div>
                <h2 className="text-sm font-extrabold text-[#1D1D1F] dark:text-[#F5F5F7]">
                  {dict.readyNextTitle}
                </h2>
                <p className="text-[11px] text-[#6E6E73] dark:text-[#86868B]">
                  {dict.readyNextSub}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={onOpenPlanAvailable}
              className="text-xs font-bold text-[#0071E3] dark:text-[#2997FF] hover:underline"
            >
              {dict.viewAll}
            </button>
          </div>

          {readyCourses.length === 0 ? (
            <p className="text-xs text-[#6E6E73] dark:text-[#86868B] py-4">{dict.noReadyCourses}</p>
          ) : (
            <div className="divide-y divide-black/[0.06] dark:divide-white/[0.08]">
              {readyCourses.map((c) => (
                <div key={c.code} className="py-3 first:pt-1 last:pb-1 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <span className="text-[11px] font-bold font-mono text-[#0071E3] dark:text-[#2997FF]">
                      {c.code} · {c.ch} {dict.chShort}
                    </span>
                    <p className="text-xs font-semibold text-[#1D1D1F] dark:text-[#F5F5F7] truncate">
                      {c.name}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => onRegisterPlanCourse(c.code)}
                    className="shrink-0 px-3 py-1.5 rounded-lg bg-[#0071E3]/10 dark:bg-[#2997FF]/15 hover:bg-[#0071E3] hover:text-white text-[#0071E3] dark:text-[#2997FF] text-[11px] font-bold transition-colors"
                  >
                    + {dict.statusCurrent}
                  </button>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Gateway Courses */}
        <section className="bg-white dark:bg-[#161617] border border-black/[0.08] dark:border-white/[0.1] rounded-2xl p-6">
          <div className="flex items-center gap-2 mb-4">
            <KeyRound className="w-4 h-4 text-[#B25000] dark:text-[#FF9F0A]" />
            <div>
              <h2 className="text-sm font-extrabold text-[#1D1D1F] dark:text-[#F5F5F7]">
                {dict.gatewayTitle}
              </h2>
              <p className="text-[11px] text-[#6E6E73] dark:text-[#86868B]">{dict.gatewaySub}</p>
            </div>
          </div>

          {gateways.length === 0 ? (
            <p className="text-xs text-[#6E6E73] dark:text-[#86868B] py-4">{dict.noGateways}</p>
          ) : (
            <div className="divide-y divide-black/[0.06] dark:divide-white/[0.08]">
              {gateways.map((g) => (
                <div key={g.code} className="py-3 first:pt-1 last:pb-1 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <span className="text-[11px] font-bold font-mono text-[#B25000] dark:text-[#FF9F0A]">
                      {g.code}
                    </span>
                    <p className="text-xs font-semibold text-[#1D1D1F] dark:text-[#F5F5F7] truncate">
                      {g.name}
                    </p>
                  </div>
                  <span className="shrink-0 text-xs font-bold font-mono text-[#6E6E73] dark:text-[#86868B]">
                    {dict.unlocksLabel} {g.unlocksCount} {dict.coursesWord}
                  </span>
                </div>
              ))}
            </div>
          )}
        </section>
        </div>
      )}
    </div>
  );
}
