import { CheckCircle2, Minus, Plus, UserCheck, X } from 'lucide-react';
import type { I18nDict } from '../data/i18n';
import type { ActiveCourse, AppState } from '../types/academic';
import { calcCourseMetrics } from '../utils/academicEngine';
import { FinalTargetTable } from './SimulatorView';

interface CourseDrawerProps {
  course: ActiveCourse | null;
  state: AppState;
  dict: I18nDict;
  onClose: () => void;
  onOpenFullSimulator: (code: string) => void;
  onUpdateItemScore: (code: string, idx: number, score: number) => void;
  onToggleItemGraded: (code: string, idx: number) => void;
  onSetAttendance: (code: string, value: number) => void;
  onToggleExcuse: (code: string) => void;
  onApproveCourse: (code: string) => void;
}

export function CourseDrawer({
  course,
  state,
  dict,
  onClose,
  onOpenFullSimulator,
  onUpdateItemScore,
  onToggleItemGraded,
  onSetAttendance,
  onToggleExcuse,
  onApproveCourse,
}: CourseDrawerProps) {
  if (!course) return null;

  const isAr = state.lang === 'ar';
  const m = calcCourseMetrics(course, state.config.scale);
  const minSafeAtt = 100 - (Number(state.config.absenceLimit) || 25);
  const att = Number(course.attendance ?? 100);
  const attSafe = att >= minSafeAtt;
  const title = isAr ? course.nameAr : course.nameEn || course.nameAr;

  return (
    <div className="fixed inset-0 z-50 flex justify-end" role="dialog" aria-modal="true">
      <div
        onClick={onClose}
        className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs"
        aria-hidden="true"
      />
      <div className="relative w-full max-w-lg bg-white dark:bg-[#10141C] border-s border-slate-200 dark:border-white/10 shadow-2xl flex flex-col z-10 h-full">
        {/* Header */}
        <div className="px-5 py-4 border-b border-slate-200 dark:border-white/[0.08] flex items-center justify-between gap-3">
          <div className="min-w-0">
            <p className="text-xs font-extrabold text-amber-600 dark:text-amber-400 font-num">
              {course.code} · {course.ch} {dict.chUnit}
            </p>
            <h3 className="text-base font-extrabold text-slate-900 dark:text-white truncate mt-0.5">
              {title}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close drawer"
            className="w-9 h-9 rounded-xl bg-slate-100 dark:bg-white/[0.06] hover:bg-slate-200 dark:hover:bg-white/[0.1] text-slate-600 dark:text-slate-300 flex items-center justify-center shrink-0 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-5 space-y-5">
          {/* Summary */}
          <div className="grid grid-cols-3 gap-2 text-center py-3 rounded-xl bg-slate-50 dark:bg-[#0B0E14] border border-slate-200 dark:border-white/[0.07]">
            <div>
              <span className="block text-[11px] text-slate-500 dark:text-slate-400">
                {isAr ? 'المرصود' : 'Graded'}
              </span>
              <span className="text-base font-extrabold text-emerald-600 dark:text-emerald-400 font-num">
                {m.guaranteedScore}/{m.guaranteedWeight}
              </span>
            </div>
            <div className="border-x border-slate-200 dark:border-white/[0.07]">
              <span className="block text-[11px] text-slate-500 dark:text-slate-400">
                {isAr ? 'المتوقع' : 'Projected'}
              </span>
              <span className="text-base font-extrabold text-slate-900 dark:text-white font-num">
                {m.projectedTotal}%
              </span>
            </div>
            <div>
              <span className="block text-[11px] text-slate-500 dark:text-slate-400">
                {isAr ? 'التقدير' : 'Grade'}
              </span>
              <span className={`text-base font-extrabold font-num ${m.grade.colorClass}`}>
                {m.grade.letter} ({m.grade.points.toFixed(1)})
              </span>
            </div>
          </div>

          {/* Attendance */}
          <div className="space-y-2.5 pb-4 border-b border-slate-200 dark:border-white/[0.08]">
            <div className="flex items-center justify-between text-xs">
              <span className="font-extrabold text-slate-900 dark:text-white flex items-center gap-1.5">
                <UserCheck
                  className={`w-4 h-4 ${attSafe ? 'text-emerald-500' : 'text-rose-500'}`}
                />
                <span>{isAr ? 'نسبة الحضور في المقرر' : 'Course Attendance'}</span>
              </span>
              <span
                className={`font-num font-extrabold ${
                  attSafe
                    ? 'text-emerald-600 dark:text-emerald-400'
                    : 'text-rose-600 dark:text-rose-400'
                }`}
              >
                {att}% ({isAr ? `الحد ${minSafeAtt}%` : `Min ${minSafeAtt}%`})
              </span>
            </div>
            <div className="flex items-center gap-3">
              <input
                type="range"
                min={0}
                max={100}
                step={1}
                value={att}
                onChange={(e) => onSetAttendance(course.code, Number(e.target.value))}
                className="flex-1 bg-slate-200 dark:bg-slate-700"
              />
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => onSetAttendance(course.code, Math.max(0, att - 1))}
                  className="w-7 h-7 rounded-lg bg-slate-100 dark:bg-white/[0.07] text-slate-700 dark:text-white flex items-center justify-center"
                >
                  <Minus className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => onSetAttendance(course.code, Math.min(100, att + 1))}
                  className="w-7 h-7 rounded-lg bg-slate-100 dark:bg-white/[0.07] text-slate-700 dark:text-white flex items-center justify-center"
                >
                  <Plus className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
            <label className="inline-flex items-center gap-2 cursor-pointer text-xs text-slate-500 dark:text-slate-400">
              <input
                type="checkbox"
                checked={course.pendingExcuse}
                onChange={() => onToggleExcuse(course.code)}
                className="accent-amber-500 w-3.5 h-3.5"
              />
              <span>
                {isAr
                  ? course.excuseNoteAr || 'عذر غياب قيد المراجعة'
                  : course.excuseNoteEn || 'Pending excuse under review'}
              </span>
            </label>
          </div>

          {/* Sliders */}
          <div className="divide-y divide-slate-200/80 dark:divide-white/[0.07]">
            {course.items.map((item, idx) => {
              const itemName = isAr ? item.nameAr : item.nameEn || item.nameAr;
              const weighted = (
                ((Number(item.score) || 0) / (Number(item.max) || 1)) *
                (Number(item.weight) || 0)
              ).toFixed(1);

              return (
                <div key={item.id + idx} className="py-3.5 first:pt-0 space-y-2">
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <div className="flex items-center gap-2 min-w-0">
                      <button
                        type="button"
                        onClick={() => onToggleItemGraded(course.code, idx)}
                        className={`px-2 py-0.5 rounded-md text-[11px] font-bold shrink-0 ${
                          item.graded
                            ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-400'
                            : 'bg-slate-100 dark:bg-white/[0.06] text-slate-600 dark:text-slate-300'
                        }`}
                      >
                        {item.graded ? (isAr ? 'مرصود' : 'Graded') : isAr ? 'متوقع' : 'Sim'}
                      </button>
                      <span className="font-semibold text-slate-800 dark:text-slate-100 truncate">
                        {itemName}
                      </span>
                    </div>
                    <span className="font-num text-slate-500 dark:text-slate-400 shrink-0">
                      {weighted} / {item.weight}%
                    </span>
                  </div>

                  <div className="flex items-center gap-3">
                    <input
                      type="range"
                      min={0}
                      max={item.max}
                      step={0.5}
                      value={item.score}
                      onChange={(e) =>
                        onUpdateItemScore(course.code, idx, Number(e.target.value))
                      }
                      className="flex-1 bg-slate-200 dark:bg-slate-700"
                    />
                    <div className="flex items-center gap-1 bg-slate-50 dark:bg-[#0B0E14] border border-slate-200 dark:border-white/10 rounded-lg px-2 py-1 shrink-0">
                      <input
                        type="number"
                        min={0}
                        max={item.max}
                        step={0.5}
                        value={item.score}
                        onChange={(e) =>
                          onUpdateItemScore(course.code, idx, Number(e.target.value))
                        }
                        className="w-11 bg-transparent text-center text-xs font-extrabold text-slate-900 dark:text-white font-num focus:outline-none"
                      />
                      <span className="text-[10px] text-slate-400 font-num">/{item.max}</span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Target Final Exam Table */}
          <FinalTargetTable course={course} scale={state.config.scale} lang={state.lang} />
        </div>

        {/* Footer */}
        <div className="px-5 py-3.5 border-t border-slate-200 dark:border-white/[0.08] bg-slate-50 dark:bg-[#0B0E14] flex items-center gap-3">
          <button
            type="button"
            onClick={() => {
              onOpenFullSimulator(course.code);
              onClose();
            }}
            className="px-4 py-2.5 rounded-xl bg-white dark:bg-[#12161F] border border-slate-200 dark:border-white/10 text-xs font-bold text-slate-700 dark:text-slate-200 whitespace-nowrap"
          >
            {dict.openFullSim}
          </button>
          <button
            type="button"
            onClick={() => {
              onApproveCourse(course.code);
              onClose();
            }}
            className="flex-1 py-2.5 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-extrabold flex items-center justify-center gap-2 transition-colors"
          >
            <CheckCircle2 className="w-4 h-4" />
            <span>{dict.approveTransfer}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
