import { useMemo, useState } from 'react';
import {
  Award,
  BookOpen,
  Calendar,
  CheckCircle2,
  ClipboardList,
  Pencil,
  RotateCcw,
  Search,
  UserCheck,
  X,
} from 'lucide-react';
import type { LocaleDict } from '../locales';
import type { AppState, CompletedArchiveItem, CourseCategory, PlanCourse } from '../types/academic';
import {
  formatGpaValue,
  formatScaleDenominator,
  getGpaColorClass,
  getGradeInfo,
  getScaleClassification,
  isNonGpaLetter,
  normalizeCodeKey,
  resolvePlanCoursePoints,
} from '../utils/academicEngine';
import { useModalBehavior } from '../hooks/useModalBehavior';

interface CompletedCoursesViewProps {
  state: AppState;
  dict: LocaleDict;
  onEditCompleted: (item: CompletedArchiveItem) => void;
  onRetakeNow: (code: string) => void;
  onRetakeLater: (code: string) => void;
}

interface MergedCompletedCourse {
  archive: CompletedArchiveItem;
  planCourse: PlanCourse | null;
}

export function CompletedCoursesView({
  state,
  dict,
  onEditCompleted,
  onRetakeNow,
  onRetakeLater,
}: CompletedCoursesViewProps) {
  const [search, setSearch] = useState('');
  const [selectedTerm, setSelectedTerm] = useState<string>('all');
  const [selectedCode, setSelectedCode] = useState<string | null>(null);

  const planByCode = useMemo(() => {
    const map = new Map<string, PlanCourse>();
    for (const p of state.plan) {
      map.set(normalizeCodeKey(p.code), p);
    }
    return map;
  }, [state.plan]);

  const items: MergedCompletedCourse[] = useMemo(() => {
    return state.completedArchive.map((archive) => ({
      archive,
      planCourse: planByCode.get(normalizeCodeKey(archive.code)) || null,
    }));
  }, [state.completedArchive, planByCode]);

  const terms = useMemo(() => {
    const set = new Set<string>();
    for (const item of items) {
      const t = (item.archive.term || item.planCourse?.term || '').trim();
      if (t) set.add(t);
    }
    return Array.from(set);
  }, [items]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return items.filter(({ archive, planCourse }) => {
      const term = (archive.term || planCourse?.term || '').trim();
      if (selectedTerm !== 'all' && term !== selectedTerm) return false;
      if (!q) return true;
      return (
        archive.code.toLowerCase().includes(q) ||
        archive.name.toLowerCase().includes(q) ||
        term.toLowerCase().includes(q) ||
        (archive.finalLetter || '').toLowerCase().includes(q)
      );
    });
  }, [items, search, selectedTerm]);

  const scale = state.config.scale;
  const totalCompletedCh = items.reduce((s, x) => s + (Number(x.archive.ch) || 0), 0);

  // Compute weighted average in the active scale across graded courses (excluding P)
  const { gradedSum, gradedCh } = items.reduce(
    (acc, { archive }) => {
      if (isNonGpaLetter(archive.finalLetter)) return acc;
      const pts = resolvePlanCoursePoints(
        {
          code: archive.code,
          name: archive.name,
          ch: archive.ch,
          cat: 'major',
          prereqs: [],
          status: 'completed',
          term: archive.term,
          finalScore: archive.finalScore,
          finalLetter: archive.finalLetter,
          finalPoints: archive.finalPoints,
          gradeScale: archive.gradeScale,
        },
        scale
      );
      const ch = Number(archive.ch) || 0;
      if (typeof pts === 'number' && !Number.isNaN(pts) && ch > 0) {
        acc.gradedSum += pts * ch;
        acc.gradedCh += ch;
      }
      return acc;
    },
    { gradedSum: 0, gradedCh: 0 }
  );
  const avgInScale = gradedCh > 0 ? gradedSum / gradedCh : null;

  const selectedEntry = selectedCode
    ? items.find((x) => normalizeCodeKey(x.archive.code) === normalizeCodeKey(selectedCode)) || null
    : null;

  useModalBehavior(Boolean(selectedEntry), () => setSelectedCode(null));

  const getCategoryLabel = (cat?: CourseCategory) => {
    if (cat === 'university') return dict.catUniversity;
    if (cat === 'college') return dict.catCollege;
    if (cat === 'elective') return dict.catElective;
    return dict.catMajor;
  };

  const resolveArchivePoints = (archive: CompletedArchiveItem): number | null => {
    if (isNonGpaLetter(archive.finalLetter)) return null;
    return resolvePlanCoursePoints(
      {
        code: archive.code,
        name: archive.name,
        ch: archive.ch,
        cat: 'major',
        prereqs: [],
        status: 'completed',
        term: archive.term,
        finalScore: archive.finalScore,
        finalLetter: archive.finalLetter,
        finalPoints: archive.finalPoints,
        gradeScale: archive.gradeScale,
      },
      scale
    );
  };

  const getGradeTone = (archive: CompletedArchiveItem) => {
    if (isNonGpaLetter(archive.finalLetter)) {
      return 'text-emerald-700 dark:text-emerald-400';
    }
    const pts = resolveArchivePoints(archive);
    if (typeof pts === 'number') {
      return getGpaColorClass(pts, scale, true);
    }
    if (typeof archive.finalScore === 'number') {
      return getGradeInfo(archive.finalScore, scale).colorClass;
    }
    return 'text-emerald-700 dark:text-emerald-400';
  };

  return (
    <div className="space-y-5">
      {/* Unified Executive Summary Strip */}
      <section className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-lg grid grid-cols-1 sm:grid-cols-3 divide-y sm:divide-y-0 sm:divide-x rtl:divide-x-reverse divide-slate-200 dark:divide-slate-800">
        <div className="p-5">
          <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">
            {dict.completedCountLbl}
          </p>
          <p className="mt-1.5 text-3xl font-extrabold font-mono tabular-nums text-slate-900 dark:text-slate-100">
            {items.length}
          </p>
        </div>

        <div className="p-5">
          <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">
            {dict.completedChLbl}
          </p>
          <div className="mt-1.5 flex items-baseline gap-1.5">
            <span className="text-3xl font-extrabold font-mono tabular-nums text-[#1E40AF] dark:text-[#60A5FA]">
              {totalCompletedCh}
            </span>
            <span className="text-xs font-semibold text-slate-400">{dict.chUnit}</span>
          </div>
        </div>

        <div className="p-5">
          <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">
            {dict.avgScoreLbl}
          </p>
          <div className="mt-1.5 flex items-baseline gap-1.5">
            <span
              className={`text-3xl font-extrabold font-mono tabular-nums ${
                avgInScale !== null
                  ? getGpaColorClass(avgInScale, scale, true)
                  : 'text-slate-400 dark:text-slate-500'
              }`}
            >
              {avgInScale !== null ? formatGpaValue(avgInScale, scale) : '—'}
            </span>
            {avgInScale !== null && (
              <span className="text-xs font-semibold text-slate-400 font-mono">
                {formatScaleDenominator(scale)}
              </span>
            )}
          </div>
        </div>
      </section>

      {/* Search & Term Filter Tabs */}
      {items.length > 0 && (
        <section className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-lg p-3.5 flex flex-col md:flex-row md:items-center gap-3">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute top-1/2 -translate-y-1/2 start-3" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={dict.searchPlaceholder}
              className="w-full ps-9 pe-3.5 py-2 rounded-md bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:border-[#1B365D] dark:focus:border-[#3B82F6]"
            />
          </div>

          {terms.length > 0 && (
            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={() => setSelectedTerm('all')}
                className={`px-3 py-1.5 rounded-md text-xs font-semibold border transition-colors whitespace-nowrap ${
                  selectedTerm === 'all'
                    ? 'bg-[#1B365D] dark:bg-[#2563EB] text-white border-[#1B365D] dark:border-[#2563EB]'
                    : 'bg-slate-50 dark:bg-slate-900 text-slate-600 dark:text-slate-400 border-slate-200 dark:border-slate-800 hover:text-slate-900 dark:hover:text-slate-100'
                }`}
              >
                {dict.allTermsFilter}
              </button>
              {terms.map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => setSelectedTerm(t)}
                  className={`px-3 py-1.5 rounded-md text-xs font-semibold border transition-colors whitespace-nowrap ${
                    selectedTerm === t
                      ? 'bg-[#1B365D] dark:bg-[#2563EB] text-white border-[#1B365D] dark:border-[#2563EB]'
                      : 'bg-slate-50 dark:bg-slate-900 text-slate-600 dark:text-slate-400 border-slate-200 dark:border-slate-800 hover:text-slate-900 dark:hover:text-slate-100'
                  }`}
                >
                  {t}
                </button>
              ))}
            </div>
          )}
        </section>
      )}

      {/* Completed Course Cards Grid */}
      {items.length === 0 ? (
        <section className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-lg p-12 text-center space-y-3">
          <CheckCircle2 className="w-9 h-9 text-slate-400 mx-auto opacity-60" />
          <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">
            {dict.archiveEmpty}
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 max-w-md mx-auto">
            {dict.archiveSub}
          </p>
        </section>
      ) : filtered.length === 0 ? (
        <section className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-lg p-8 text-center space-y-3">
          <p className="text-sm font-semibold text-slate-500 dark:text-slate-400">
            {dict.noMatchingCourses}
          </p>
          <button
            type="button"
            onClick={() => {
              setSearch('');
              setSelectedTerm('all');
            }}
            className="px-4 py-2 rounded-md bg-[#1B365D] dark:bg-[#2563EB] text-white text-xs font-semibold"
          >
            {dict.showAllCourses}
          </button>
        </section>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3.5">
          {filtered.map(({ archive, planCourse }) => {
            const term = (archive.term || planCourse?.term || '').trim();
            const gradeTone = getGradeTone(archive);
            const isPassOnly = isNonGpaLetter(archive.finalLetter);
            const resolvedPts = resolveArchivePoints(archive);

            return (
              <button
                key={archive.code}
                type="button"
                onClick={() => setSelectedCode(archive.code)}
                className="text-start bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 hover:border-[#1B365D]/40 dark:hover:border-blue-500/40 rounded-lg p-4 flex flex-col justify-between gap-3.5 transition-colors group"
              >
                <div className="space-y-1.5 w-full">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="text-xs font-bold font-mono text-[#1E40AF] dark:text-[#60A5FA]">
                        {archive.code} · {archive.ch} {dict.chShort}
                      </div>
                      <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100 mt-1 leading-snug line-clamp-2">
                        {archive.name}
                      </h3>
                    </div>

                    <div className="text-end shrink-0">
                      <div className={`text-2xl font-extrabold font-mono leading-none ${gradeTone}`}>
                        {archive.finalLetter || '✓'}
                      </div>
                      <div className="text-[11px] font-bold font-mono tabular-nums text-slate-500 dark:text-slate-400 mt-1">
                        {isPassOnly
                          ? dict.passedNoGrade
                          : typeof resolvedPts === 'number'
                            ? formatGpaValue(resolvedPts, scale)
                            : typeof archive.finalScore === 'number'
                              ? `${archive.finalScore}%`
                              : '—'}
                      </div>
                    </div>
                  </div>
                </div>

                <div className="w-full pt-3 border-t border-slate-200/80 dark:border-slate-800 flex items-center justify-between gap-2 text-[11px]">
                  <span className="text-slate-500 dark:text-slate-400 truncate">
                    {term || getCategoryLabel(planCourse?.cat)}
                  </span>
                  <span className="font-semibold text-[#1E40AF] dark:text-[#60A5FA] shrink-0 group-hover:underline">
                    {dict.tapCardForDetails}
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      )}

      {/* Full Completed Course Detail Modal */}
      {selectedEntry && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs"
          onClick={() => setSelectedCode(null)}
        >
          <div
            className="w-full max-w-lg max-h-[90vh] flex flex-col bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-lg shadow-2xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header */}
            <div className="px-5 py-4 bg-slate-50/80 dark:bg-slate-900/60 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3 shrink-0">
              <div className="min-w-0">
                <p className="text-[11px] font-bold font-mono text-[#1E40AF] dark:text-[#60A5FA]">
                  {selectedEntry.archive.code} · {selectedEntry.archive.ch} {dict.chUnit}
                </p>
                <h3 className="text-base font-bold text-slate-900 dark:text-slate-100 truncate mt-0.5">
                  {selectedEntry.archive.name}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setSelectedCode(null)}
                className="w-8 h-8 rounded-md bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 flex items-center justify-center text-slate-500 dark:text-slate-400 shrink-0"
                aria-label="Close"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Body */}
            <div className="p-5 overflow-y-auto space-y-5">
              {/* Unified Grade KPI Strip */}
              {(() => {
                const isPassOnly = isNonGpaLetter(selectedEntry.archive.finalLetter);
                const resolvedPts = resolveArchivePoints(selectedEntry.archive);
                const classif =
                  !isPassOnly && typeof resolvedPts === 'number'
                    ? getScaleClassification(resolvedPts, scale, state.lang, true)
                    : null;

                return (
                  <div className="space-y-2">
                    <div className="grid grid-cols-3 divide-x rtl:divide-x-reverse divide-slate-200 dark:divide-slate-800 border border-slate-200 dark:border-slate-800 rounded-md bg-slate-50/60 dark:bg-slate-900/50 text-center">
                      <div className="p-3.5">
                        <p className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                          {dict.gradeLabel}
                        </p>
                        <p
                          className={`mt-1 text-2xl font-extrabold font-mono ${getGradeTone(
                            selectedEntry.archive
                          )}`}
                        >
                          {selectedEntry.archive.finalLetter || dict.passedNoGrade}
                        </p>
                      </div>

                      <div className="p-3.5">
                        <p className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                          {dict.projected}
                        </p>
                        <p className="mt-1 text-2xl font-extrabold font-mono tabular-nums text-slate-900 dark:text-slate-100">
                          {typeof selectedEntry.archive.finalScore === 'number'
                            ? `${selectedEntry.archive.finalScore}%`
                            : '—'}
                        </p>
                      </div>

                      <div className="p-3.5">
                        <p className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                          {dict.gpaPointsLbl}
                        </p>
                        <p className="mt-1 text-2xl font-extrabold font-mono tabular-nums text-[#1E40AF] dark:text-[#60A5FA]">
                          {isPassOnly || resolvedPts === null
                            ? '—'
                            : formatGpaValue(resolvedPts, scale)}
                          {!isPassOnly && resolvedPts !== null && (
                            <span className="text-[11px] text-slate-400 font-normal ms-1">
                              {formatScaleDenominator(scale)}
                            </span>
                          )}
                        </p>
                      </div>
                    </div>

                    {isPassOnly ? (
                      <p className="text-[11px] text-center font-medium text-emerald-700 dark:text-emerald-400">
                        {dict.passCreditOnlyHint}
                      </p>
                    ) : classif ? (
                      <p className={`text-[11px] text-center font-bold ${classif.colorClass}`}>
                        {classif.label}
                      </p>
                    ) : null}
                  </div>
                );
              })()}

              {/* Metadata Details */}
              <div className="rounded-md bg-slate-50/60 dark:bg-slate-900/50 border border-slate-200 dark:border-slate-800 divide-y divide-slate-200/80 dark:divide-slate-800 text-xs">
                <div className="px-4 py-2.5 flex items-center justify-between gap-2">
                  <span className="text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
                    <BookOpen className="w-3.5 h-3.5" />
                    <span>{dict.categoryLbl}</span>
                  </span>
                  <span className="font-semibold text-slate-900 dark:text-slate-100">
                    {getCategoryLabel(selectedEntry.planCourse?.cat)}
                  </span>
                </div>

                <div className="px-4 py-2.5 flex items-center justify-between gap-2">
                  <span className="text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
                    <Calendar className="w-3.5 h-3.5" />
                    <span>{dict.termLbl}</span>
                  </span>
                  <span className="font-semibold text-slate-900 dark:text-slate-100">
                    {(selectedEntry.archive.term || selectedEntry.planCourse?.term || '').trim() ||
                      '—'}
                  </span>
                </div>

                {selectedEntry.planCourse?.prereqs && selectedEntry.planCourse.prereqs.length > 0 && (
                  <div className="px-4 py-2.5 flex items-center justify-between gap-2">
                    <span className="text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
                      <Award className="w-3.5 h-3.5" />
                      <span>{dict.prereqLabel}</span>
                    </span>
                    <span className="font-semibold font-mono text-slate-900 dark:text-slate-100">
                      {selectedEntry.planCourse.prereqs.join(', ')}
                    </span>
                  </div>
                )}

                {selectedEntry.archive.savedCourseData && (
                  <div className="px-4 py-2.5 flex items-center justify-between gap-2">
                    <span className="text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
                      <UserCheck className="w-3.5 h-3.5" />
                      <span>{dict.attendanceLabel}</span>
                    </span>
                    <span className="font-bold font-mono tabular-nums text-emerald-700 dark:text-emerald-400">
                      {selectedEntry.archive.savedCourseData.attendance}%
                    </span>
                  </div>
                )}
              </div>

              {/* Saved Assessment Breakdown */}
              <div className="space-y-2">
                <div className="flex items-center gap-1.5 text-xs font-bold text-slate-900 dark:text-slate-100">
                  <ClipboardList className="w-4 h-4 text-[#1B365D] dark:text-[#60A5FA]" />
                  <span>{dict.assessmentBreakdownLbl}</span>
                </div>

                {selectedEntry.archive.savedCourseData &&
                selectedEntry.archive.savedCourseData.items.length > 0 ? (
                  <div className="rounded-md bg-slate-50/60 dark:bg-slate-900/50 border border-slate-200 dark:border-slate-800 divide-y divide-slate-200/80 dark:divide-slate-800">
                    {selectedEntry.archive.savedCourseData.items.map((it, idx) => (
                      <div
                        key={it.id + idx}
                        className="px-4 py-2.5 flex items-center justify-between gap-3 text-xs"
                      >
                        <div className="min-w-0">
                          <span className="font-semibold text-slate-900 dark:text-slate-100">
                            {it.name}
                          </span>
                          <span className="ms-2 text-[11px] font-mono text-slate-400">
                            ({it.weight}%)
                          </span>
                        </div>
                        <span className="font-mono font-bold tabular-nums text-slate-900 dark:text-slate-100 shrink-0">
                          {it.score} / {it.max}
                        </span>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-xs text-slate-500 dark:text-slate-400 p-3.5 rounded-md bg-slate-50 dark:bg-slate-900/50 border border-slate-200 dark:border-slate-800">
                    {dict.noBreakdownSaved}
                  </p>
                )}
              </div>

              {/* Actions */}
              <div className="pt-3 border-t border-slate-200 dark:border-slate-800 space-y-2">
                <button
                  type="button"
                  onClick={() => {
                    const code = selectedEntry.archive.code;
                    setSelectedCode(null);
                    onRetakeNow(code);
                  }}
                  className="w-full py-2.5 px-4 rounded-md bg-[#1B365D] hover:bg-[#132847] dark:bg-[#2563EB] dark:hover:bg-[#3B82F6] text-white text-xs font-semibold flex items-center justify-center gap-2 transition-colors"
                >
                  <RotateCcw className="w-4 h-4" />
                  <span>{dict.retakeNowBtn}</span>
                </button>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      const code = selectedEntry.archive.code;
                      setSelectedCode(null);
                      onRetakeLater(code);
                    }}
                    className="py-2.5 px-3.5 rounded-md bg-amber-50 dark:bg-amber-950/40 hover:bg-amber-100 dark:hover:bg-amber-950/70 border border-amber-200 dark:border-amber-900/60 text-amber-800 dark:text-amber-400 text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors"
                  >
                    <Calendar className="w-3.5 h-3.5 shrink-0" />
                    <span className="truncate">{dict.retakeLaterBtn}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      const arch = selectedEntry.archive;
                      setSelectedCode(null);
                      onEditCompleted(arch);
                    }}
                    className="py-2.5 px-3.5 rounded-md bg-slate-50 dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-200 text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors"
                  >
                    <Pencil className="w-3.5 h-3.5 shrink-0" />
                    <span className="truncate">{dict.editLabel}</span>
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
