import { Calendar, CheckCircle2, Sun } from 'lucide-react';
import type { LocaleDict } from '../locales';
import type { AppState } from '../types/academic';
import { buildSemesterSchedule } from '../utils/academicEngine';

interface SemesterPlannerViewProps {
  state: AppState;
  dict: LocaleDict;
  onChangeStartTerm: (termKey: string) => void;
  onChangeRegCh: (val: number) => void;
  onChangeSumCh: (val: number) => void;
}

export function SemesterPlannerView({
  state,
  dict,
  onChangeStartTerm,
  onChangeRegCh,
  onChangeSumCh,
}: SemesterPlannerViewProps) {
  const schedule = buildSemesterSchedule(
    state.plan,
    state.plannerStartTerm,
    state.plannerRegCh,
    state.plannerSumCh,
    state.config.internshipCh,
    state.lang
  );

  const nowYear = new Date().getFullYear();
  const startOptions: { key: string; label: string }[] = [];
  for (let y = nowYear; y <= nowYear + 3; y++) {
    startOptions.push({ key: `${y}-spring`, label: `${dict.seasonSpring} ${y}` });
    startOptions.push({ key: `${y}-summer`, label: `${dict.seasonSummer} ${y}` });
    startOptions.push({ key: `${y}-fall`, label: `${dict.seasonFall} ${y}` });
  }

  const gradTerm = schedule.length > 0 ? schedule[schedule.length - 1].name : '—';

  return (
    <div className="space-y-6">
      {/* Controls & Projected Graduation */}
      <section className="bg-white dark:bg-[#161617] border border-black/[0.08] dark:border-white/[0.1] rounded-2xl p-6">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 items-end">
          <label className="block">
            <span className="block text-xs font-semibold text-[#6E6E73] dark:text-[#86868B] mb-1.5">
              {dict.startTerm}
            </span>
            <select
              value={state.plannerStartTerm}
              onChange={(e) => onChangeStartTerm(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#F5F5F7] dark:bg-[#1D1D1F] border border-black/[0.08] dark:border-white/[0.1] text-xs font-bold text-[#1D1D1F] dark:text-[#F5F5F7] focus:outline-none focus:border-[#0071E3]"
            >
              {startOptions.map((opt) => (
                <option key={opt.key} value={opt.key}>
                  {opt.label}
                </option>
              ))}
            </select>
          </label>

          <label className="block">
            <span className="block text-xs font-semibold text-[#6E6E73] dark:text-[#86868B] mb-1.5">
              {dict.regSemCh}
            </span>
            <select
              value={state.plannerRegCh}
              onChange={(e) => onChangeRegCh(Number(e.target.value))}
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#F5F5F7] dark:bg-[#1D1D1F] border border-black/[0.08] dark:border-white/[0.1] text-xs font-bold font-mono text-[#1D1D1F] dark:text-[#F5F5F7] focus:outline-none focus:border-[#0071E3]"
            >
              {[9, 12, 15, 18, 21].map((n) => (
                <option key={n} value={n}>
                  {n} {dict.chUnit}
                </option>
              ))}
            </select>
          </label>

          <label className="block">
            <span className="block text-xs font-semibold text-[#6E6E73] dark:text-[#86868B] mb-1.5">
              {dict.sumSemCh}
            </span>
            <select
              value={state.plannerSumCh}
              onChange={(e) => onChangeSumCh(Number(e.target.value))}
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#F5F5F7] dark:bg-[#1D1D1F] border border-black/[0.08] dark:border-white/[0.1] text-xs font-bold font-mono text-[#1D1D1F] dark:text-[#F5F5F7] focus:outline-none focus:border-[#0071E3]"
            >
              <option value={0}>{dict.noSummer}</option>
              {[3, 6, 9].map((n) => (
                <option key={n} value={n}>
                  {n} {dict.chUnit}
                </option>
              ))}
            </select>
          </label>

          <div className="p-3.5 rounded-xl bg-[#0071E3]/10 dark:bg-[#2997FF]/12 border border-[#0071E3]/20 dark:border-[#2997FF]/25">
            <p className="text-[11px] font-semibold text-[#0071E3] dark:text-[#2997FF]">
              {dict.projectedGrad}
            </p>
            <p className="text-base font-black text-[#1D1D1F] dark:text-[#F5F5F7] mt-0.5">
              {gradTerm}
            </p>
          </div>
        </div>
      </section>

      {/* Roadmap Terms */}
      {schedule.length === 0 ? (
        <section className="bg-white dark:bg-[#161617] border border-black/[0.08] dark:border-white/[0.1] rounded-2xl p-10 text-center space-y-2">
          <CheckCircle2 className="w-8 h-8 text-[#248A3D] dark:text-[#30D158] mx-auto" />
          <p className="text-sm font-bold text-[#1D1D1F] dark:text-[#F5F5F7]">
            {dict.plannerAllDone}
          </p>
        </section>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {schedule.map((term, idx) => (
            <section
              key={term.name + idx}
              className="bg-white dark:bg-[#161617] border border-black/[0.08] dark:border-white/[0.1] rounded-2xl p-5 flex flex-col justify-between gap-4"
            >
              <div>
                <div className="flex items-center justify-between gap-2 pb-3 border-b border-black/[0.06] dark:border-white/[0.08]">
                  <div className="flex items-center gap-2">
                    {term.isSummer ? (
                      <Sun className="w-4 h-4 text-[#FF9F0A]" />
                    ) : (
                      <Calendar className="w-4 h-4 text-[#0071E3] dark:text-[#2997FF]" />
                    )}
                    <h3 className="text-sm font-extrabold text-[#1D1D1F] dark:text-[#F5F5F7]">
                      {term.name}
                    </h3>
                  </div>
                  <span className="text-xs font-bold font-mono text-[#0071E3] dark:text-[#2997FF]">
                    {term.ch} {dict.chShort}
                  </span>
                </div>

                <ul className="mt-3 space-y-2.5">
                  {term.courses.map((c) => (
                    <li
                      key={c.code}
                      className="flex items-start justify-between gap-2 text-xs"
                    >
                      <div className="min-w-0">
                        <span className="font-mono font-bold text-[#0071E3] dark:text-[#2997FF]">
                          {c.code}
                        </span>
                        <p className="font-semibold text-[#1D1D1F] dark:text-[#F5F5F7] truncate">
                          {c.name}
                        </p>
                      </div>
                      <span className="font-mono text-[#86868B] shrink-0">
                        {c.ch} {dict.chShort}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            </section>
          ))}
        </div>
      )}
    </div>
  );
}
