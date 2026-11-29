import { useState } from 'react';
import {
  ArrowUpRight,
  Award,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Minus,
  Plus,
  SlidersHorizontal,
  Target,
  Trash2,
  X,
} from 'lucide-react';
import type { LocaleDict } from '../locales';
import type { ActiveCourse, AppState, OverallStats } from '../types/academic';
import { calcCourseMetrics } from '../utils/academicEngine';
import { FreeNumberInput } from './FreeNumberInput';
import { PrecisionSlider } from './PrecisionSlider';

interface SimulatorViewProps {
  state: AppState;
  stats: OverallStats;
  dict: LocaleDict;
  onSelectCourse: (code: string) => void;
  onOpenAddCourse: () => void;
  onRemoveActiveCourse: (code: string) => void;
  onUpdateItem: (
    code: string,
    itemIndex: number,
    patch: Partial<ActiveCourse['items'][number]>
  ) => void;
  onMoveItem: (code: string, itemIndex: number, direction: 'up' | 'down') => void;
  onAddItem: (code: string) => void;
  onDeleteItem: (code: string, itemIndex: number) => void;
  onUpdateAttendance: (code: string, value: number) => void;
  onApproveCourse: (code: string) => void;
  onOpenCompletedTab: () => void;
}

export function SimulatorView({
  state,
  stats,
  dict,
  onSelectCourse,
  onOpenAddCourse,
  onRemoveActiveCourse,
  onUpdateItem,
  onMoveItem,
  onAddItem,
  onDeleteItem,
  onUpdateAttendance,
  onApproveCourse,
  onOpenCompletedTab,
}: SimulatorViewProps) {
  const [targetGpa, setTargetGpa] = useState<number>(() =>
    Number((stats.maxGpa * 0.875).toFixed(2))
  );

  // Target Cumulative GPA Planner calculation
  const earnedChSoFar = Math.max(0, stats.completedCh + stats.semCh);
  const futureCh = Math.max(0, stats.totalTarget - earnedChSoFar);
  const safeTarget = Math.min(stats.maxGpa, Math.max(0, targetGpa));
  const requiredFutureGpa =
    futureCh > 0
      ? (safeTarget * (earnedChSoFar + futureCh) - stats.cumGpa * earnedChSoFar) / futureCh
      : null;
  const activeCourse =
    state.activeCourses.find((c) => c.code === state.selectedSimCode) ||
    state.activeCourses[0] ||
    null;

  const metrics = activeCourse ? calcCourseMetrics(activeCourse, state.config.scale) : null;

  const finalItem = activeCourse
    ? activeCourse.items.find((it) => /final|نهائي|فاينل/i.test(it.name)) ||
      activeCourse.items[activeCourse.items.length - 1]
    : null;

  const courseworkWeight = activeCourse
    ? activeCourse.items
        .filter((it) => it !== finalItem)
        .reduce((sum, it) => sum + (Number(it.weight) || 0), 0)
    : 0;

  const courseworkEarned = activeCourse
    ? activeCourse.items
        .filter((it) => it !== finalItem)
        .reduce((sum, it) => {
          const max = Number(it.max) || 1;
          const w = Number(it.weight) || 0;
          const s = Math.min(Math.max(Number(it.score) || 0, 0), max);
          return sum + (s / max) * w;
        }, 0)
    : 0;

  const finalWeight = finalItem ? Number(finalItem.weight) || 0 : 0;
  const finalMax = finalItem ? Number(finalItem.max) || finalWeight || 40 : 40;

  const targets =
    state.config.scale === 'five'
      ? [
          { letter: 'A+', minPct: 95 },
          { letter: 'A', minPct: 90 },
          { letter: 'B+', minPct: 85 },
          { letter: 'B', minPct: 80 },
          { letter: 'C+', minPct: 75 },
          { letter: 'C', minPct: 70 },
          { letter: 'D', minPct: 60 },
        ]
      : state.config.scale === 'minus'
        ? [
            { letter: 'A', minPct: 93 },
            { letter: 'A-', minPct: 90 },
            { letter: 'B+', minPct: 87 },
            { letter: 'B', minPct: 83 },
            { letter: 'C+', minPct: 77 },
            { letter: 'C', minPct: 73 },
            { letter: 'D', minPct: 60 },
          ]
        : [
            { letter: 'A', minPct: 90 },
            { letter: 'B+', minPct: 85 },
            { letter: 'B', minPct: 80 },
            { letter: 'C+', minPct: 75 },
            { letter: 'C', minPct: 70 },
            { letter: 'D+', minPct: 65 },
            { letter: 'D', minPct: 60 },
          ];

  const absenceLimit = Number(state.config.absenceLimit) || 25;
  const minSafeAtt = Math.max(0, 100 - absenceLimit);

  const getGpaColor = (gpa: number, hasData: boolean) => {
    if (!hasData) return 'text-slate-400 dark:text-slate-500';
    if (gpa >= stats.maxGpa * 0.75) return 'text-emerald-700 dark:text-emerald-400';
    if (gpa >= stats.maxGpa * 0.5) return 'text-slate-600 dark:text-slate-300';
    return 'text-red-700 dark:text-red-400';
  };

  return (
    <div className="space-y-5">
      {/* Executive GPA Projection Summary Strip */}
      <section className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-lg overflow-hidden">
        <div className="grid grid-cols-1 sm:grid-cols-3 divide-y sm:divide-y-0 sm:divide-x rtl:sm:divide-x-reverse divide-slate-200 dark:divide-slate-800">
          <div className="px-5 py-4">
            <p className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
              {dict.semesterGpa}
            </p>
            <div className="mt-1 flex items-baseline gap-1.5">
              <span
                className={`text-3xl font-extrabold font-mono tabular-nums ${getGpaColor(stats.semGpa, stats.semCh > 0)}`}
              >
                {stats.semGpa.toFixed(2)}
              </span>
              <span className="text-xs font-semibold text-slate-400 font-mono">
                / {stats.maxGpa.toFixed(2)}
              </span>
            </div>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 tabular-nums">
              {stats.semCh} {dict.enrolledChSuffix}
            </p>
          </div>

          <div className="px-5 py-4">
            <p className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
              {dict.cumulativeGpa}
            </p>
            <div className="mt-1 flex items-baseline gap-1.5">
              <span
                className={`text-3xl font-extrabold font-mono tabular-nums ${getGpaColor(stats.cumGpa, stats.actualGpaCh + stats.semCh > 0)}`}
              >
                {stats.cumGpa.toFixed(2)}
              </span>
              <span className="text-xs font-semibold text-slate-400 font-mono">
                / {stats.maxGpa.toFixed(2)}
              </span>
            </div>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 tabular-nums">
              {stats.actualGpaCh + stats.semCh} {dict.calculatedChSuffix}
            </p>
          </div>

          <div className="px-5 py-4">
            <p className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
              {dict.currentCumulativeGpa}
            </p>
            <div className="mt-1 flex items-baseline gap-1.5">
              <span
                className={`text-3xl font-extrabold font-mono tabular-nums ${getGpaColor(stats.actualCumGpa, stats.actualGpaCh > 0)}`}
              >
                {stats.actualCumGpa.toFixed(2)}
              </span>
              <span className="text-xs font-semibold text-slate-400 font-mono">
                / {stats.maxGpa.toFixed(2)}
              </span>
            </div>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 tabular-nums">
              {stats.actualGpaCh} {dict.calculatedChSuffix}
            </p>
          </div>
        </div>
      </section>

      {/* Top Course Selector Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-lg px-4 py-3">
        <div className="flex flex-wrap items-center gap-1.5">
          {state.activeCourses.map((course) => {
            const selected = activeCourse?.code === course.code;
            return (
              <button
                key={course.code}
                type="button"
                onClick={() => onSelectCourse(course.code)}
                className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-colors border whitespace-nowrap ${
                  selected
                    ? 'bg-[#1B365D] dark:bg-[#2563EB] text-white border-[#1B365D] dark:border-[#2563EB]'
                    : 'bg-slate-50 dark:bg-slate-900 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:border-slate-400 dark:hover:border-slate-600'
                }`}
              >
                <span className="font-mono">{course.code}</span>
                <span className="mx-1.5 opacity-60">·</span>
                <span className="max-w-[140px] truncate inline-block align-bottom">
                  {course.name}
                </span>
              </button>
            );
          })}
        </div>
        <button
          type="button"
          onClick={onOpenAddCourse}
          className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-md bg-[#1B365D] hover:bg-[#132847] dark:bg-[#2563EB] dark:hover:bg-[#3B82F6] text-white text-xs font-semibold transition-colors whitespace-nowrap"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>{dict.addCourse}</span>
        </button>
      </div>

      {/* Main Simulator Workspace */}
      {!activeCourse || !metrics ? (
        <section className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-lg p-10 text-center space-y-3">
          <SlidersHorizontal className="w-8 h-8 text-[#1B365D] dark:text-[#60A5FA] mx-auto" />
          <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
            {dict.simEmptyTitle}
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 max-w-md mx-auto">
            {dict.simEmptyDesc}
          </p>
          <button
            type="button"
            onClick={onOpenAddCourse}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-md bg-[#1B365D] hover:bg-[#132847] dark:bg-[#2563EB] dark:hover:bg-[#3B82F6] text-white text-xs font-semibold transition-colors"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>{dict.addCourse}</span>
          </button>
        </section>
      ) : (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-4 items-start">
          {/* Left: Assessment Items Sliders & Free Inputs */}
          <section className="xl:col-span-7 bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-lg overflow-hidden">
            <div className="px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/50 flex flex-wrap items-center justify-between gap-3">
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-xs font-bold font-mono text-[#1E40AF] dark:text-[#60A5FA]">
                    {activeCourse.code}
                  </span>
                  <span className="text-xs text-slate-400 font-mono">
                    · {activeCourse.ch} {dict.chUnit}
                  </span>
                </div>
                <h2 className="text-base font-bold text-slate-900 dark:text-slate-100 mt-0.5">
                  {activeCourse.name}
                </h2>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => onAddItem(activeCourse.code)}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-md bg-white dark:bg-[#111827] hover:bg-slate-100 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-800 dark:text-slate-200"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>{dict.addItem}</span>
                </button>
                <button
                  type="button"
                  onClick={() => onRemoveActiveCourse(activeCourse.code)}
                  className="p-1.5 rounded-md bg-red-50 dark:bg-red-950/40 hover:bg-red-100 dark:hover:bg-red-950/70 border border-red-200 dark:border-red-900/50 text-red-700 dark:text-red-400 transition-colors"
                  title={dict.deleteLabel}
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="divide-y divide-slate-200 dark:divide-slate-800 px-5">
              {activeCourse.items.map((item, idx) => {
                const max = Number(item.max) || 1;
                const score = Math.min(Math.max(Number(item.score) || 0, 0), max);

                return (
                  <div key={item.id + idx} className="py-4 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5 flex-1 min-w-[160px]">
                        {activeCourse.items.length > 1 && (
                          <div className="flex flex-col shrink-0">
                            <button
                              type="button"
                              disabled={idx === 0}
                              onClick={() => onMoveItem(activeCourse.code, idx, 'up')}
                              title={dict.moveItemUp}
                              aria-label={dict.moveItemUp}
                              className="p-0.5 rounded-xs text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 disabled:opacity-25 disabled:pointer-events-none"
                            >
                              <ChevronUp className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              disabled={idx === activeCourse.items.length - 1}
                              onClick={() => onMoveItem(activeCourse.code, idx, 'down')}
                              title={dict.moveItemDown}
                              aria-label={dict.moveItemDown}
                              className="p-0.5 rounded-xs text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 disabled:opacity-25 disabled:pointer-events-none"
                            >
                              <ChevronDown className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        )}
                        <input
                          type="text"
                          value={item.name}
                          onChange={(e) =>
                            onUpdateItem(activeCourse.code, idx, { name: e.target.value })
                          }
                          className="flex-1 min-w-0 bg-transparent text-sm font-bold text-slate-900 dark:text-slate-100 focus:outline-none border-b border-transparent focus:border-[#1B365D] dark:focus:border-[#3B82F6]"
                        />
                      </div>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() =>
                            onUpdateItem(activeCourse.code, idx, { graded: !item.graded })
                          }
                          className={`px-2.5 py-1 rounded-md text-[11px] font-semibold border transition-colors ${
                            item.graded
                              ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-200 dark:border-emerald-900/50 text-emerald-700 dark:text-emerald-400'
                              : 'bg-slate-50 dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400'
                          }`}
                        >
                          {item.graded ? dict.graded : dict.simulated}
                        </button>
                        {activeCourse.items.length > 1 && (
                          <button
                            type="button"
                            onClick={() => onDeleteItem(activeCourse.code, idx)}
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
                        <PrecisionSlider
                          value={score}
                          min={0}
                          max={max}
                          step={0.5}
                          isRtl={state.lang === 'ar'}
                          ariaLabel={item.name}
                          onChange={(v) => onUpdateItem(activeCourse.code, idx, { score: v })}
                        />
                      </div>

                      <div className="col-span-6 sm:col-span-3 flex items-center gap-1.5">
                        <FreeNumberInput
                          value={score}
                          min={0}
                          max={max}
                          onChange={(v) => onUpdateItem(activeCourse.code, idx, { score: v })}
                          className="w-full px-2 py-1.5 rounded-md bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs font-bold font-mono text-center text-slate-900 dark:text-slate-100 focus:outline-none focus:border-[#1B365D] dark:focus:border-[#3B82F6]"
                        />
                        <span className="text-xs font-mono text-slate-400">/</span>
                        <FreeNumberInput
                          value={max}
                          min={1}
                          max={200}
                          onChange={(v) =>
                            onUpdateItem(activeCourse.code, idx, {
                              max: Math.max(1, v),
                              weight: Math.max(1, v),
                            })
                          }
                          className="w-full px-2 py-1.5 rounded-md bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs font-mono text-center text-slate-600 dark:text-slate-300 focus:outline-none focus:border-[#1B365D] dark:focus:border-[#3B82F6]"
                        />
                      </div>

                      <div className="col-span-6 sm:col-span-3 text-end text-xs font-mono text-slate-500 dark:text-slate-400 tabular-nums">
                        {state.lang === 'ar' ? 'الوزن' : state.lang === 'fr' ? 'Poids' : 'Weight'}:{' '}
                        <strong className="text-slate-900 dark:text-slate-100">
                          {item.weight}%
                        </strong>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Inline Attendance Strip */}
            <div className="px-5 py-3.5 border-t border-slate-200 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-900/40 flex flex-wrap items-center justify-between gap-3">
              <div className="text-xs font-semibold text-slate-600 dark:text-slate-400">
                {dict.attendanceLabel}:{' '}
                <span
                  className={`font-mono font-bold tabular-nums ${
                    activeCourse.attendance < minSafeAtt
                      ? 'text-red-700 dark:text-red-400'
                      : 'text-emerald-700 dark:text-emerald-400'
                  }`}
                >
                  {activeCourse.attendance}%
                </span>
              </div>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() =>
                    onUpdateAttendance(
                      activeCourse.code,
                      Math.max(0, (activeCourse.attendance ?? 100) - 2)
                    )
                  }
                  className="w-7 h-7 rounded-md bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-700 flex items-center justify-center text-slate-700 dark:text-slate-200"
                >
                  <Minus className="w-3.5 h-3.5" />
                </button>
                <FreeNumberInput
                  value={activeCourse.attendance ?? 100}
                  min={0}
                  max={100}
                  onChange={(v) => onUpdateAttendance(activeCourse.code, Math.round(v))}
                  className="w-14 text-center py-1 rounded-md bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-700 text-xs font-bold font-mono text-slate-900 dark:text-slate-100"
                />
                <button
                  type="button"
                  onClick={() =>
                    onUpdateAttendance(
                      activeCourse.code,
                      Math.min(100, (activeCourse.attendance ?? 100) + 2)
                    )
                  }
                  className="w-7 h-7 rounded-md bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-700 flex items-center justify-center text-slate-700 dark:text-slate-200"
                >
                  <Plus className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </section>

          {/* Right: Live Projection + Required Final Score Calculator */}
          <div className="xl:col-span-5 space-y-4">
            <section className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-lg overflow-hidden">
              <div className="px-5 py-3 border-b border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/50 flex items-center justify-between">
                <h3 className="text-xs font-bold text-slate-700 dark:text-slate-300">
                  {dict.performanceSummary}
                </h3>
                <Award className="w-4 h-4 text-[#1B365D] dark:text-[#60A5FA]" />
              </div>

              <div className="p-5 space-y-4">
                <div className="grid grid-cols-3 divide-x rtl:divide-x-reverse divide-slate-200 dark:divide-slate-800 border border-slate-200 dark:border-slate-800 rounded-md bg-slate-50/60 dark:bg-slate-900/40 text-center">
                  <div className="py-3 px-2">
                    <p className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                      {dict.projected}
                    </p>
                    <p className="mt-1 text-2xl font-extrabold font-mono tabular-nums text-slate-900 dark:text-slate-100">
                      {metrics.projectedTotal}%
                    </p>
                  </div>
                  <div className="py-3 px-2">
                    <p className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                      {dict.gradeLabel}
                    </p>
                    <p className={`mt-1 text-2xl font-extrabold font-mono ${metrics.grade.colorClass}`}>
                      {metrics.grade.letter}
                    </p>
                  </div>
                  <div className="py-3 px-2">
                    <p className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                      GPA
                    </p>
                    <p className="mt-1 text-2xl font-extrabold font-mono tabular-nums text-[#1E40AF] dark:text-[#60A5FA]">
                      {metrics.grade.points.toFixed(2)}
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => onApproveCourse(activeCourse.code)}
                  className="w-full py-2.5 rounded-md bg-emerald-700 hover:bg-emerald-800 dark:bg-emerald-600 dark:hover:bg-emerald-500 text-white text-xs font-semibold flex items-center justify-center gap-2 transition-colors"
                >
                  <CheckCircle2 className="w-4 h-4" />
                  <span>{dict.approveTransfer}</span>
                </button>
              </div>
            </section>

            {/* Required on Final Calculator */}
            <section className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-lg overflow-hidden">
              <div className="px-5 py-3 border-b border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/50 flex items-center justify-between">
                <div>
                  <h3 className="text-xs font-bold text-slate-700 dark:text-slate-300">
                    {dict.requiredFinalTitle}
                  </h3>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 font-mono tabular-nums mt-0.5">
                    {dict.courseworkLabel}: {courseworkEarned.toFixed(1)} / {courseworkWeight}
                  </p>
                </div>
                <Target className="w-4 h-4 text-[#1B365D] dark:text-[#60A5FA]" />
              </div>

              <div className="p-4 grid grid-cols-2 sm:grid-cols-3 gap-2">
                {targets.map((t) => {
                  const neededWeighted = t.minPct - courseworkEarned;
                  const neededRaw =
                    finalWeight > 0 ? (neededWeighted / finalWeight) * finalMax : 0;
                  const secured = neededWeighted <= 0;
                  const impossible = neededWeighted > finalWeight;

                  return (
                    <div
                      key={t.letter}
                      className="p-2.5 rounded-md bg-slate-50/70 dark:bg-slate-900/50 border border-slate-200 dark:border-slate-800"
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-sm font-extrabold font-mono text-slate-900 dark:text-slate-100">
                          {t.letter}
                        </span>
                        <span className="text-[10px] font-mono text-slate-400">{t.minPct}%</span>
                      </div>
                      <div className="mt-1 text-xs font-bold font-mono tabular-nums">
                        {secured ? (
                          <span className="text-emerald-700 dark:text-emerald-400 font-sans">
                            {dict.secured}
                          </span>
                        ) : impossible ? (
                          <span className="text-red-700 dark:text-red-400 font-sans">
                            {dict.unreachable}
                          </span>
                        ) : (
                          <span className="text-[#1E40AF] dark:text-[#60A5FA]">
                            {Math.ceil(neededRaw * 10) / 10} / {finalMax}
                          </span>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          </div>
        </div>
      )}

      {/* Target Cumulative GPA Planner */}
      <section className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-lg overflow-hidden">
        <div className="px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/50 flex items-center gap-2">
          <Target className="w-4 h-4 text-[#1B365D] dark:text-[#60A5FA]" />
          <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
            {dict.targetGpaTitle}
          </h3>
        </div>
        <div className="p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <p className="text-xs text-slate-500 dark:text-slate-400 max-w-md">{dict.targetGpaSub}</p>

          <div className="flex flex-wrap items-center gap-3">
            <label className="block">
              <span className="block text-[11px] font-semibold text-slate-500 dark:text-slate-400 mb-1">
                {dict.targetGpaInputLbl} (0 - {stats.maxGpa.toFixed(1)})
              </span>
              <FreeNumberInput
                value={safeTarget}
                min={0}
                max={stats.maxGpa}
                onChange={setTargetGpa}
                className="w-28 px-3 py-2 rounded-md bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm font-extrabold font-mono text-slate-900 dark:text-slate-100 focus:outline-none focus:border-[#1B365D] dark:focus:border-[#3B82F6]"
              />
            </label>

            <div className="px-4 py-2 rounded-md bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 min-w-[200px]">
              <p className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                {dict.targetGpaNeeded} ({futureCh} {dict.chShort})
              </p>
              <div className="mt-0.5 text-sm font-extrabold font-mono tabular-nums">
                {requiredFutureGpa === null ? (
                  <span className="text-slate-500 dark:text-slate-400 font-sans text-xs font-semibold">
                    {dict.targetGpaNoRemaining}
                  </span>
                ) : requiredFutureGpa <= 0 ? (
                  <span className="text-emerald-700 dark:text-emerald-400 font-sans text-xs font-bold">
                    {dict.targetGpaAchieved}
                  </span>
                ) : requiredFutureGpa > stats.maxGpa ? (
                  <span className="text-red-700 dark:text-red-400 font-sans text-xs font-bold">
                    {dict.targetGpaImpossible} ({requiredFutureGpa.toFixed(2)})
                  </span>
                ) : (
                  <span className="text-[#1E40AF] dark:text-[#60A5FA] text-lg">
                    {requiredFutureGpa.toFixed(2)}{' '}
                    <span className="text-xs text-slate-400">/ {stats.maxGpa.toFixed(2)}</span>
                  </span>
                )}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Shortcut to Dedicated Completed Courses Tab */}
      <section className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-lg px-5 py-4 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-9 h-9 rounded-md bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-900/50 text-emerald-700 dark:text-emerald-400 flex items-center justify-center shrink-0">
            <CheckCircle2 className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
              {dict.navCompleted} ({state.completedArchive.length})
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
              {dict.completedSub}
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={onOpenCompletedTab}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md bg-slate-50 dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-800 dark:text-slate-200 transition-colors shrink-0 whitespace-nowrap"
        >
          <span>{dict.navCompleted}</span>
          <ArrowUpRight className="w-3.5 h-3.5" />
        </button>
      </section>
    </div>
  );
}
