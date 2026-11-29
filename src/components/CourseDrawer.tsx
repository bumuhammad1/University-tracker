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
      className="fixed inset-0 z-50 flex justify-end bg-black/45 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md h-full bg-white dark:bg-[#161617] border-s border-black/[0.08] dark:border-white/[0.1] flex flex-col shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-6 py-4 border-b border-black/[0.06] dark:border-white/[0.08] flex items-center justify-between gap-3">
          <div className="min-w-0">
            <span className="text-xs font-bold font-mono text-[#0071E3] dark:text-[#2997FF]">
              {course.code} · {course.ch} {dict.chShort}
            </span>
            <h3 className="text-base font-extrabold text-[#1D1D1F] dark:text-[#F5F5F7] truncate">
              {course.name}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-black/[0.05] dark:bg-white/[0.08] flex items-center justify-center text-[#6E6E73] dark:text-[#A1A1A6]"
            aria-label="Close"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Summary KPI Strip */}
        <div className="px-6 py-4 bg-[#F5F5F7] dark:bg-[#1D1D1F] border-b border-black/[0.06] dark:border-white/[0.08] grid grid-cols-3 gap-3 text-center">
          <div>
            <p className="text-[11px] font-semibold text-[#6E6E73] dark:text-[#86868B]">
              {dict.projected}
            </p>
            <p className="text-xl font-black font-mono text-[#1D1D1F] dark:text-[#F5F5F7]">
              {metrics.projectedTotal}%
            </p>
          </div>
          <div>
            <p className="text-[11px] font-semibold text-[#6E6E73] dark:text-[#86868B]">
              {dict.gradeLabel}
            </p>
            <p className={`text-xl font-black font-mono ${metrics.grade.colorClass}`}>
              {metrics.grade.letter}
            </p>
          </div>
          <div>
            <p className="text-[11px] font-semibold text-[#6E6E73] dark:text-[#86868B]">GPA</p>
            <p className="text-xl font-black font-mono text-[#0071E3] dark:text-[#2997FF]">
              {metrics.grade.points.toFixed(2)}
            </p>
          </div>
        </div>

        {/* Scrollable Items */}
        <div className="flex-1 overflow-y-auto p-6 space-y-4">
          {course.items.map((item, idx) => {
            const max = Number(item.max) || 1;
            const score = Math.min(Math.max(Number(item.score) || 0, 0), max);

            return (
              <div
                key={item.id + idx}
                className="p-3.5 rounded-2xl bg-[#F5F5F7]/70 dark:bg-[#1D1D1F] border border-black/[0.06] dark:border-white/[0.08] space-y-2.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold text-[#1D1D1F] dark:text-[#F5F5F7]">
                    {item.name}
                  </span>
                  <div className="flex items-center gap-1.5">
                    <FreeNumberInput
                      value={score}
                      min={0}
                      max={max}
                      onChange={(v) => onUpdateItem(course.code, idx, { score: v })}
                      className="w-16 text-center py-1 rounded-lg bg-white dark:bg-[#161617] border border-black/[0.08] dark:border-white/[0.1] text-xs font-bold font-mono text-[#1D1D1F] dark:text-[#F5F5F7]"
                    />
                    <span className="text-xs font-mono text-[#86868B]">/ {max}</span>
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

          {/* Attendance Quick Control */}
          <div className="p-4 rounded-2xl bg-[#F5F5F7]/70 dark:bg-[#1D1D1F] border border-black/[0.06] dark:border-white/[0.08] flex items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <UserCheck className="w-4 h-4 text-[#0071E3] dark:text-[#2997FF]" />
              <span className="text-xs font-bold text-[#1D1D1F] dark:text-[#F5F5F7]">
                {dict.attendanceLabel}:{' '}
                <span
                  className={`font-mono ${
                    att < minSafeAtt
                      ? 'text-[#D70015] dark:text-[#FF453A]'
                      : 'text-[#248A3D] dark:text-[#30D158]'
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
                className="w-7 h-7 rounded-lg bg-white dark:bg-[#161617] border border-black/[0.08] dark:border-white/[0.1] flex items-center justify-center text-[#1D1D1F] dark:text-[#F5F5F7]"
              >
                <Minus className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => onUpdateAttendance(course.code, Math.min(100, att + 2))}
                className="w-7 h-7 rounded-lg bg-white dark:bg-[#161617] border border-black/[0.08] dark:border-white/[0.1] flex items-center justify-center text-[#1D1D1F] dark:text-[#F5F5F7]"
              >
                <Plus className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>

        {/* Footer Action */}
        <div className="p-4 border-t border-black/[0.06] dark:border-white/[0.08]">
          <button
            type="button"
            onClick={() => {
              onApproveCourse(course.code);
              onClose();
            }}
            className="w-full py-2.5 rounded-xl bg-[#248A3D] hover:bg-[#1F7A35] dark:bg-[#30D158] dark:hover:bg-[#28BD4D] text-white dark:text-black text-xs font-extrabold flex items-center justify-center gap-2 transition-colors"
          >
            <CheckCircle2 className="w-4 h-4" />
            <span>{dict.approveTransfer}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
