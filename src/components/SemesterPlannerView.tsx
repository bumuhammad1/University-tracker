import { Calendar, CheckCircle2, FolderOpen, Plus, Sun } from 'lucide-react';
import type { LocaleDict } from '../locales';
import type { AppState } from '../types/academic';
import { buildSemesterSchedule } from '../utils/academicEngine';

interface SemesterPlannerViewProps {
  state: AppState;
  dict: LocaleDict;
  onChangeStartTerm: (termKey: string) => void;
  onChangeRegCh: (val: number) => void;
  onChangeSumCh: (val: number) => void;
  onOpenCurriculum: () => void;
  onOpenAddPlanCourse: () => void;
}

export function SemesterPlannerView({
  state,
  dict,
  onChangeStartTerm,
  onChangeRegCh,
  onChangeSumCh,
  onOpenCurriculum,
  onOpenAddPlanCourse,
}: SemesterPlannerViewProps) {
  const schedule = buildSemesterSchedule(
    state.plan,
    state.plannerStartTerm,
    state.plannerRegCh,
    state.plannerSumCh,
    state.config.internshipCh,
    state.lang,
    state.prevCh
  );

  const nowYear = new Date().getFullYear();
  const startOptions: { key: string; label: string }[] = [];
  for (let y = nowYear; y <= nowYear + 3; y++) {
    startOptions.push({ key: `${y}-spring`, label: `${dict.seasonSpring} ${y}` });
    startOptions.push({ key: `${y}-summer`, label: `${dict.seasonSummer} ${y}` });
    startOptions.push({ key: `${y}-fall`, label: `${dict.seasonFall} ${y}` });
  }

  // Ensure a previously saved start term outside [nowYear..nowYear+3] still appears in the select
  if (
    state.plannerStartTerm &&
    !startOptions.some((o) => o.key === state.plannerStartTerm)
  ) {
    const match = state.plannerStartTerm.match(/^(\d{4})-(spring|summer|fall)$/);
    if (match) {
      const seasonLabel =
        match[2] === 'spring'
          ? dict.seasonSpring
          : match[2] === 'summer'
            ? dict.seasonSummer
            : dict.seasonFall;
      startOptions.unshift({
        key: state.plannerStartTerm,
        label: `${seasonLabel} ${match[1]}`,
      });
    }
  }

  const gradTerm = schedule.length > 0 ? schedule[schedule.length - 1].name : '—';

  return (
    <div className="space-y-5">
      {/* Controls & Projected Graduation */}
      <section className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-lg p-5">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 items-end">
          <label className="block">
            <span className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1.5">
              {dict.startTerm}
            </span>
            <select
              value={state.plannerStartTerm}
              onChange={(e) => onChangeStartTerm(e.target.value)}
              className="w-full px-3 py-2 rounded-md bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-900 dark:text-slate-100 focus:outline-none focus:border-[#1B365D] dark:focus:border-[#3B82F6]"
            >
              {startOptions.map((opt) => (
                <option key={opt.key} value={opt.key}>
                  {opt.label}
                </option>
              ))}
            </select>
          </label>

          <label className="block">
            <span className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1.5">
              {dict.regSemCh}
            </span>
            <select
              value={state.plannerRegCh}
              onChange={(e) => onChangeRegCh(Number(e.target.value))}
              className="w-full px-3 py-2 rounded-md bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs font-semibold font-mono text-slate-900 dark:text-slate-100 focus:outline-none focus:border-[#1B365D] dark:focus:border-[#3B82F6]"
            >
              {[9, 12, 15, 18, 21].map((n) => (
                <option key={n} value={n}>
                  {n} {dict.chUnit}
                </option>
              ))}
            </select>
          </label>

          <label className="block">
            <span className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1.5">
              {dict.sumSemCh}
            </span>
            <select
              value={state.plannerSumCh}
              onChange={(e) => onChangeSumCh(Number(e.target.value))}
              className="w-full px-3 py-2 rounded-md bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs font-semibold font-mono text-slate-900 dark:text-slate-100 focus:outline-none focus:border-[#1B365D] dark:focus:border-[#3B82F6]"
            >
              <option value={0}>{dict.noSummer}</option>
              {[3, 6, 9].map((n) => (
                <option key={n} value={n}>
                  {n} {dict.chUnit}
                </option>
              ))}
            </select>
          </label>

          <div className="px-4 py-2.5 rounded-md bg-[#1B365D]/[0.06] dark:bg-[#2563EB]/15 border border-[#1B365D]/20 dark:border-[#3B82F6]/30">
            <p className="text-[11px] font-semibold text-[#1B365D] dark:text-[#60A5FA]">
              {dict.projectedGrad}
            </p>
            <p className="text-base font-extrabold text-slate-900 dark:text-slate-100 mt-0.5">
              {gradTerm}
            </p>
          </div>
        </div>
      </section>

      {/* Roadmap Terms */}
      {state.plan.length === 0 ? (
        <section className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-lg p-10 text-center space-y-4">
          <Calendar className="w-7 h-7 text-[#1B365D] dark:text-[#60A5FA] mx-auto opacity-80" />
          <div className="space-y-1">
            <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">
              {dict.emptyPlanTitle}
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 max-w-md mx-auto">
              {dict.emptyPlanDesc}
            </p>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-2.5">
            <button
              type="button"
              onClick={onOpenCurriculum}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-md bg-[#1B365D] hover:bg-[#132847] dark:bg-[#2563EB] dark:hover:bg-[#3B82F6] text-white text-xs font-semibold transition-colors"
            >
              <FolderOpen className="w-3.5 h-3.5" />
              <span>{dict.curriculumLibrary}</span>
            </button>
            <button
              type="button"
              onClick={onOpenAddPlanCourse}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-md bg-slate-50 dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-800 dark:text-slate-200 transition-colors"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>{dict.newCourse}</span>
            </button>
          </div>
        </section>
      ) : schedule.length === 0 ? (
        <section className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-lg p-10 text-center space-y-2">
          <CheckCircle2 className="w-7 h-7 text-emerald-700 dark:text-emerald-400 mx-auto" />
          <p className="text-sm font-bold text-slate-900 dark:text-slate-100">
            {dict.plannerAllDone}
          </p>
        </section>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4 items-stretch">
          {schedule.map((term, idx) => (
            <section
              key={term.name + idx}
              className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-lg overflow-hidden flex flex-col"
            >
              <div className="px-4 py-3 bg-slate-50/80 dark:bg-slate-900/60 border-b border-slate-200/80 dark:border-slate-800 flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  {term.isSummer ? (
                    <Sun className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0" />
                  ) : (
                    <Calendar className="w-4 h-4 text-[#1B365D] dark:text-[#60A5FA] shrink-0" />
                  )}
                  <h3 className="text-xs font-bold text-slate-900 dark:text-slate-100 truncate">
                    {term.name}
                  </h3>
                </div>
                <span className="text-xs font-bold font-mono tabular-nums text-[#1E40AF] dark:text-[#60A5FA] shrink-0">
                  {term.ch} {dict.chShort}
                </span>
              </div>

              <ul className="px-4 py-1 divide-y divide-slate-200/70 dark:divide-slate-800 flex-1">
                {term.courses.map((c) => (
                  <li
                    key={c.code}
                    className="py-2.5 flex items-start justify-between gap-2 text-xs"
                  >
                    <div className="min-w-0">
                      <span className="font-mono font-bold text-[#1E40AF] dark:text-[#60A5FA]">
                        {c.code}
                      </span>
                      <p className="font-semibold text-slate-800 dark:text-slate-200 truncate mt-0.5">
                        {c.name}
                      </p>
                    </div>
                    <span className="font-mono tabular-nums text-slate-500 dark:text-slate-400 shrink-0">
                      {c.ch} {dict.chShort}
                    </span>
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>
      )}
    </div>
  );
}
