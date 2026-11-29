import { useState } from 'react';
import {
  Award,
  CheckCircle2,
  Minus,
  Pencil,
  Plus,
  RotateCcw,
  SlidersHorizontal,
  Target,
  Trash2,
  X,
} from 'lucide-react';
import type { LocaleDict } from '../locales';
import type { ActiveCourse, AppState, CompletedArchiveItem, OverallStats } from '../types/academic';
import { calcCourseMetrics } from '../utils/academicEngine';
import { FreeNumberInput } from './FreeNumberInput';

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
  onAddItem: (code: string) => void;
  onDeleteItem: (code: string, itemIndex: number) => void;
  onUpdateAttendance: (code: string, value: number) => void;
  onApproveCourse: (code: string) => void;
  onEditCompleted: (item: CompletedArchiveItem) => void;
  onUndoCompleted: (code: string) => void;
}

export function SimulatorView({
  state,
  stats,
  dict,
  onSelectCourse,
  onOpenAddCourse,
  onRemoveActiveCourse,
  onUpdateItem,
  onAddItem,
  onDeleteItem,
  onUpdateAttendance,
  onApproveCourse,
  onEditCompleted,
  onUndoCompleted,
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

  return (
    <div className="space-y-6">
      {/* Top Course Selector Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          {state.activeCourses.map((course) => {
            const selected = activeCourse?.code === course.code;
            return (
              <button
                key={course.code}
                type="button"
                onClick={() => onSelectCourse(course.code)}
                className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-all border ${
                  selected
                    ? 'bg-[#0071E3] text-white border-[#0071E3]'
                    : 'bg-white dark:bg-[#161617] text-[#1D1D1F] dark:text-[#F5F5F7] border-black/[0.08] dark:border-white/[0.1] hover:border-[#0071E3]/50'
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
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#0071E3] hover:bg-[#0077ED] text-white text-xs font-bold transition-colors"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>{dict.addCourse}</span>
        </button>
      </div>

      {/* Main Simulator Workspace */}
      {!activeCourse || !metrics ? (
        <section className="bg-white dark:bg-[#161617] border border-black/[0.08] dark:border-white/[0.1] rounded-2xl p-10 text-center space-y-3">
          <SlidersHorizontal className="w-8 h-8 text-[#0071E3] dark:text-[#2997FF] mx-auto" />
          <h2 className="text-base font-extrabold text-[#1D1D1F] dark:text-[#F5F5F7]">
            {dict.simEmptyTitle}
          </h2>
          <p className="text-xs text-[#6E6E73] dark:text-[#86868B] max-w-md mx-auto">
            {dict.simEmptyDesc}
          </p>
          <button
            type="button"
            onClick={onOpenAddCourse}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#0071E3] hover:bg-[#0077ED] text-white text-xs font-bold transition-colors"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>{dict.addCourse}</span>
          </button>
        </section>
      ) : (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
          {/* Left: Assessment Items Sliders & Free Inputs */}
          <section className="xl:col-span-7 bg-white dark:bg-[#161617] border border-black/[0.08] dark:border-white/[0.1] rounded-2xl p-6 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-black/[0.06] dark:border-white/[0.08]">
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-xs font-bold font-mono text-[#0071E3] dark:text-[#2997FF]">
                    {activeCourse.code}
                  </span>
                  <span className="text-xs text-[#86868B] font-mono">
                    {activeCourse.ch} {dict.chUnit}
                  </span>
                </div>
                <h2 className="text-lg font-extrabold text-[#1D1D1F] dark:text-[#F5F5F7] mt-0.5">
                  {activeCourse.name}
                </h2>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => onAddItem(activeCourse.code)}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-[#F5F5F7] dark:bg-[#1D1D1F] hover:bg-black/[0.06] dark:hover:bg-white/[0.08] border border-black/[0.08] dark:border-white/[0.1] text-xs font-bold text-[#1D1D1F] dark:text-[#F5F5F7]"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>{dict.addItem}</span>
                </button>
                <button
                  type="button"
                  onClick={() => onRemoveActiveCourse(activeCourse.code)}
                  className="p-2 rounded-xl bg-[#D70015]/10 hover:bg-[#D70015]/15 text-[#D70015] dark:text-[#FF453A] transition-colors"
                  title={dict.deleteLabel}
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="space-y-4">
              {activeCourse.items.map((item, idx) => {
                const max = Number(item.max) || 1;
                const score = Math.min(Math.max(Number(item.score) || 0, 0), max);

                return (
                  <div
                    key={item.id + idx}
                    className="p-4 rounded-2xl bg-[#F5F5F7]/70 dark:bg-[#1D1D1F] border border-black/[0.06] dark:border-white/[0.08] space-y-3"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <input
                        type="text"
                        value={item.name}
                        onChange={(e) =>
                          onUpdateItem(activeCourse.code, idx, { name: e.target.value })
                        }
                        className="flex-1 min-w-[160px] bg-transparent text-sm font-bold text-[#1D1D1F] dark:text-[#F5F5F7] focus:outline-none border-b border-transparent focus:border-[#0071E3]"
                      />
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() =>
                            onUpdateItem(activeCourse.code, idx, { graded: !item.graded })
                          }
                          className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition-colors ${
                            item.graded
                              ? 'bg-[#248A3D]/12 dark:bg-[#30D158]/15 text-[#248A3D] dark:text-[#30D158]'
                              : 'bg-black/[0.05] dark:bg-white/[0.08] text-[#6E6E73] dark:text-[#A1A1A6]'
                          }`}
                        >
                          {item.graded ? dict.graded : dict.simulated}
                        </button>
                        {activeCourse.items.length > 1 && (
                          <button
                            type="button"
                            onClick={() => onDeleteItem(activeCourse.code, idx)}
                            className="p-1 rounded-lg text-[#86868B] hover:text-[#D70015] dark:hover:text-[#FF453A]"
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
                            onUpdateItem(activeCourse.code, idx, {
                              score: Number(e.target.value),
                            })
                          }
                          className="w-full"
                        />
                      </div>

                      <div className="col-span-6 sm:col-span-3 flex items-center gap-1.5">
                        <FreeNumberInput
                          value={score}
                          min={0}
                          max={max}
                          onChange={(v) => onUpdateItem(activeCourse.code, idx, { score: v })}
                          className="w-full px-2.5 py-1.5 rounded-lg bg-white dark:bg-[#161617] border border-black/[0.08] dark:border-white/[0.1] text-xs font-bold font-mono text-center text-[#1D1D1F] dark:text-[#F5F5F7] focus:outline-none focus:border-[#0071E3]"
                        />
                        <span className="text-xs font-mono text-[#86868B]">/</span>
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
                          className="w-full px-2 py-1.5 rounded-lg bg-white dark:bg-[#161617] border border-black/[0.08] dark:border-white/[0.1] text-xs font-mono text-center text-[#6E6E73] dark:text-[#A1A1A6] focus:outline-none focus:border-[#0071E3]"
                        />
                      </div>

                      <div className="col-span-6 sm:col-span-3 text-end text-xs font-mono text-[#6E6E73] dark:text-[#86868B]">
                        {state.lang === 'ar' ? 'الوزن' : state.lang === 'fr' ? 'Poids' : 'Weight'}:{' '}
                        <strong className="text-[#1D1D1F] dark:text-[#F5F5F7]">
                          {item.weight}%
                        </strong>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Inline Attendance Strip */}
            <div className="pt-4 border-t border-black/[0.06] dark:border-white/[0.08] flex flex-wrap items-center justify-between gap-3">
              <div className="text-xs font-semibold text-[#6E6E73] dark:text-[#86868B]">
                {dict.attendanceLabel}:{' '}
                <span
                  className={`font-mono font-bold ${
                    activeCourse.attendance < minSafeAtt
                      ? 'text-[#D70015] dark:text-[#FF453A]'
                      : 'text-[#248A3D] dark:text-[#30D158]'
                  }`}
                >
                  {activeCourse.attendance}%
                </span>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() =>
                    onUpdateAttendance(
                      activeCourse.code,
                      Math.max(0, (activeCourse.attendance ?? 100) - 2)
                    )
                  }
                  className="w-7 h-7 rounded-lg bg-[#F5F5F7] dark:bg-[#1D1D1F] border border-black/[0.08] dark:border-white/[0.1] flex items-center justify-center text-[#1D1D1F] dark:text-[#F5F5F7]"
                >
                  <Minus className="w-3.5 h-3.5" />
                </button>
                <FreeNumberInput
                  value={activeCourse.attendance ?? 100}
                  min={0}
                  max={100}
                  onChange={(v) => onUpdateAttendance(activeCourse.code, Math.round(v))}
                  className="w-14 text-center py-1 rounded-lg bg-[#F5F5F7] dark:bg-[#1D1D1F] border border-black/[0.08] dark:border-white/[0.1] text-xs font-bold font-mono text-[#1D1D1F] dark:text-[#F5F5F7]"
                />
                <button
                  type="button"
                  onClick={() =>
                    onUpdateAttendance(
                      activeCourse.code,
                      Math.min(100, (activeCourse.attendance ?? 100) + 2)
                    )
                  }
                  className="w-7 h-7 rounded-lg bg-[#F5F5F7] dark:bg-[#1D1D1F] border border-black/[0.08] dark:border-white/[0.1] flex items-center justify-center text-[#1D1D1F] dark:text-[#F5F5F7]"
                >
                  <Plus className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </section>

          {/* Right: Live Projection + Required Final Score Calculator */}
          <div className="xl:col-span-5 space-y-5">
            <section className="bg-white dark:bg-[#161617] border border-black/[0.08] dark:border-white/[0.1] rounded-2xl p-6 space-y-5">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-extrabold text-[#1D1D1F] dark:text-[#F5F5F7]">
                  {dict.performanceSummary}
                </h3>
                <Award className="w-4 h-4 text-[#0071E3] dark:text-[#2997FF]" />
              </div>

              <div className="grid grid-cols-3 gap-3 text-center">
                <div className="p-3.5 rounded-2xl bg-[#F5F5F7] dark:bg-[#1D1D1F]">
                  <p className="text-[11px] font-semibold text-[#6E6E73] dark:text-[#86868B]">
                    {dict.projected}
                  </p>
                  <p className="mt-1 text-2xl font-black font-mono text-[#1D1D1F] dark:text-[#F5F5F7]">
                    {metrics.projectedTotal}%
                  </p>
                </div>
                <div className="p-3.5 rounded-2xl bg-[#F5F5F7] dark:bg-[#1D1D1F]">
                  <p className="text-[11px] font-semibold text-[#6E6E73] dark:text-[#86868B]">
                    {dict.gradeLabel}
                  </p>
                  <p className={`mt-1 text-2xl font-black font-mono ${metrics.grade.colorClass}`}>
                    {metrics.grade.letter}
                  </p>
                </div>
                <div className="p-3.5 rounded-2xl bg-[#F5F5F7] dark:bg-[#1D1D1F]">
                  <p className="text-[11px] font-semibold text-[#6E6E73] dark:text-[#86868B]">
                    GPA
                  </p>
                  <p className="mt-1 text-2xl font-black font-mono text-[#0071E3] dark:text-[#2997FF]">
                    {metrics.grade.points.toFixed(2)}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => onApproveCourse(activeCourse.code)}
                className="w-full py-2.5 rounded-xl bg-[#248A3D] hover:bg-[#1F7A35] dark:bg-[#30D158] dark:hover:bg-[#28BD4D] text-white dark:text-black text-xs font-extrabold flex items-center justify-center gap-2 transition-colors"
              >
                <CheckCircle2 className="w-4 h-4" />
                <span>{dict.approveTransfer}</span>
              </button>
            </section>

            {/* Required on Final Calculator */}
            <section className="bg-white dark:bg-[#161617] border border-black/[0.08] dark:border-white/[0.1] rounded-2xl p-6 space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-sm font-extrabold text-[#1D1D1F] dark:text-[#F5F5F7]">
                    {dict.requiredFinalTitle}
                  </h3>
                  <p className="text-[11px] text-[#6E6E73] dark:text-[#86868B] font-mono mt-0.5">
                    {dict.courseworkLabel}: {courseworkEarned.toFixed(1)} / {courseworkWeight}
                  </p>
                </div>
                <Target className="w-4 h-4 text-[#0071E3] dark:text-[#2997FF]" />
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                {targets.map((t) => {
                  const neededWeighted = t.minPct - courseworkEarned;
                  const neededRaw =
                    finalWeight > 0 ? (neededWeighted / finalWeight) * finalMax : 0;
                  const secured = neededWeighted <= 0;
                  const impossible = neededWeighted > finalWeight;

                  return (
                    <div
                      key={t.letter}
                      className="p-3 rounded-xl bg-[#F5F5F7] dark:bg-[#1D1D1F] border border-black/[0.05] dark:border-white/[0.06]"
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-sm font-black font-mono text-[#1D1D1F] dark:text-[#F5F5F7]">
                          {t.letter}
                        </span>
                        <span className="text-[10px] font-mono text-[#86868B]">{t.minPct}%</span>
                      </div>
                      <div className="mt-1.5 text-xs font-bold font-mono">
                        {secured ? (
                          <span className="text-[#248A3D] dark:text-[#30D158] font-sans">
                            {dict.secured}
                          </span>
                        ) : impossible ? (
                          <span className="text-[#D70015] dark:text-[#FF453A] font-sans">
                            {dict.unreachable}
                          </span>
                        ) : (
                          <span className="text-[#0071E3] dark:text-[#2997FF]">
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
      <section className="bg-white dark:bg-[#161617] border border-black/[0.08] dark:border-white/[0.1] rounded-2xl p-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <Target className="w-4 h-4 text-[#0071E3] dark:text-[#2997FF]" />
              <h3 className="text-base font-extrabold text-[#1D1D1F] dark:text-[#F5F5F7]">
                {dict.targetGpaTitle}
              </h3>
            </div>
            <p className="text-xs text-[#6E6E73] dark:text-[#86868B]">{dict.targetGpaSub}</p>
          </div>

          <div className="flex flex-wrap items-center gap-4">
            <label className="block">
              <span className="block text-[11px] font-semibold text-[#6E6E73] dark:text-[#86868B] mb-1">
                {dict.targetGpaInputLbl} (0 - {stats.maxGpa.toFixed(1)})
              </span>
              <FreeNumberInput
                value={safeTarget}
                min={0}
                max={stats.maxGpa}
                onChange={setTargetGpa}
                className="w-28 px-3 py-2 rounded-xl bg-[#F5F5F7] dark:bg-[#1D1D1F] border border-black/[0.08] dark:border-white/[0.1] text-sm font-black font-mono text-[#1D1D1F] dark:text-[#F5F5F7] focus:outline-none focus:border-[#0071E3]"
              />
            </label>

            <div className="px-4 py-2.5 rounded-xl bg-[#F5F5F7] dark:bg-[#1D1D1F] border border-black/[0.06] dark:border-white/[0.08] min-w-[200px]">
              <p className="text-[11px] font-semibold text-[#6E6E73] dark:text-[#86868B]">
                {dict.targetGpaNeeded} ({futureCh} {dict.chShort})
              </p>
              <div className="mt-0.5 text-sm font-black font-mono">
                {requiredFutureGpa === null ? (
                  <span className="text-[#6E6E73] dark:text-[#86868B] font-sans text-xs font-semibold">
                    {dict.targetGpaNoRemaining}
                  </span>
                ) : requiredFutureGpa <= 0 ? (
                  <span className="text-[#248A3D] dark:text-[#30D158] font-sans text-xs font-bold">
                    {dict.targetGpaAchieved}
                  </span>
                ) : requiredFutureGpa > stats.maxGpa ? (
                  <span className="text-[#D70015] dark:text-[#FF453A] font-sans text-xs font-bold">
                    {dict.targetGpaImpossible} ({requiredFutureGpa.toFixed(2)})
                  </span>
                ) : (
                  <span className="text-[#0071E3] dark:text-[#2997FF] text-lg">
                    {requiredFutureGpa.toFixed(2)}{' '}
                    <span className="text-xs text-[#86868B]">/ {stats.maxGpa.toFixed(2)}</span>
                  </span>
                )}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Completed Archive */}
      <section className="bg-white dark:bg-[#161617] border border-black/[0.08] dark:border-white/[0.1] rounded-2xl p-6">
        <div className="mb-4">
          <h3 className="text-base font-extrabold text-[#1D1D1F] dark:text-[#F5F5F7]">
            {dict.archiveTitle}
          </h3>
          <p className="text-xs text-[#6E6E73] dark:text-[#86868B] mt-0.5">{dict.archiveSub}</p>
        </div>

        {state.completedArchive.length === 0 ? (
          <p className="text-xs text-[#6E6E73] dark:text-[#86868B] py-4">{dict.archiveEmpty}</p>
        ) : (
          <div className="divide-y divide-black/[0.06] dark:divide-white/[0.08]">
            {state.completedArchive.map((item) => (
              <div
                key={item.code}
                className="py-3 first:pt-1 last:pb-1 flex flex-wrap items-center justify-between gap-3"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-bold font-mono text-[#0071E3] dark:text-[#2997FF]">
                      {item.code}
                    </span>
                    <span className="text-sm font-bold text-[#1D1D1F] dark:text-[#F5F5F7] truncate">
                      {item.name}
                    </span>
                    <span className="text-[11px] font-mono text-[#86868B]">
                      ({item.ch} {dict.chShort})
                    </span>
                  </div>
                  {item.term && (
                    <p className="text-[11px] text-[#86868B] mt-0.5">{item.term}</p>
                  )}
                </div>

                <div className="flex items-center gap-2">
                  <span className="px-2.5 py-1 rounded-lg bg-[#248A3D]/10 dark:bg-[#30D158]/15 text-[#248A3D] dark:text-[#30D158] text-xs font-extrabold font-mono">
                    {item.finalLetter || dict.passedNoGrade}
                    {typeof item.finalScore === 'number' ? ` · ${item.finalScore}%` : ''}
                  </span>
                  <button
                    type="button"
                    onClick={() => onEditCompleted(item)}
                    className="p-2 rounded-lg bg-[#F5F5F7] dark:bg-[#1D1D1F] hover:bg-black/[0.06] dark:hover:bg-white/[0.1] text-[#6E6E73] dark:text-[#A1A1A6]"
                    title={dict.editLabel}
                  >
                    <Pencil className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onUndoCompleted(item.code)}
                    className="p-2 rounded-lg bg-[#F5F5F7] dark:bg-[#1D1D1F] hover:bg-black/[0.06] dark:hover:bg-white/[0.1] text-[#6E6E73] dark:text-[#A1A1A6]"
                    title={dict.undoLabel}
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
