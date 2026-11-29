import { CheckCircle2, Minus, Plus, UserCheck, X } from 'lucide-react';
import type { LocaleDict } from '../locales';
import type { ActiveCourse, AppState } from '../types/academic';
import { calcCourseMetrics } from '../utils/academicEngine';
import { FreeNumberInput } from './FreeNumberInput';

interface CourseDrawerProps {
  course: ActiveCourse | null;
  state: AppState;
  dict: LocaleDict;
  onClose: () => void;
  onUpdateItem: (
    code: string,
    itemIndex: number,
    patch: Partial<ActiveCourse['items'][number]>
  ) => void;
  onUpdateAttendance: (code: string, value: number) => void;
  onApproveCourse: (code: string) => void;
}

export function CourseDrawer({
  course,
  state,
  dict,
  onClose,
  onUpdateItem,
  onUpdateAttendance,
  onApproveCourse,
}: CourseDrawerProps) {
  if (!course) return null;

  const metrics = calcCourseMetrics(course, state.config.scale);
  const absenceLimit = Number(state.config.absenceLimit) || 25;
  const minSafeAtt = Math.max(0, 100 - absenceLimit);
  const att = Math.min(100, Math.max(0, Number(course.attendance ?? 100)));

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-slate-950/55 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md h-full bg-white dark:bg-[#111827] border-s border-slate-200 dark:border-slate-800 flex flex-col shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-900/60 flex items-center justify-between gap-3">
          <div className="min-w-0">
            <span className="text-xs font-bold font-mono text-[#1E40AF] dark:text-[#60A5FA]">
              {course.code} · {course.ch} {dict.chShort}
            </span>
            <h3 className="text-base font-bold text-slate-900 dark:text-slate-100 truncate mt-0.5">
              {course.name}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-md bg-white dark:bg-[#111827] hover:bg-slate-100 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-700 flex items-center justify-center text-slate-500 dark:text-slate-400 transition-colors shrink-0"
            aria-label="Close"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Summary KPI Strip */}
        <div className="bg-slate-50/60 dark:bg-slate-900/40 border-b border-slate-200 dark:border-slate-800 grid grid-cols-3 divide-x rtl:divide-x-reverse divide-slate-200 dark:divide-slate-800 text-center">
          <div className="py-3.5 px-2">
            <p className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
              {dict.projected}
            </p>
            <p className="mt-0.5 text-xl font-extrabold font-mono tabular-nums text-slate-900 dark:text-slate-100">
              {metrics.projectedTotal}%
            </p>
          </div>
          <div className="py-3.5 px-2">
            <p className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
              {dict.gradeLabel}
            </p>
            <p className={`mt-0.5 text-xl font-extrabold font-mono ${metrics.grade.colorClass}`}>
              {metrics.grade.letter}
            </p>
          </div>
          <div className="py-3.5 px-2">
            <p className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">GPA</p>
            <p className="mt-0.5 text-xl font-extrabold font-mono tabular-nums text-[#1E40AF] dark:text-[#60A5FA]">
              {metrics.grade.points.toFixed(2)}
            </p>
          </div>
        </div>

        {/* Scrollable Items */}
        <div className="flex-1 overflow-y-auto px-5 py-4 space-y-4">
          <div className="divide-y divide-slate-200 dark:divide-slate-800 border border-slate-200 dark:border-slate-800 rounded-lg bg-white dark:bg-[#111827]">
            {course.items.map((item, idx) => {
              const max = Number(item.max) || 1;
              const score = Math.min(Math.max(Number(item.score) || 0, 0), max);

              return (
                <div key={item.id + idx} className="p-3.5 space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-slate-900 dark:text-slate-100">
                      {item.name}
                    </span>
                    <div className="flex items-center gap-1.5">
                      <FreeNumberInput
                        value={score}
                        min={0}
                        max={max}
                        onChange={(v) => onUpdateItem(course.code, idx, { score: v })}
                        className="w-16 text-center py-1 rounded-md bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs font-bold font-mono text-slate-900 dark:text-slate-100 focus:outline-none focus:border-[#1B365D] dark:focus:border-[#3B82F6]"
                      />
                      <span className="text-xs font-mono text-slate-400">/ {max}</span>
                    </div>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={max}
                    step={0.5}
                    value={score}
                    onChange={(e) =>
                      onUpdateItem(course.code, idx, { score: Number(e.target.value) })
                    }
                    className="w-full"
                  />
                </div>
              );
            })}
          </div>

          {/* Attendance Quick Control */}
          <div className="p-3.5 rounded-lg bg-slate-50/70 dark:bg-slate-900/50 border border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <UserCheck className="w-4 h-4 text-[#1B365D] dark:text-[#60A5FA]" />
              <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                {dict.attendanceLabel}:{' '}
                <span
                  className={`font-mono font-bold tabular-nums ${
                    att < minSafeAtt
                      ? 'text-red-700 dark:text-red-400'
                      : 'text-emerald-700 dark:text-emerald-400'
                  }`}
                >
                  {att}%
                </span>
              </span>
            </div>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => onUpdateAttendance(course.code, Math.max(0, att - 2))}
                className="w-7 h-7 rounded-md bg-white dark:bg-[#111827] hover:bg-slate-100 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-700 flex items-center justify-center text-slate-700 dark:text-slate-200"
              >
                <Minus className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => onUpdateAttendance(course.code, Math.min(100, att + 2))}
                className="w-7 h-7 rounded-md bg-white dark:bg-[#111827] hover:bg-slate-100 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-700 flex items-center justify-center text-slate-700 dark:text-slate-200"
              >
                <Plus className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>

        {/* Footer Action */}
        <div className="p-4 border-t border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/50">
          <button
            type="button"
            onClick={() => {
              onApproveCourse(course.code);
              onClose();
            }}
            className="w-full py-2.5 rounded-md bg-emerald-700 hover:bg-emerald-800 dark:bg-emerald-600 dark:hover:bg-emerald-500 text-white text-xs font-semibold flex items-center justify-center gap-2 transition-colors"
          >
            <CheckCircle2 className="w-4 h-4" />
            <span>{dict.approveTransfer}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
