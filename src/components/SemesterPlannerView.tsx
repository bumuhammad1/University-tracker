import { Calendar, CheckCircle2, Sun } from 'lucide-react';
import type { I18nDict } from '../data/i18n';
import type { AppState } from '../types/academic';
import { buildSemesterSchedule } from '../utils/academicEngine';

interface SemesterPlannerViewProps {
  state: AppState;
  dict: I18nDict;
  onUpdatePlannerConfig: (patch: {
    plannerRegCh?: number;
    plannerSumCh?: number;
    plannerStartTerm?: string;
  }) => void;
}

export function SemesterPlannerView({
  state,
  dict,
  onUpdatePlannerConfig,
}: SemesterPlannerViewProps) {
  const isAr = state.lang === 'ar';
  const baseYear = new Date().getFullYear();

  const startOptions: { value: string; labelAr: string; labelEn: string }[] = [];
  for (let year = baseYear - 1; year <= baseYear + 5; year++) {
    startOptions.push({ value: `${year}-spring`, labelAr: `ربيع ${year}`, labelEn: `Spring ${year}` });
    startOptions.push({ value: `${year}-summer`, labelAr: `صيف ${year}`, labelEn: `Summer ${year}` });
    startOptions.push({ value: `${year}-fall`, labelAr: `خريف ${year}`, labelEn: `Fall ${year}` });
  }

  const terms = buildSemesterSchedule(
    state.plan,
    state.plannerStartTerm,
    state.plannerRegCh,
    state.plannerSumCh,
    state.config.internshipCh,
    state.lang
  );

  const gradTerm =
    terms.length > 0 ? terms[terms.length - 1].name : isAr ? 'مكتمل' : 'Completed';

  return (
    <div className="bg-white dark:bg-[#12161F] border border-slate-200 dark:border-white/[0.08] rounded-2xl p-6 space-y-6">
      {/* Header & Pace Controls */}
      <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-4 pb-5 border-b border-slate-200/80 dark:border-white/[0.08]">
        <div>
          <h2 className="text-lg font-extrabold text-slate-900 dark:text-white">
            {isAr ? 'مخطط الفصول المرن وتوقع التخرج' : 'Flexible Semester & Graduation Planner'}
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">{dict.plannerSub}</p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <label className="bg-slate-50 dark:bg-[#0B0E14] border border-slate-200 dark:border-white/10 rounded-xl px-3.5 py-2">
            <span className="block text-[11px] text-slate-500 dark:text-slate-400">
              {dict.regSemCh}
            </span>
            <select
              value={state.plannerRegCh}
              onChange={(e) =>
                onUpdatePlannerConfig({ plannerRegCh: Number(e.target.value) || 12 })
              }
              className="bg-transparent text-xs font-extrabold text-amber-600 dark:text-amber-400 focus:outline-none mt-0.5"
            >
              <option value={9} className="bg-white dark:bg-[#12161F]">
                {isAr ? '9 ساعات (3 مواد)' : '9 CH (3 courses)'}
              </option>
              <option value={12} className="bg-white dark:bg-[#12161F]">
                {isAr ? '12 ساعة (4 مواد)' : '12 CH (4 courses)'}
              </option>
              <option value={15} className="bg-white dark:bg-[#12161F]">
                {isAr ? '15 ساعة (5 مواد)' : '15 CH (5 courses)'}
              </option>
              <option value={18} className="bg-white dark:bg-[#12161F]">
                {isAr ? '18 ساعة (6 مواد)' : '18 CH (6 courses)'}
              </option>
            </select>
          </label>

          <label className="bg-slate-50 dark:bg-[#0B0E14] border border-slate-200 dark:border-white/10 rounded-xl px-3.5 py-2">
            <span className="block text-[11px] text-slate-500 dark:text-slate-400">
              {dict.startTerm}
            </span>
            <select
              value={state.plannerStartTerm}
              onChange={(e) => onUpdatePlannerConfig({ plannerStartTerm: e.target.value })}
              className="bg-transparent text-xs font-extrabold text-slate-900 dark:text-slate-100 focus:outline-none mt-0.5"
            >
              {startOptions.map((o) => (
                <option key={o.value} value={o.value} className="bg-white dark:bg-[#12161F]">
                  {isAr ? o.labelAr : o.labelEn}
                </option>
              ))}
            </select>
          </label>

          <label className="bg-slate-50 dark:bg-[#0B0E14] border border-slate-200 dark:border-white/10 rounded-xl px-3.5 py-2">
            <span className="block text-[11px] text-slate-500 dark:text-slate-400">
              {dict.sumSemCh}
            </span>
            <select
              value={state.plannerSumCh}
              onChange={(e) => onUpdatePlannerConfig({ plannerSumCh: Number(e.target.value) })}
              className="bg-transparent text-xs font-extrabold text-sky-600 dark:text-sky-400 focus:outline-none mt-0.5"
            >
              <option value={0} className="bg-white dark:bg-[#12161F]">
                {isAr ? 'بدون صيفي (0)' : 'No Summer (0)'}
              </option>
              <option value={3} className="bg-white dark:bg-[#12161F]">
                {isAr ? '3 ساعات (مادة)' : '3 CH (1 course)'}
              </option>
              <option value={6} className="bg-white dark:bg-[#12161F]">
                {isAr ? '6 ساعات (مادتان)' : '6 CH (2 courses)'}
              </option>
            </select>
          </label>

          <div className="bg-emerald-500/10 border border-emerald-500/25 rounded-xl px-4 py-2">
            <span className="block text-[11px] text-emerald-700 dark:text-emerald-300">
              {dict.projectedGrad}
            </span>
            <span className="text-sm font-extrabold text-emerald-700 dark:text-emerald-400">
              {gradTerm}
            </span>
          </div>
        </div>
      </div>

      {/* Semester Grid */}
      {terms.length === 0 ? (
        <div className="py-12 text-center space-y-2">
          <CheckCircle2 className="w-8 h-8 text-emerald-500 mx-auto" />
          <p className="text-sm font-bold text-slate-700 dark:text-slate-200">
            {isAr
              ? 'جميع مقررات خطتك مكتملة أو قيد الدراسة حالياً!'
              : 'All courses in your plan are completed or currently enrolled!'}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {terms.map((term, idx) => (
            <div
              key={`${term.name}-${idx}`}
              className={`p-4 rounded-xl bg-slate-50 dark:bg-[#0B0E14] border space-y-3 ${
                term.isSummer
                  ? 'border-sky-500/30'
                  : 'border-slate-200 dark:border-white/[0.08]'
              }`}
            >
              <div className="flex items-center justify-between pb-2.5 border-b border-slate-200/80 dark:border-white/[0.07]">
                <span
                  className={`text-xs font-extrabold flex items-center gap-1.5 ${
                    term.isSummer
                      ? 'text-sky-600 dark:text-sky-400'
                      : 'text-amber-600 dark:text-amber-400'
                  }`}
                >
                  {term.isSummer ? (
                    <Sun className="w-3.5 h-3.5" />
                  ) : (
                    <Calendar className="w-3.5 h-3.5" />
                  )}
                  <span>{term.name}</span>
                </span>
                <span className="text-xs font-bold text-slate-500 dark:text-slate-400 font-num">
                  {term.ch} {dict.chUnit}
                </span>
              </div>

              <div className="space-y-2">
                {term.courses.map((c) => (
                  <div
                    key={c.code}
                    className="flex items-center justify-between gap-2 text-xs"
                  >
                    <p className="text-slate-700 dark:text-slate-200 truncate">
                      <span className="font-extrabold text-amber-600 dark:text-amber-400 font-num me-1.5">
                        {c.code}
                      </span>
                      <span>{isAr ? c.nameAr : c.nameEn || c.nameAr}</span>
                    </p>
                    <span className="text-slate-400 font-num shrink-0">{c.ch}</span>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
