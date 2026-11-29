import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Briefcase,
  CheckCircle2,
  KeyRound,
  LockOpen,
  Minus,
  Plus,
  UserCheck,
} from 'lucide-react';
import type { I18nDict } from '../data/i18n';
import type { AppState, OverallStats } from '../types/academic';
import { calcCourseMetrics, isCourseAvailable } from '../utils/academicEngine';

interface DashboardViewProps {
  state: AppState;
  stats: OverallStats;
  dict: I18nDict;
  onOpenAddCourse: () => void;
  onOpenDrawer: (code: string) => void;
  onSwitchToSimulator: () => void;
  onSwitchToAvailablePlan: () => void;
  onUpdatePrevStats: (prevCh: number, prevGpa: number) => void;
  onSetAttendance: (code: string, value: number) => void;
  onToggleExcuse: (code: string) => void;
}

export function DashboardView({
  state,
  stats,
  dict,
  onOpenAddCourse,
  onOpenDrawer,
  onSwitchToSimulator,
  onSwitchToAvailablePlan,
  onUpdatePrevStats,
  onSetAttendance,
  onToggleExcuse,
}: DashboardViewProps) {
  const isAr = state.lang === 'ar';
  const maxAbsence = Number(state.config.absenceLimit) || 25;
  const minSafeAtt = 100 - maxAbsence;

  const standingLabel =
    stats.cumGpa >= 3.75
      ? isAr
        ? 'امتياز مع مرتبة الشرف'
        : 'Honors Standing'
      : stats.cumGpa >= 3.0
        ? isAr
          ? 'تقدير جيد جداً'
          : 'Very Good Standing'
        : stats.cumGpa >= 2.0
          ? isAr
            ? 'وضع أكاديمي جيد'
            : 'Good Standing'
          : stats.cumGpa > 0
            ? isAr
              ? 'يحتاج رفع المعدل'
              : 'Academic Warning'
            : '—';

  const circumference = 314.16;
  const ringOffset = circumference - (stats.pct / 100) * circumference;

  const internTarget = Number(state.config.internshipCh) || 75;
  const internPct = Math.min(100, Math.round((stats.completedCh / Math.max(1, internTarget)) * 100));

  const completedCodes = new Set(
    state.plan.filter((p) => p.status === 'completed').map((p) => p.code.toUpperCase())
  );
  const gateways = state.plan.filter((p) => p.isGateway);
  const readyList = state.plan
    .filter(
      (p) =>
        isCourseAvailable(p, completedCodes, stats.completedCh, internTarget) &&
        p.status === 'remaining'
    )
    .slice(0, 6);

  return (
    <div className="space-y-6">
      {/* Top Row: Hero Academic Standing + Active Semester Focus */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-stretch">
        {/* Hero GPA & Degree Progress */}
        <section className="xl:col-span-7 bg-white dark:bg-[#12161F] border border-slate-200 dark:border-white/[0.08] rounded-2xl p-6 flex flex-col justify-between">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-6">
            <div className="space-y-4 flex-1">
              <p className="text-xs font-semibold text-amber-600 dark:text-amber-400">
                {dict.academicStanding} · {standingLabel}
              </p>

              <div className="grid grid-cols-2 gap-6">
                <div>
                  <p className="text-xs text-slate-500 dark:text-slate-400">{dict.cumulativeGpa}</p>
                  <div className="flex items-baseline gap-1.5 mt-1">
                    <span className="text-4xl sm:text-5xl font-extrabold text-slate-900 dark:text-white font-num">
                      {stats.cumGpa.toFixed(2)}
                    </span>
                    <span className="text-xs font-semibold text-slate-400 font-num">/ 4.00</span>
                  </div>
                </div>

                <div className="border-s border-slate-200 dark:border-white/[0.08] ps-5">
                  <p className="text-xs text-slate-500 dark:text-slate-400">{dict.semesterGpa}</p>
                  <div className="flex items-baseline gap-1.5 mt-1">
                    <span className="text-3xl sm:text-4xl font-extrabold text-amber-600 dark:text-amber-400 font-num">
                      {stats.semGpa.toFixed(2)}
                    </span>
                    <span className="text-xs font-semibold text-slate-400 font-num">/ 4.00</span>
                  </div>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 font-num">
                    {isAr ? `${stats.semCh} ساعات مسجلة حالياً` : `${stats.semCh} CH Enrolled`}
                  </p>
                </div>
              </div>
            </div>

            {/* SVG Circular Progress Ring */}
            <div className="flex items-center gap-4 sm:flex-col sm:items-center shrink-0">
              <div className="relative w-28 h-28 flex items-center justify-center">
                <svg className="w-28 h-28" viewBox="0 0 120 120" aria-hidden="true">
                  <circle
                    cx="60"
                    cy="60"
                    r="50"
                    className="stroke-slate-200 dark:stroke-slate-800"
                    strokeWidth="9"
                    fill="none"
                  />
                  <circle
                    className="progress-ring-circle stroke-amber-500"
                    cx="60"
                    cy="60"
                    r="50"
                    strokeWidth="9"
                    strokeLinecap="round"
                    fill="none"
                    strokeDasharray={circumference}
                    strokeDashoffset={ringOffset}
                  />
                </svg>
                <div className="absolute inset-0 flex flex-col items-center justify-center">
                  <span className="text-2xl font-extrabold text-slate-900 dark:text-white font-num">
                    {stats.pct}%
                  </span>
                  <span className="text-[11px] text-slate-500 dark:text-slate-400">
                    {dict.completedLabel}
                  </span>
                </div>
              </div>
              <div className="text-start sm:text-center text-xs text-slate-600 dark:text-slate-300 font-num">
                <p className="font-bold text-slate-900 dark:text-white">
                  {stats.completedCh} / {stats.totalTarget} {dict.chUnit}
                </p>
                <p className="text-slate-500 dark:text-slate-400 mt-0.5">
                  {dict.remainingLabel}:{' '}
                  <span className="font-bold text-amber-600 dark:text-amber-400">
                    {stats.remainingCh}
                  </span>
                </p>
              </div>
            </div>
          </div>

          {/* Hairline-Separated Bottom Strip: Internship Milestone & Prior Credits */}
          <div className="mt-6 pt-5 border-t border-slate-200/80 dark:border-white/[0.08] grid grid-cols-1 sm:grid-cols-2 gap-6">
            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="font-bold text-slate-700 dark:text-slate-200 flex items-center gap-1.5">
                  <Briefcase className="w-3.5 h-3.5 text-sky-500" />
                  <span>{dict.internshipTracker}</span>
                </span>
                <span className="font-num font-bold text-sky-600 dark:text-sky-400">
                  {stats.completedCh} / {internTarget}
                </span>
              </div>
              <div className="w-full h-2 bg-slate-200 dark:bg-slate-800 rounded-full overflow-hidden">
                <div
                  className="h-full bg-sky-500 rounded-full transition-all duration-500"
                  style={{ width: `${internPct}%` }}
                />
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {stats.completedCh >= internTarget
                  ? isAr
                    ? 'مؤهل للتسجيل الآن'
                    : 'Eligible to register now'
                  : isAr
                    ? `متبقي ${internTarget - stats.completedCh} ساعة للتأهل للتدريب`
                    : `${internTarget - stats.completedCh} CH remaining to unlock`}
              </p>
            </div>

            <div className="space-y-2">
              <p className="text-xs font-bold text-slate-700 dark:text-slate-200">
                {dict.prevGpaTitle}
              </p>
              <div className="grid grid-cols-2 gap-2.5">
                <label className="block">
                  <span className="block text-[11px] text-slate-500 dark:text-slate-400 mb-1">
                    {dict.prevCh}
                  </span>
                  <input
                    type="number"
                    min={0}
                    max={250}
                    step={1}
                    value={state.prevCh || ''}
                    placeholder="0"
                    onChange={(e) =>
                      onUpdatePrevStats(
                        Math.max(0, Number(e.target.value) || 0),
                        state.prevGpa
                      )
                    }
                    className="w-full bg-slate-50 dark:bg-[#0B0E14] border border-slate-200 dark:border-white/10 rounded-xl px-3 py-1.5 text-xs font-bold text-slate-900 dark:text-white font-num focus:border-amber-500 focus:outline-none"
                  />
                </label>
                <label className="block">
                  <span className="block text-[11px] text-slate-500 dark:text-slate-400 mb-1">
                    {dict.prevGpa}
                  </span>
                  <input
                    type="number"
                    min={0}
                    max={4}
                    step={0.01}
                    value={state.prevGpa || ''}
                    placeholder="0.00"
                    onChange={(e) =>
                      onUpdatePrevStats(
                        state.prevCh,
                        Math.min(4, Math.max(0, Number(e.target.value) || 0))
                      )
                    }
                    className="w-full bg-slate-50 dark:bg-[#0B0E14] border border-slate-200 dark:border-white/10 rounded-xl px-3 py-1.5 text-xs font-bold text-slate-900 dark:text-white font-num focus:border-amber-500 focus:outline-none"
                  />
                </label>
              </div>
            </div>
          </div>
        </section>

        {/* Active Semester Courses */}
        <section className="xl:col-span-5 bg-white dark:bg-[#12161F] border border-slate-200 dark:border-white/[0.08] rounded-2xl p-6 flex flex-col justify-between">
          <div>
            <div className="flex items-start justify-between gap-3 mb-4">
              <div>
                <h3 className="text-base font-extrabold text-slate-900 dark:text-white">
                  {dict.quickFocusTitle}
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  {dict.quickFocusSub}
                </p>
              </div>
              <button
                type="button"
                onClick={onOpenAddCourse}
                className="px-3.5 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-bold flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>{dict.addCourse}</span>
              </button>
            </div>

            {state.activeCourses.length === 0 ? (
              <div className="py-10 px-4 text-center border border-dashed border-slate-200 dark:border-white/10 rounded-xl">
                <p className="text-sm font-semibold text-slate-600 dark:text-slate-300">
                  {isAr ? 'لا توجد مقررات مسجلة للفصل الحالي' : 'No courses enrolled this semester'}
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                  {isAr
                    ? 'أضف مقرراتك لمتابعة الدرجات المتوقعة ونسبة الحضور مباشرة'
                    : 'Add your courses to track projected grades and attendance'}
                </p>
                <button
                  type="button"
                  onClick={onOpenAddCourse}
                  className="mt-4 px-4 py-2 rounded-xl bg-amber-500/15 hover:bg-amber-500/25 text-amber-700 dark:text-amber-400 text-xs font-bold transition-colors"
                >
                  + {dict.addCourse}
                </button>
              </div>
            ) : (
              <div className="divide-y divide-slate-200/80 dark:divide-white/[0.07] max-h-[290px] overflow-y-auto">
                {state.activeCourses.map((course) => {
                  const m = calcCourseMetrics(course, state.config.scale);
                  const title = isAr ? course.nameAr : course.nameEn || course.nameAr;
                  const att = Number(course.attendance ?? 100);
                  const attSafe = att >= minSafeAtt;

                  return (
                    <button
                      key={course.code}
                      type="button"
                      onClick={() => onOpenDrawer(course.code)}
                      className="w-full py-3.5 first:pt-1 last:pb-1 flex items-center justify-between gap-4 text-start hover:bg-slate-50 dark:hover:bg-white/[0.03] px-2 -mx-2 rounded-xl transition-colors"
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400 font-num">
                          <span className="font-bold text-amber-600 dark:text-amber-400">
                            {course.code}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span>
                            {course.ch} {dict.chShort}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span
                            className={
                              attSafe
                                ? 'text-emerald-600 dark:text-emerald-400 font-semibold'
                                : 'text-rose-600 dark:text-rose-400 font-bold'
                            }
                          >
                            {isAr ? `حضور ${att}%` : `${att}% Att`}
                          </span>
                        </div>
                        <p className="text-sm font-bold text-slate-900 dark:text-white truncate mt-0.5">
                          {title}
                        </p>
                        <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 font-num">
                          {isAr
                            ? `المرصود المضمون: ${m.guaranteedScore} من ${m.guaranteedWeight}`
                            : `Graded: ${m.guaranteedScore} / ${m.guaranteedWeight}`}
                        </p>
                      </div>
                      <div className="text-end shrink-0 font-num">
                        <span className={`text-xl font-extrabold block leading-none ${m.grade.colorClass}`}>
                          {m.grade.letter}
                        </span>
                        <span className="text-xs font-semibold text-slate-500 dark:text-slate-400 mt-1 block">
                          {m.projectedTotal}%
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          <div className="mt-4 pt-3.5 border-t border-slate-200/80 dark:border-white/[0.08] flex items-center justify-between gap-3">
            <span className="text-xs text-slate-500 dark:text-slate-400 truncate">
              {isAr
                ? 'اعتمد المادة فور ظهور درجتها النهائية'
                : 'Approve courses once final grades are posted'}
            </span>
            <button
              type="button"
              onClick={onSwitchToSimulator}
              className="text-xs font-bold text-amber-600 dark:text-amber-400 hover:underline flex items-center gap-1 whitespace-nowrap shrink-0"
            >
              <span>{dict.openFullSim}</span>
              {isAr ? <ArrowLeft className="w-3.5 h-3.5" /> : <ArrowRight className="w-3.5 h-3.5" />}
            </button>
          </div>
        </section>
      </div>

      {/* Middle Row: Persistent Live Attendance & Absence Monitor */}
      <section className="bg-white dark:bg-[#12161F] border border-slate-200 dark:border-white/[0.08] rounded-2xl p-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-4 border-b border-slate-200/80 dark:border-white/[0.08]">
          <div>
            <h3 className="text-base font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
              <UserCheck className="w-4 h-4 text-amber-500" />
              <span>{dict.attendanceTitle}</span>
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              {isAr
                ? `الحد الأقصى المسموح للغياب ${maxAbsence}% · الحد الأدنى الآمن للحضور ${minSafeAtt}%`
                : `Max absence policy: ${maxAbsence}% · Safe attendance floor: ${minSafeAtt}%`}
            </p>
          </div>
        </div>

        {state.activeCourses.length === 0 ? (
          <p className="pt-4 text-xs text-slate-500 dark:text-slate-400">
            {isAr
              ? 'أضف مقرراً للفصل الحالي لتفعيل متابعة نسبة الحضور والغياب تلقائياً.'
              : 'Add a course to the current semester to begin monitoring attendance.'}
          </p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-5">
            {state.activeCourses.map((course) => {
              const att = Number(course.attendance ?? 100);
              const absence = Math.max(0, 100 - att);
              const isWarning = att < minSafeAtt;
              const title = isAr ? course.nameAr : course.nameEn || course.nameAr;
              const excuseNote = isAr
                ? course.excuseNoteAr || 'يوجد عذر غياب قيد المراجعة'
                : course.excuseNoteEn || 'Pending attendance excuse under review';

              return (
                <div
                  key={course.code}
                  className="space-y-3 pb-4 md:pb-0 border-b md:border-b-0 border-slate-200/70 dark:border-white/[0.06] last:border-0"
                >
                  <div className="flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 text-xs">
                        <span className="font-num font-extrabold text-slate-900 dark:text-white">
                          {course.code}
                        </span>
                        <span aria-hidden="true" className="text-slate-400">
                          ·
                        </span>
                        <span
                          className={`inline-flex items-center gap-1 font-bold ${
                            isWarning
                              ? 'text-rose-600 dark:text-rose-400'
                              : 'text-emerald-600 dark:text-emerald-400'
                          }`}
                        >
                          {isWarning ? (
                            <AlertTriangle className="w-3.5 h-3.5" />
                          ) : (
                            <CheckCircle2 className="w-3.5 h-3.5" />
                          )}
                          <span>
                            {isWarning
                              ? isAr
                                ? `تحذير: تحت الحد (${att}%)`
                                : `Warning: Below ${minSafeAtt}% (${att}%)`
                              : isAr
                                ? `آمن (${att}%)`
                                : `Safe (${att}%)`}
                          </span>
                        </span>
                      </div>
                      <p className="text-sm font-semibold text-slate-700 dark:text-slate-300 truncate mt-0.5">
                        {title}
                      </p>
                    </div>

                    <div className="flex items-center gap-1 bg-slate-100 dark:bg-[#0B0E14] border border-slate-200 dark:border-white/10 rounded-xl p-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => onSetAttendance(course.code, Math.max(0, att - 1))}
                        aria-label="Decrease attendance"
                        className="w-7 h-7 rounded-lg hover:bg-slate-200 dark:hover:bg-white/10 text-slate-700 dark:text-slate-300 flex items-center justify-center transition-colors"
                      >
                        <Minus className="w-3.5 h-3.5" />
                      </button>
                      <input
                        type="number"
                        min={0}
                        max={100}
                        value={att}
                        onChange={(e) =>
                          onSetAttendance(
                            course.code,
                            Math.min(100, Math.max(0, Number(e.target.value) || 0))
                          )
                        }
                        className="w-11 bg-transparent text-center text-xs font-extrabold text-slate-900 dark:text-white font-num focus:outline-none"
                      />
                      <span className="text-xs text-slate-400 pe-1">%</span>
                      <button
                        type="button"
                        onClick={() => onSetAttendance(course.code, Math.min(100, att + 1))}
                        aria-label="Increase attendance"
                        className="w-7 h-7 rounded-lg hover:bg-slate-200 dark:hover:bg-white/10 text-slate-700 dark:text-slate-300 flex items-center justify-center transition-colors"
                      >
                        <Plus className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  {/* Progress Bar with Threshold Marker */}
                  <div className="space-y-1.5">
                    <div className="relative w-full h-2 bg-slate-200 dark:bg-slate-800 rounded-full overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all duration-300 ${
                          isWarning ? 'bg-rose-500' : 'bg-emerald-500'
                        }`}
                        style={{ width: `${att}%` }}
                      />
                    </div>
                    <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400 font-num">
                      <span>
                        {isAr
                          ? `الحضور ${att}% · الغياب ${absence}%`
                          : `Attendance ${att}% · Absence ${absence}%`}
                      </span>
                      <span>
                        {isAr ? `الحد الأدنى ${minSafeAtt}%` : `Floor ${minSafeAtt}%`}
                      </span>
                    </div>
                  </div>

                  <label className="inline-flex items-center gap-2 cursor-pointer text-xs">
                    <input
                      type="checkbox"
                      checked={course.pendingExcuse}
                      onChange={() => onToggleExcuse(course.code)}
                      className="rounded border-slate-300 dark:border-white/20 accent-amber-500 w-3.5 h-3.5"
                    />
                    <span
                      className={
                        course.pendingExcuse
                          ? 'text-amber-700 dark:text-amber-300 font-semibold'
                          : 'text-slate-500 dark:text-slate-400'
                      }
                    >
                      {course.pendingExcuse
                        ? excuseNote
                        : isAr
                          ? 'تحديد وجود عذر غياب قيد المراجعة'
                          : 'Flag pending excuse under review'}
                    </span>
                  </label>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Bottom Row: Gateway Courses + Available to Register */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-stretch">
        <section className="bg-white dark:bg-[#12161F] border border-slate-200 dark:border-white/[0.08] rounded-2xl p-6">
          <div className="mb-4">
            <h3 className="text-base font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
              <KeyRound className="w-4 h-4 text-amber-500" />
              <span>{dict.gatewayTitle}</span>
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">{dict.gatewaySub}</p>
          </div>

          {gateways.length === 0 ? (
            <p className="text-xs text-slate-500 dark:text-slate-400 py-4">
              {isAr ? 'لا توجد مواد مفاتيح محددة في الخطة الحالية.' : 'No gateway courses detected in the active plan.'}
            </p>
          ) : (
            <div className="divide-y divide-slate-200/80 dark:divide-white/[0.07]">
              {gateways.map((g) => {
                const isDone = completedCodes.has(g.code.toUpperCase());
                const gName = isAr ? g.nameAr : g.nameEn || g.nameAr;
                return (
                  <div key={g.code} className="py-3 first:pt-1 last:pb-1 flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <span className="text-xs font-extrabold text-amber-600 dark:text-amber-400 font-num">
                        {g.code}
                      </span>
                      <p className="text-sm font-semibold text-slate-800 dark:text-slate-200 truncate">
                        {gName}
                      </p>
                    </div>
                    <span
                      className={`text-xs font-bold whitespace-nowrap shrink-0 ${
                        isDone
                          ? 'text-emerald-600 dark:text-emerald-400'
                          : 'text-sky-600 dark:text-sky-400'
                      }`}
                    >
                      {isDone
                        ? isAr
                          ? 'مكتملة'
                          : 'Completed'
                        : isAr
                          ? `تفتح ${g.unlocksCount || 0} مواد`
                          : `Unlocks ${g.unlocksCount || 0}`}
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        <section className="bg-white dark:bg-[#12161F] border border-slate-200 dark:border-white/[0.08] rounded-2xl p-6">
          <div className="flex items-start justify-between gap-3 mb-4">
            <div>
              <h3 className="text-base font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
                <LockOpen className="w-4 h-4 text-emerald-500" />
                <span>{dict.readyNextTitle}</span>
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                {dict.readyNextSub}
              </p>
            </div>
            <button
              type="button"
              onClick={onSwitchToAvailablePlan}
              className="text-xs font-bold text-amber-600 dark:text-amber-400 hover:underline whitespace-nowrap shrink-0"
            >
              {dict.viewAll}
            </button>
          </div>

          {readyList.length === 0 ? (
            <p className="text-xs text-slate-500 dark:text-slate-400 py-4">
              {isAr ? 'لا توجد مقررات متبقية متاحة حالياً.' : 'No remaining courses available right now.'}
            </p>
          ) : (
            <div className="divide-y divide-slate-200/80 dark:divide-white/[0.07]">
              {readyList.map((r) => {
                const rName = isAr ? r.nameAr : r.nameEn || r.nameAr;
                return (
                  <div key={r.code} className="py-2.5 first:pt-1 last:pb-1 flex items-center justify-between gap-3">
                    <div className="min-w-0 flex items-center gap-2.5">
                      <span className="text-xs font-extrabold text-emerald-600 dark:text-emerald-400 font-num shrink-0">
                        {r.code}
                      </span>
                      <span className="text-sm text-slate-800 dark:text-slate-200 truncate">
                        {rName}
                      </span>
                    </div>
                    <span className="text-xs text-slate-500 dark:text-slate-400 font-num shrink-0">
                      {r.ch} {dict.chShort}
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
