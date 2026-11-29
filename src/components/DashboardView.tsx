import { useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Briefcase,
  CheckCircle2,
  ChevronDown,
  FolderOpen,
  KeyRound,
  LockOpen,
  Minus,
  Pencil,
  Plus,
  SlidersHorizontal,
  Trash2,
  X,
} from 'lucide-react';
import type { LocaleDict } from '../locales';
import type { ActiveCourse, AppState, OverallStats } from '../types/academic';
import { calcCourseMetrics, isCourseAvailable, normalizeCodeKey } from '../utils/academicEngine';
import { FreeNumberInput } from './FreeNumberInput';

interface DashboardViewProps {
  state: AppState;
  stats: OverallStats;
  dict: LocaleDict;
  onUpdatePrevCh: (val: number) => void;
  onUpdatePrevGpa: (val: number) => void;
  onOpenAddActiveCourse: () => void;
  onOpenAddPlanCourse: () => void;
  onOpenSimulator: () => void;
  onOpenCourseInSimulator: (code: string) => void;
  onOpenPlanAvailable: () => void;
  onOpenSettings: (tab?: 'identity' | 'features' | 'data') => void;
  onOpenCurriculum: () => void;
  onRegisterPlanCourse: (code: string) => void;
  onUpdateItem: (
    code: string,
    itemIndex: number,
    patch: Partial<ActiveCourse['items'][number]>
  ) => void;
  onAddItem: (code: string) => void;
  onDeleteItem: (code: string, itemIndex: number) => void;
  onApproveCourse: (code: string) => void;
  onRemoveActiveCourse: (code: string) => void;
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
  onOpenAddActiveCourse,
  onOpenAddPlanCourse,
  onOpenSimulator,
  onOpenCourseInSimulator,
  onOpenPlanAvailable,
  onOpenSettings,
  onOpenCurriculum,
  onRegisterPlanCourse,
  onUpdateItem,
  onAddItem,
  onDeleteItem,
  onApproveCourse,
  onRemoveActiveCourse,
  onUpdateAttendance,
  onToggleExcuse,
  onUpdateExcuseNote,
}: DashboardViewProps) {
  const [showPrevEditor, setShowPrevEditor] = useState(false);
  const [expandedCode, setExpandedCode] = useState<string | null>(null);

  const isRtl = state.lang === 'ar';
  const ArrowIcon = isRtl ? ArrowLeft : ArrowRight;

  // Dynamic color for Current Cumulative GPA: High (Green) | Mid (Slate) | Failing (Red)
  const hasActualGpa = stats.actualGpaCh > 0;
  const actualGpaColor = !hasActualGpa
    ? 'text-slate-400 dark:text-slate-500'
    : stats.actualCumGpa >= stats.maxGpa * 0.75
      ? 'text-emerald-700 dark:text-emerald-400'
      : stats.actualCumGpa >= stats.maxGpa * 0.5
        ? 'text-slate-600 dark:text-slate-300'
        : 'text-red-700 dark:text-red-400';

  const standing = !hasActualGpa
    ? null
    : stats.actualCumGpa >= stats.maxGpa * 0.875
      ? { label: dict.standingHonors, color: 'text-emerald-700 dark:text-emerald-400' }
      : stats.actualCumGpa >= stats.maxGpa * 0.75
        ? { label: dict.standingVeryGood, color: 'text-emerald-700 dark:text-emerald-400' }
        : stats.actualCumGpa >= stats.maxGpa * 0.5
          ? { label: dict.standingGood, color: 'text-slate-600 dark:text-slate-300' }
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

  // Only courses strictly below the safe attendance floor appear in Attendance Monitor
  const atRiskCourses = state.activeCourses.filter(
    (c) => Math.min(100, Math.max(0, Number(c.attendance ?? 100))) < minSafeAtt
  );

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

  const showGettingStarted = state.plan.length === 0;

  return (
    <div className="space-y-5">
      {/* Getting Started Card (Plan Upload + Manual Add; University Logo lives on Brand Header) */}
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
          </div>
        </section>
      )}

      {/* Executive KPI Row */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
        {/* Current Cumulative GPA Card (Prominent, Actual GPA Only, Dynamic Color) */}
        <section className="lg:col-span-5 bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-lg overflow-hidden flex flex-col">
          <div className="px-5 py-3 border-b border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/50 flex items-center justify-between gap-2">
            <h3 className="text-xs font-bold text-slate-700 dark:text-slate-300">
              {dict.currentCumulativeGpa}
            </h3>
            {standing && (
              <span className={`text-xs font-bold ${standing.color}`}>{standing.label}</span>
            )}
          </div>

          <div className="p-5 flex-1 flex flex-col justify-between gap-4">
            {/* Hero Current Cumulative GPA */}
            <div>
              <div className="flex items-baseline gap-2">
                <span
                  className={`text-5xl font-extrabold tracking-tight font-mono tabular-nums ${actualGpaColor}`}
                >
                  {stats.actualCumGpa.toFixed(2)}
                </span>
                <span className="text-sm font-semibold text-slate-400 font-mono">
                  / {stats.maxGpa.toFixed(2)}
                </span>
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-2 tabular-nums">
                {hasActualGpa
                  ? `${stats.actualGpaCh} ${dict.calculatedChSuffix}`
                  : dict.noGpaYetHint}
              </p>
            </div>

            {/* Collapsible Prior Academic Record Section */}
            <div className="pt-3 border-t border-slate-200 dark:border-slate-800 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400 font-mono tabular-nums">
                  {state.prevCh > 0
                    ? `${dict.prevCh}: ${state.prevCh} · ${dict.prevGpa}: ${Number(state.prevGpa || 0).toFixed(2)}`
                    : dict.prevGpaTitle}
                </span>
                <button
                  type="button"
                  onClick={() => setShowPrevEditor((v) => !v)}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-slate-100 dark:bg-slate-800 hover:bg-slate-200/80 dark:hover:bg-slate-700 text-[11px] font-semibold text-slate-700 dark:text-slate-200 transition-colors shrink-0"
                >
                  <Pencil className="w-3 h-3" />
                  <span>{dict.editPriorGpaBtn}</span>
                </button>
              </div>

              {showPrevEditor && (
                <div className="grid grid-cols-2 gap-3 pt-1">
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
              )}
            </div>
          </div>
        </section>

        {/* Completed Credit Hours Card */}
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

      {/* Current Semester Courses — Expandable Executive List with Full Inline Editing */}
      <section className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-lg overflow-hidden">
        <div className="px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/50 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100">
              {dict.quickFocusTitle}
              {state.activeCourses.length > 0 && (
                <span className="ms-2 text-xs font-mono font-semibold text-slate-500 dark:text-slate-400">
                  ({state.activeCourses.length} · {stats.semCh} {dict.chShort})
                </span>
              )}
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

        {state.activeCourses.length === 0 ? (
          <div className="p-5">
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
          </div>
        ) : (
          <div className="divide-y divide-slate-200 dark:divide-slate-800">
            {state.activeCourses.map((course) => {
              const metrics = calcCourseMetrics(course, state.config.scale);
              const att = Math.min(100, Math.max(0, Number(course.attendance ?? 100)));
              const attRisk = att < minSafeAtt;
              const isOpen = expandedCode === course.code;

              return (
                <div key={course.code}>
                  {/* Summary Row (Click to expand inline editor) */}
                  <button
                    type="button"
                    onClick={() => setExpandedCode(isOpen ? null : course.code)}
                    aria-expanded={isOpen}
                    className={`w-full text-start px-5 py-3.5 transition-colors flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                      isOpen
                        ? 'bg-slate-50/90 dark:bg-slate-900/60'
                        : 'hover:bg-slate-50/70 dark:hover:bg-slate-900/40'
                    }`}
                  >
                    <div className="min-w-0 flex-1 space-y-1.5">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-xs font-bold font-mono text-[#1E40AF] dark:text-[#60A5FA] shrink-0">
                          {course.code}
                        </span>
                        <span className="text-sm font-bold text-slate-900 dark:text-slate-100 truncate">
                          {course.name}
                        </span>
                        <span className="text-[11px] font-mono text-slate-400 shrink-0">
                          · {course.ch} {dict.chShort}
                        </span>
                      </div>
                      <div className="w-full max-w-sm h-1.5 rounded-xs bg-slate-200 dark:bg-slate-800 overflow-hidden">
                        <div
                          className="h-full rounded-xs bg-[#1B365D] dark:bg-[#3B82F6] transition-all"
                          style={{ width: `${Math.min(100, metrics.projectedTotal)}%` }}
                        />
                      </div>
                    </div>

                    <div className="flex items-center justify-between sm:justify-end gap-4 sm:gap-5 shrink-0">
                      {/* Projected % */}
                      <div className="text-start sm:text-end">
                        <div className="text-[10px] font-medium text-slate-400">{dict.projected}</div>
                        <div className="text-sm font-extrabold font-mono tabular-nums text-slate-900 dark:text-slate-100">
                          {metrics.projectedTotal}%
                        </div>
                      </div>

                      {/* Letter Grade + Points */}
                      <div className="text-center min-w-[44px]">
                        <div className={`text-lg font-extrabold font-mono leading-none ${metrics.grade.colorClass}`}>
                          {metrics.grade.letter}
                        </div>
                        <div className="text-[10px] font-mono tabular-nums text-slate-400 mt-0.5">
                          {metrics.grade.points.toFixed(2)}
                        </div>
                      </div>

                      {/* Attendance % */}
                      <div className="text-start sm:text-end min-w-[54px]">
                        <div className="text-[10px] font-medium text-slate-400">
                          {dict.attendanceLabel}
                        </div>
                        <div
                          className={`text-xs font-bold font-mono tabular-nums flex items-center sm:justify-end gap-1 ${
                            attRisk
                              ? 'text-red-700 dark:text-red-400'
                              : 'text-emerald-700 dark:text-emerald-400'
                          }`}
                        >
                          {attRisk && <AlertTriangle className="w-3 h-3 shrink-0" />}
                          <span>{att}%</span>
                        </div>
                      </div>

                      <ChevronDown
                        className={`w-4 h-4 text-slate-400 transition-transform shrink-0 ${
                          isOpen ? 'rotate-180 text-[#1B365D] dark:text-[#60A5FA]' : ''
                        }`}
                      />
                    </div>
                  </button>

                  {/* Expanded Inline Live Editor */}
                  {isOpen && (
                    <div className="px-5 py-4 bg-slate-50/70 dark:bg-slate-900/40 border-t border-slate-200 dark:border-slate-800 space-y-4">
                      {/* Assessment Items Header + Add Item */}
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-bold text-slate-700 dark:text-slate-300">
                          {dict.performanceSummary} · {course.items.length}
                        </span>
                        <button
                          type="button"
                          onClick={() => onAddItem(course.code)}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-white dark:bg-[#111827] hover:bg-slate-100 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-800 dark:text-slate-200 transition-colors"
                        >
                          <Plus className="w-3.5 h-3.5" />
                          <span>{dict.addItem}</span>
                        </button>
                      </div>

                      {/* Editable Assessment Items */}
                      <div className="divide-y divide-slate-200 dark:divide-slate-800 rounded-md bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 px-4">
                        {course.items.map((item, idx) => {
                          const max = Number(item.max) || 1;
                          const score = Math.min(Math.max(Number(item.score) || 0, 0), max);

                          return (
                            <div key={item.id + idx} className="py-3 space-y-2.5">
                              <div className="flex flex-wrap items-center justify-between gap-2">
                                <input
                                  type="text"
                                  value={item.name}
                                  onChange={(e) =>
                                    onUpdateItem(course.code, idx, { name: e.target.value })
                                  }
                                  className="flex-1 min-w-[140px] bg-transparent text-xs font-bold text-slate-900 dark:text-slate-100 focus:outline-none border-b border-transparent focus:border-[#1B365D] dark:focus:border-[#3B82F6]"
                                />
                                <div className="flex items-center gap-1.5">
                                  <button
                                    type="button"
                                    onClick={() =>
                                      onUpdateItem(course.code, idx, { graded: !item.graded })
                                    }
                                    className={`px-2 py-0.5 rounded-md text-[11px] font-semibold border transition-colors ${
                                      item.graded
                                        ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-200 dark:border-emerald-900/50 text-emerald-700 dark:text-emerald-400'
                                        : 'bg-slate-50 dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400'
                                    }`}
                                  >
                                    {item.graded ? dict.graded : dict.simulated}
                                  </button>
                                  {course.items.length > 1 && (
                                    <button
                                      type="button"
                                      onClick={() => onDeleteItem(course.code, idx)}
                                      className="p-1 rounded-md text-slate-400 hover:text-red-700 dark:hover:text-red-400"
                                      aria-label="Remove item"
                                    >
                                      <X className="w-3.5 h-3.5" />
                                    </button>
                                  )}
                                </div>
                              </div>

                              <div className="grid grid-cols-12 items-center gap-3">
                                <div className="col-span-12 sm:col-span-6">
                                  <input
                                    type="range"
                                    min={0}
                                    max={max}
                                    step={0.5}
                                    value={score}
                                    onChange={(e) =>
                                      onUpdateItem(course.code, idx, {
                                        score: Number(e.target.value),
                                      })
                                    }
                                    className="w-full"
                                  />
                                </div>

                                <div className="col-span-7 sm:col-span-3 flex items-center gap-1.5">
                                  <FreeNumberInput
                                    value={score}
                                    min={0}
                                    max={max}
                                    onChange={(v) => onUpdateItem(course.code, idx, { score: v })}
                                    className="w-full px-2 py-1 rounded-md bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs font-bold font-mono text-center text-slate-900 dark:text-slate-100 focus:outline-none focus:border-[#1B365D] dark:focus:border-[#3B82F6]"
                                  />
                                  <span className="text-xs font-mono text-slate-400">/</span>
                                  <FreeNumberInput
                                    value={max}
                                    min={1}
                                    max={200}
                                    onChange={(v) =>
                                      onUpdateItem(course.code, idx, {
                                        max: Math.max(1, v),
                                        weight: Math.max(1, v),
                                      })
                                    }
                                    className="w-full px-2 py-1 rounded-md bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs font-mono text-center text-slate-600 dark:text-slate-300 focus:outline-none focus:border-[#1B365D] dark:focus:border-[#3B82F6]"
                                  />
                                </div>

                                <div className="col-span-5 sm:col-span-3 text-end text-[11px] font-mono text-slate-500 dark:text-slate-400 tabular-nums">
                                  {state.lang === 'ar'
                                    ? 'الوزن'
                                    : state.lang === 'fr'
                                      ? 'Poids'
                                      : 'Weight'}
                                  :{' '}
                                  <strong className="text-slate-900 dark:text-slate-100">
                                    {item.weight}%
                                  </strong>
                                </div>
                              </div>
                            </div>
                          );
                        })}
                      </div>

                      {/* Inline Attendance & Excuse Controls */}
                      <div className="rounded-md bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 px-4 py-3 space-y-2.5">
                        <div className="flex flex-wrap items-center justify-between gap-3">
                          <div className="flex items-center gap-3 text-xs font-mono tabular-nums">
                            <span
                              className={
                                attRisk
                                  ? 'text-red-700 dark:text-red-400 font-bold'
                                  : 'text-emerald-700 dark:text-emerald-400 font-bold'
                              }
                            >
                              {dict.attendanceLabel}: {att}%
                            </span>
                            <span className="text-slate-500 dark:text-slate-400">
                              {dict.absenceLabel}: {100 - att}%
                            </span>
                            {attRisk && (
                              <span className="inline-flex items-center gap-1 text-red-700 dark:text-red-400 font-sans font-bold">
                                <AlertTriangle className="w-3.5 h-3.5" />
                                {dict.attendanceWarning}
                              </span>
                            )}
                          </div>

                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => onUpdateAttendance(course.code, Math.max(0, att - 2))}
                              className="w-7 h-7 rounded-md bg-slate-50 dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-700 flex items-center justify-center text-slate-700 dark:text-slate-200"
                              aria-label="Decrease attendance"
                            >
                              <Minus className="w-3.5 h-3.5" />
                            </button>
                            <FreeNumberInput
                              value={att}
                              min={0}
                              max={100}
                              onChange={(v) => onUpdateAttendance(course.code, Math.round(v))}
                              className="w-14 text-center py-1 rounded-md bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs font-bold font-mono text-slate-900 dark:text-slate-100"
                            />
                            <button
                              type="button"
                              onClick={() => onUpdateAttendance(course.code, Math.min(100, att + 2))}
                              className="w-7 h-7 rounded-md bg-slate-50 dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-700 flex items-center justify-center text-slate-700 dark:text-slate-200"
                              aria-label="Increase attendance"
                            >
                              <Plus className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>

                        {(att < 100 || course.pendingExcuse) && (
                          <div className="flex flex-col sm:flex-row sm:items-center gap-2.5 pt-1">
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

                      {/* Expanded Row Actions */}
                      <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <button
                            type="button"
                            onClick={() => onApproveCourse(course.code)}
                            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md bg-emerald-700 hover:bg-emerald-800 dark:bg-emerald-600 dark:hover:bg-emerald-500 text-white text-xs font-semibold transition-colors"
                          >
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            <span>{dict.approveTransfer}</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => onOpenCourseInSimulator(course.code)}
                            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-md bg-white dark:bg-[#111827] hover:bg-slate-100 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 transition-colors"
                          >
                            <SlidersHorizontal className="w-3.5 h-3.5" />
                            <span>{dict.openFullSim}</span>
                          </button>
                        </div>

                        <button
                          type="button"
                          onClick={() => onRemoveActiveCourse(course.code)}
                          className="inline-flex items-center gap-1.5 px-3 py-2 rounded-md bg-red-50 dark:bg-red-950/40 hover:bg-red-100 dark:hover:bg-red-950/70 border border-red-200 dark:border-red-900/50 text-red-700 dark:text-red-400 text-xs font-semibold transition-colors"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          <span>{dict.deleteLabel}</span>
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Conditional Attendance Monitor — Renders ONLY when at least one course is below safe threshold */}
      {atRiskCourses.length > 0 && (
        <section className="bg-white dark:bg-[#111827] border border-red-200 dark:border-red-900/60 rounded-lg overflow-hidden">
          <div className="px-5 py-3.5 border-b border-red-200 dark:border-red-900/50 bg-red-50/70 dark:bg-red-950/30 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <AlertTriangle className="w-4 h-4 text-red-700 dark:text-red-400 shrink-0" />
              <div>
                <h2 className="text-sm font-bold text-red-800 dark:text-red-300">
                  {dict.attendanceTitle} ({atRiskCourses.length})
                </h2>
                <p className="text-[11px] text-red-700/80 dark:text-red-400/80">
                  {dict.attendancePolicyPrefix}: <span className="font-mono font-bold">{absenceLimit}%</span> ·{' '}
                  {dict.attendanceFloorPrefix}: <span className="font-mono font-bold">{minSafeAtt}%</span>
                </p>
              </div>
            </div>
          </div>

          <div className="px-5 py-2 divide-y divide-slate-200 dark:divide-slate-800">
            {atRiskCourses.map((course) => {
              const att = Math.min(100, Math.max(0, Number(course.attendance ?? 100)));
              const abs = 100 - att;

              return (
                <div key={course.code} className="py-3.5 space-y-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-bold font-mono text-red-700 dark:text-red-400">
                          {course.code}
                        </span>
                        <span className="text-sm font-semibold text-slate-900 dark:text-slate-100 truncate">
                          {course.name}
                        </span>
                      </div>
                      <div className="mt-1 flex items-center gap-3 text-xs font-mono tabular-nums">
                        <span className="text-red-700 dark:text-red-400 font-bold">
                          {dict.attendanceLabel}: {att}%
                        </span>
                        <span className="text-slate-500 dark:text-slate-400">
                          {dict.absenceLabel}: {abs}%
                        </span>
                        <span className="inline-flex items-center gap-1 text-red-700 dark:text-red-400 font-sans font-bold">
                          <AlertTriangle className="w-3.5 h-3.5" />
                          {dict.attendanceWarning}
                        </span>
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
                </div>
              );
            })}
          </div>
        </section>
      )}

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
