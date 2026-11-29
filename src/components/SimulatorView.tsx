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
import type { I18nDict } from '../data/i18n';
import type { ActiveCourse, AppState, CompletedArchiveItem } from '../types/academic';
import { calcCourseMetrics, getGradeInfo } from '../utils/academicEngine';

interface SimulatorViewProps {
  state: AppState;
  dict: I18nDict;
  onSelectCourse: (code: string) => void;
  onOpenAddCourse: () => void;
  onUpdateItemScore: (code: string, idx: number, score: number) => void;
  onToggleItemGraded: (code: string, idx: number) => void;
  onAddAssessmentItem: (code: string) => void;
  onDeleteAssessmentItem: (code: string, idx: number) => void;
  onDeleteActiveCourse: (code: string) => void;
  onSetAttendance: (code: string, value: number) => void;
  onToggleExcuse: (code: string) => void;
  onApproveCourse: (code: string) => void;
  onOpenEditCompleted: (item: CompletedArchiveItem) => void;
  onUndoCompleted: (code: string, restoreToActive: boolean) => void;
}

export function FinalTargetTable({
  course,
  scale,
  lang,
}: {
  course: ActiveCourse;
  scale: AppState['config']['scale'];
  lang: AppState['lang'];
}) {
  const isAr = lang === 'ar';
  const finalItem =
    course.items.find((i) => i.id === 'final') || course.items[course.items.length - 1];
  if (!finalItem) return null;

  let nonFinalWeighted = 0;
  for (const it of course.items) {
    if (it !== finalItem) {
      nonFinalWeighted += ((Number(it.score) || 0) / (Number(it.max) || 1)) * (Number(it.weight) || 0);
    }
  }

  const targets =
    scale === 'minus'
      ? [
          { l: 'A', min: 93 },
          { l: 'A-', min: 90 },
          { l: 'B+', min: 87 },
          { l: 'B', min: 83 },
          { l: 'C+', min: 77 },
        ]
      : [
          { l: 'A', min: 90 },
          { l: 'B+', min: 85 },
          { l: 'B', min: 80 },
          { l: 'C+', min: 75 },
          { l: 'C', min: 70 },
        ];

  return (
    <div className="bg-white dark:bg-[#12161F] border border-slate-200 dark:border-white/[0.08] rounded-2xl p-5 space-y-3">
      <div className="flex items-center justify-between gap-2">
        <h4 className="text-sm font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
          <Target className="w-4 h-4 text-sky-500" />
          <span>{isAr ? 'كم أحتاج في الفاينل؟' : 'Required Final Exam Score'}</span>
        </h4>
        <span className="text-xs text-slate-500 dark:text-slate-400 font-num">
          {isAr ? `أعمال السنة: ${nonFinalWeighted.toFixed(1)}` : `Coursework: ${nonFinalWeighted.toFixed(1)}`}
        </span>
      </div>

      <div className="divide-y divide-slate-200/80 dark:divide-white/[0.07]">
        {targets.map((t) => {
          const neededWeighted = t.min - nonFinalWeighted;
          const neededRaw =
            (neededWeighted / (Number(finalItem.weight) || 1)) * (Number(finalItem.max) || 40);

          let statusEl;
          if (neededRaw <= 0) {
            statusEl = (
              <span className="text-emerald-600 dark:text-emerald-400 font-bold text-xs">
                {isAr ? 'مضمون مسبقاً' : 'Secured'}
              </span>
            );
          } else if (neededRaw > finalItem.max) {
            statusEl = (
              <span className="text-rose-600 dark:text-rose-400 font-bold text-xs">
                {isAr ? 'غير متاح' : 'Unreachable'}
              </span>
            );
          } else {
            statusEl = (
              <span className="text-amber-600 dark:text-amber-400 font-extrabold text-xs font-num">
                {neededRaw.toFixed(1)} / {finalItem.max}
              </span>
            );
          }

          return (
            <div key={t.l} className="flex items-center justify-between py-2.5 text-xs">
              <div className="flex items-center gap-2 font-num">
                <span className="w-7 text-start font-extrabold text-slate-900 dark:text-white">
                  {t.l}
                </span>
                <span className="text-slate-500 dark:text-slate-400">({t.min}%+)</span>
              </div>
              {statusEl}
            </div>
          );
        })}
      </div>
    </div>
  );
}

export function SimulatorView({
  state,
  dict,
  onSelectCourse,
  onOpenAddCourse,
  onUpdateItemScore,
  onToggleItemGraded,
  onAddAssessmentItem,
  onDeleteAssessmentItem,
  onDeleteActiveCourse,
  onSetAttendance,
  onToggleExcuse,
  onApproveCourse,
  onOpenEditCompleted,
  onUndoCompleted,
}: SimulatorViewProps) {
  const isAr = state.lang === 'ar';
  const minSafeAtt = 100 - (Number(state.config.absenceLimit) || 25);

  const selectedCourse =
    state.activeCourses.find((c) => c.code === state.selectedSimCode) || state.activeCourses[0];

  const totalArchivedCh = state.completedArchive.reduce((sum, a) => sum + (Number(a.ch) || 0), 0);

  return (
    <div className="space-y-6">
      {/* Toolbar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white dark:bg-[#12161F] border border-slate-200 dark:border-white/[0.08] rounded-2xl p-5">
        <div>
          <h2 className="text-lg font-extrabold text-slate-900 dark:text-white">
            {isAr ? 'محاكي الدرجات وحاسبة الاختبار النهائي' : 'Grade Simulator & Final Exam Calculator'}
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">{dict.simulatorSub}</p>
        </div>
        <button
          type="button"
          onClick={onOpenAddCourse}
          className="px-4 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-extrabold flex items-center justify-center gap-2 transition-colors whitespace-nowrap shrink-0"
        >
          <Plus className="w-4 h-4" />
          <span>{dict.addCourse}</span>
        </button>
      </div>

      {/* Course Selector Tabs */}
      {state.activeCourses.length > 0 && (
        <div className="flex items-center gap-2 overflow-x-auto pb-1">
          {state.activeCourses.map((c) => {
            const active = selectedCourse && c.code === selectedCourse.code;
            const label = isAr ? `${c.code} · ${c.nameAr}` : `${c.code} · ${c.nameEn || c.nameAr}`;
            return (
              <button
                key={c.code}
                type="button"
                onClick={() => onSelectCourse(c.code)}
                className={`px-4 py-2 rounded-xl text-xs font-bold whitespace-nowrap transition-colors shrink-0 ${
                  active
                    ? 'bg-amber-500 text-slate-950'
                    : 'bg-white dark:bg-[#12161F] text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-white/[0.08] hover:border-amber-500/50'
                }`}
              >
                {label}
              </button>
            );
          })}
        </div>
      )}

      {/* Workspace */}
      {!selectedCourse ? (
        <div className="bg-white dark:bg-[#12161F] border border-slate-200 dark:border-white/[0.08] rounded-2xl p-10 text-center space-y-3">
          <SlidersHorizontal className="w-8 h-8 text-amber-500 mx-auto" />
          <h3 className="text-base font-extrabold text-slate-900 dark:text-white">
            {isAr ? 'لا توجد مقررات نشطة في المحاكي' : 'No Active Courses in Simulator'}
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 max-w-md mx-auto">
            {isAr
              ? 'أضف مقرراتك المسجلة هذا الفصل لمحاكاة درجاتك وحساب الدرجة المطلوبة في الفاينل، أو راجع المواد المكتملة بالأسفل.'
              : 'Add your enrolled courses to simulate grades and required finals, or manage completed courses below.'}
          </p>
          <button
            type="button"
            onClick={onOpenAddCourse}
            className="px-5 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-extrabold transition-colors"
          >
            + {dict.addCourse}
          </button>
        </div>
      ) : (
        (() => {
          const m = calcCourseMetrics(selectedCourse, state.config.scale);
          const att = Number(selectedCourse.attendance ?? 100);
          const attSafe = att >= minSafeAtt;

          return (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              {/* Sliders Column */}
              <div className="lg:col-span-7 bg-white dark:bg-[#12161F] border border-slate-200 dark:border-white/[0.08] rounded-2xl p-6 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-200/80 dark:border-white/[0.08]">
                  <div>
                    <p className="text-xs font-bold text-amber-600 dark:text-amber-400 font-num">
                      {selectedCourse.code} · {selectedCourse.ch} {dict.chUnit}
                    </p>
                    <h3 className="text-lg font-extrabold text-slate-900 dark:text-white mt-0.5">
                      {isAr ? selectedCourse.nameAr : selectedCourse.nameEn || selectedCourse.nameAr}
                    </h3>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => onAddAssessmentItem(selectedCourse.code)}
                      className="px-3 py-1.5 rounded-xl bg-slate-100 dark:bg-white/[0.06] hover:bg-slate-200 dark:hover:bg-white/[0.1] text-xs font-bold text-sky-600 dark:text-sky-400 transition-colors whitespace-nowrap"
                    >
                      + {isAr ? 'بند تقييم' : 'Add Item'}
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteActiveCourse(selectedCourse.code)}
                      title={dict.deleteLabel}
                      className="w-8 h-8 rounded-xl bg-rose-500/10 hover:bg-rose-500/20 text-rose-600 dark:text-rose-400 flex items-center justify-center transition-colors"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                <div className="divide-y divide-slate-200/80 dark:divide-white/[0.07]">
                  {selectedCourse.items.map((item, idx) => {
                    const itemName = isAr ? item.nameAr : item.nameEn || item.nameAr;
                    const weighted = (
                      ((Number(item.score) || 0) / (Number(item.max) || 1)) *
                      (Number(item.weight) || 0)
                    ).toFixed(1);

                    return (
                      <div key={item.id + idx} className="py-4 first:pt-1 last:pb-1 space-y-2.5">
                        <div className="flex items-center justify-between gap-2">
                          <div className="min-w-0 flex items-center gap-2.5">
                            <button
                              type="button"
                              onClick={() => onToggleItemGraded(selectedCourse.code, idx)}
                              className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition-colors whitespace-nowrap shrink-0 ${
                                item.graded
                                  ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-400'
                                  : 'bg-slate-100 dark:bg-white/[0.06] text-slate-600 dark:text-slate-300'
                              }`}
                            >
                              {item.graded
                                ? isAr
                                  ? 'مرصود'
                                  : 'Graded'
                                : isAr
                                  ? 'متوقع'
                                  : 'Simulated'}
                            </button>
                            <span className="text-sm font-semibold text-slate-800 dark:text-slate-100 truncate">
                              {itemName}
                            </span>
                          </div>
                          <div className="flex items-center gap-2 shrink-0">
                            <span className="text-xs font-bold text-slate-500 dark:text-slate-400 font-num">
                              {weighted} / {item.weight}%
                            </span>
                            {selectedCourse.items.length > 1 && (
                              <button
                                type="button"
                                onClick={() => onDeleteAssessmentItem(selectedCourse.code, idx)}
                                className="text-slate-400 hover:text-rose-500 transition-colors p-1"
                                aria-label="Remove assessment item"
                              >
                                <X className="w-3.5 h-3.5" />
                              </button>
                            )}
                          </div>
                        </div>

                        <div className="flex items-center gap-3">
                          <input
                            type="range"
                            min={0}
                            max={item.max}
                            step={0.5}
                            value={item.score}
                            onChange={(e) =>
                              onUpdateItemScore(selectedCourse.code, idx, Number(e.target.value))
                            }
                            className="flex-1 bg-slate-200 dark:bg-slate-700"
                          />
                          <div className="flex items-center gap-1 bg-slate-50 dark:bg-[#0B0E14] border border-slate-200 dark:border-white/10 rounded-xl px-2.5 py-1 shrink-0">
                            <input
                              type="number"
                              min={0}
                              max={item.max}
                              step={0.5}
                              value={item.score}
                              onChange={(e) =>
                                onUpdateItemScore(selectedCourse.code, idx, Number(e.target.value))
                              }
                              className="w-12 bg-transparent text-center text-xs font-extrabold text-slate-900 dark:text-white font-num focus:outline-none"
                            />
                            <span className="text-[11px] text-slate-400 font-num">/{item.max}</span>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Right Column: Summary + Attendance + Target Table */}
              <div className="lg:col-span-5 space-y-5">
                <div className="bg-white dark:bg-[#12161F] border border-slate-200 dark:border-white/[0.08] rounded-2xl p-6 space-y-5">
                  <h4 className="text-sm font-extrabold text-slate-900 dark:text-white">
                    {isAr ? 'ملخص الأداء والتقدير المتوقع' : 'Performance Summary'}
                  </h4>

                  <div className="grid grid-cols-3 gap-3 text-center py-2 border-y border-slate-200/80 dark:border-white/[0.08]">
                    <div>
                      <span className="block text-[11px] text-slate-500 dark:text-slate-400">
                        {isAr ? 'المرصود' : 'Graded'}
                      </span>
                      <span className="text-lg font-extrabold text-emerald-600 dark:text-emerald-400 font-num mt-0.5 block">
                        {m.guaranteedScore}/{m.guaranteedWeight}
                      </span>
                    </div>
                    <div className="border-x border-slate-200/80 dark:border-white/[0.08]">
                      <span className="block text-[11px] text-slate-500 dark:text-slate-400">
                        {isAr ? 'المجموع' : 'Projected'}
                      </span>
                      <span className="text-lg font-extrabold text-slate-900 dark:text-white font-num mt-0.5 block">
                        {m.projectedTotal}%
                      </span>
                    </div>
                    <div>
                      <span className="block text-[11px] text-slate-500 dark:text-slate-400">
                        {isAr ? 'التقدير' : 'Grade'}
                      </span>
                      <span className={`text-xl font-extrabold font-num mt-0.5 block ${m.grade.colorClass}`}>
                        {m.grade.letter}
                      </span>
                    </div>
                  </div>

                  {/* Course Attendance Inline Control */}
                  <div className="space-y-2">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-bold text-slate-700 dark:text-slate-300">
                        {isAr ? 'نسبة الحضور' : 'Attendance Rate'}
                      </span>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => onSetAttendance(selectedCourse.code, Math.max(0, att - 1))}
                          className="w-6 h-6 rounded-lg bg-slate-100 dark:bg-white/[0.06] text-slate-700 dark:text-white flex items-center justify-center"
                        >
                          <Minus className="w-3 h-3" />
                        </button>
                        <span
                          className={`font-num font-extrabold ${
                            attSafe
                              ? 'text-emerald-600 dark:text-emerald-400'
                              : 'text-rose-600 dark:text-rose-400'
                          }`}
                        >
                          {att}%
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            onSetAttendance(selectedCourse.code, Math.min(100, att + 1))
                          }
                          className="w-6 h-6 rounded-lg bg-slate-100 dark:bg-white/[0.06] text-slate-700 dark:text-white flex items-center justify-center"
                        >
                          <Plus className="w-3 h-3" />
                        </button>
                      </div>
                    </div>
                    <label className="inline-flex items-center gap-2 cursor-pointer text-xs text-slate-500 dark:text-slate-400">
                      <input
                        type="checkbox"
                        checked={selectedCourse.pendingExcuse}
                        onChange={() => onToggleExcuse(selectedCourse.code)}
                        className="accent-amber-500 w-3.5 h-3.5"
                      />
                      <span>
                        {isAr
                          ? selectedCourse.excuseNoteAr || 'عذر غياب قيد المراجعة'
                          : selectedCourse.excuseNoteEn || 'Pending excuse under review'}
                      </span>
                    </label>
                  </div>

                  <button
                    type="button"
                    onClick={() => onApproveCourse(selectedCourse.code)}
                    className="w-full py-3 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-extrabold flex items-center justify-center gap-2 transition-colors"
                  >
                    <CheckCircle2 className="w-4 h-4" />
                    <span>{dict.approveTransfer}</span>
                  </button>
                </div>

                <FinalTargetTable
                  course={selectedCourse}
                  scale={state.config.scale}
                  lang={state.lang}
                />
              </div>
            </div>
          );
        })()
      )}

      {/* Completed Courses Archive */}
      <section className="bg-white dark:bg-[#12161F] border border-slate-200 dark:border-white/[0.08] rounded-2xl p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-slate-200/80 dark:border-white/[0.08]">
          <div>
            <h3 className="text-base font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
              <Award className="w-4 h-4 text-emerald-500" />
              <span>
                {isAr
                  ? `المواد المكتملة والمنجزة (${state.completedArchive.length} · ${totalArchivedCh} ساعة)`
                  : `Completed Courses Archive (${state.completedArchive.length} · ${totalArchivedCh} CH)`}
              </span>
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              {isAr
                ? 'يمكنك تعديل الدرجة النهائية لأي مقرر مكتمل أو التراجع وإعادته للفصل الحالي في أي وقت.'
                : 'Edit final scores or undo completion to restore any course back to your active semester.'}
            </p>
          </div>
        </div>

        {state.completedArchive.length === 0 ? (
          <p className="text-xs text-slate-500 dark:text-slate-400 py-2">
            {isAr
              ? 'لم يتم اعتماد مقررات مكتملة بعد.'
              : 'No completed courses archived yet.'}
          </p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {state.completedArchive.map((item) => {
              const title = isAr ? item.nameAr : item.nameEn || item.nameAr;
              const hasScore = typeof item.finalScore === 'number' && !Number.isNaN(item.finalScore);
              const gInfo = hasScore
                ? getGradeInfo(item.finalScore!, state.config.scale)
                : {
                    letter: item.finalLetter || '✓',
                    points: item.finalPoints ?? 0,
                    colorClass: 'text-emerald-600 dark:text-emerald-400',
                  };

              return (
                <div
                  key={item.code}
                  className="p-4 rounded-xl bg-slate-50 dark:bg-[#0B0E14] border border-slate-200 dark:border-white/[0.07] flex flex-col justify-between gap-3"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-xs text-slate-500 dark:text-slate-400 font-num">
                        <span className="font-bold text-emerald-600 dark:text-emerald-400">
                          {item.code}
                        </span>
                        {' · '}
                        {item.ch} {dict.chShort}
                        {item.term ? ` · ${item.term}` : ''}
                      </p>
                      <h4 className="text-sm font-bold text-slate-900 dark:text-white truncate mt-1">
                        {title}
                      </h4>
                    </div>
                    <div className="text-end shrink-0 font-num">
                      <span className={`text-lg font-extrabold block leading-none ${gInfo.colorClass}`}>
                        {gInfo.letter}
                      </span>
                      <span className="text-[11px] text-slate-500 dark:text-slate-400 mt-1 block">
                        {hasScore
                          ? `${item.finalScore}% (${gInfo.points.toFixed(1)})`
                          : isAr
                            ? 'مكتملة'
                            : 'Passed'}
                      </span>
                    </div>
                  </div>

                  <div className="pt-2.5 border-t border-slate-200/80 dark:border-white/[0.07] flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => onOpenEditCompleted(item)}
                      className="flex-1 py-1.5 px-3 rounded-lg bg-white dark:bg-[#12161F] border border-slate-200 dark:border-white/10 text-xs font-bold text-slate-700 dark:text-slate-200 hover:border-sky-500/50 flex items-center justify-center gap-1.5 transition-colors"
                    >
                      <Pencil className="w-3 h-3" />
                      <span>{dict.editLabel}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onUndoCompleted(item.code, true)}
                      className="flex-1 py-1.5 px-3 rounded-lg bg-amber-500/12 hover:bg-amber-500/20 text-xs font-bold text-amber-700 dark:text-amber-400 flex items-center justify-center gap-1.5 transition-colors"
                    >
                      <RotateCcw className="w-3 h-3" />
                      <span>{dict.undoLabel}</span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
