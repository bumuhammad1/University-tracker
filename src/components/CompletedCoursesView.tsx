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
import { getGradeInfo, normalizeCodeKey } from '../utils/academicEngine';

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

  const totalCompletedCh = items.reduce((s, x) => s + (Number(x.archive.ch) || 0), 0);
  const scoredItems = items.filter((x) => typeof x.archive.finalScore === 'number');
  const avgScore =
    scoredItems.length > 0
      ? Math.round(
          (scoredItems.reduce((s, x) => s + (x.archive.finalScore || 0), 0) / scoredItems.length) *
            10
        ) / 10
      : null;

  const maxScale = state.config.scale === 'five' ? 5 : 4;

  const selectedEntry = selectedCode
    ? items.find((x) => normalizeCodeKey(x.archive.code) === normalizeCodeKey(selectedCode)) || null
    : null;

  const getCategoryLabel = (cat?: CourseCategory) => {
    if (cat === 'university') return dict.catUniversity;
    if (cat === 'college') return dict.catCollege;
    if (cat === 'elective') return dict.catElective;
    return dict.catMajor;
  };

  const getGradeTone = (score: number | null, letter?: string) => {
    if (typeof score === 'number') {
      return getGradeInfo(score, state.config.scale).colorClass;
    }
    if (letter && /^A/i.test(letter)) return 'text-[#248A3D] dark:text-[#30D158]';
    if (letter && /^B/i.test(letter)) return 'text-[#0071E3] dark:text-[#2997FF]';
    return 'text-[#248A3D] dark:text-[#30D158]';
  };

  return (
    <div className="space-y-6">
      {/* Top Summary Strip */}
      <section className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white dark:bg-[#161617] border border-black/[0.08] dark:border-white/[0.1] rounded-2xl p-5">
          <p className="text-xs font-semibold text-[#6E6E73] dark:text-[#86868B]">
            {dict.completedCountLbl}
          </p>
          <p className="mt-1.5 text-3xl font-black font-mono tabular-nums text-[#1D1D1F] dark:text-[#F5F5F7]">
            {items.length}
          </p>
        </div>

        <div className="bg-white dark:bg-[#161617] border border-black/[0.08] dark:border-white/[0.1] rounded-2xl p-5">
          <p className="text-xs font-semibold text-[#6E6E73] dark:text-[#86868B]">
            {dict.completedChLbl}
          </p>
          <div className="mt-1.5 flex items-baseline gap-1.5">
            <span className="text-3xl font-black font-mono tabular-nums text-[#0071E3] dark:text-[#2997FF]">
              {totalCompletedCh}
            </span>
            <span className="text-xs font-semibold text-[#86868B]">{dict.chUnit}</span>
          </div>
        </div>

        <div className="bg-white dark:bg-[#161617] border border-black/[0.08] dark:border-white/[0.1] rounded-2xl p-5">
          <p className="text-xs font-semibold text-[#6E6E73] dark:text-[#86868B]">
            {dict.avgScoreLbl}
          </p>
          <p className="mt-1.5 text-3xl font-black font-mono tabular-nums text-[#248A3D] dark:text-[#30D158]">
            {avgScore !== null ? `${avgScore}%` : '—'}
          </p>
        </div>
      </section>

      {/* Search & Term Filter Tabs */}
      {items.length > 0 && (
        <section className="bg-white dark:bg-[#161617] border border-black/[0.08] dark:border-white/[0.1] rounded-2xl p-4 flex flex-col md:flex-row md:items-center gap-3">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-[#86868B] absolute top-1/2 -translate-y-1/2 start-3.5" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={dict.searchPlaceholder}
              className="w-full ps-10 pe-3.5 py-2.5 rounded-xl bg-[#F5F5F7] dark:bg-[#1D1D1F] border border-black/[0.08] dark:border-white/[0.1] text-xs text-[#1D1D1F] dark:text-[#F5F5F7] placeholder:text-[#86868B] focus:outline-none focus:border-[#0071E3] dark:focus:border-[#2997FF]"
            />
          </div>

          {terms.length > 0 && (
            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={() => setSelectedTerm('all')}
                className={`px-3 py-2 rounded-xl text-xs font-bold transition-colors ${
                  selectedTerm === 'all'
                    ? 'bg-[#1D1D1F] dark:bg-[#F5F5F7] text-white dark:text-[#1D1D1F]'
                    : 'bg-[#F5F5F7] dark:bg-[#1D1D1F] text-[#6E6E73] dark:text-[#A1A1A6] hover:text-[#1D1D1F] dark:hover:text-[#F5F5F7]'
                }`}
              >
                {dict.allTermsFilter}
              </button>
              {terms.map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => setSelectedTerm(t)}
                  className={`px-3 py-2 rounded-xl text-xs font-bold transition-colors ${
                    selectedTerm === t
                      ? 'bg-[#1D1D1F] dark:bg-[#F5F5F7] text-white dark:text-[#1D1D1F]'
                      : 'bg-[#F5F5F7] dark:bg-[#1D1D1F] text-[#6E6E73] dark:text-[#A1A1A6] hover:text-[#1D1D1F] dark:hover:text-[#F5F5F7]'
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
        <section className="bg-white dark:bg-[#161617] border border-black/[0.08] dark:border-white/[0.1] rounded-2xl p-12 text-center space-y-3">
          <CheckCircle2 className="w-10 h-10 text-[#86868B] mx-auto opacity-60" />
          <h3 className="text-base font-extrabold text-[#1D1D1F] dark:text-[#F5F5F7]">
            {dict.archiveEmpty}
          </h3>
          <p className="text-xs text-[#6E6E73] dark:text-[#86868B] max-w-md mx-auto">
            {dict.archiveSub}
          </p>
        </section>
      ) : filtered.length === 0 ? (
        <section className="bg-white dark:bg-[#161617] border border-black/[0.08] dark:border-white/[0.1] rounded-2xl p-8 text-center space-y-3">
          <p className="text-sm font-semibold text-[#6E6E73] dark:text-[#86868B]">
            {dict.noMatchingCourses}
          </p>
          <button
            type="button"
            onClick={() => {
              setSearch('');
              setSelectedTerm('all');
            }}
            className="px-4 py-2 rounded-xl bg-[#0071E3] text-white text-xs font-bold"
          >
            {dict.showAllCourses}
          </button>
        </section>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {filtered.map(({ archive, planCourse }) => {
            const term = (archive.term || planCourse?.term || '').trim();
            const gradeTone = getGradeTone(archive.finalScore, archive.finalLetter);

            return (
              <button
                key={archive.code}
                type="button"
                onClick={() => setSelectedCode(archive.code)}
                className="text-start bg-white dark:bg-[#161617] border border-black/[0.08] dark:border-white/[0.1] hover:border-[#0071E3]/50 dark:hover:border-[#2997FF]/50 rounded-2xl p-5 flex flex-col justify-between gap-4 transition-all group"
              >
                <div className="space-y-2 w-full">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="text-xs font-bold font-mono text-[#0071E3] dark:text-[#2997FF]">
                        {archive.code} · {archive.ch} {dict.chShort}
                      </div>
                      <h3 className="text-sm font-extrabold text-[#1D1D1F] dark:text-[#F5F5F7] mt-1 leading-snug line-clamp-2">
                        {archive.name}
                      </h3>
                    </div>

                    <div className="text-end shrink-0">
                      <div className={`text-2xl font-black font-mono leading-none ${gradeTone}`}>
                        {archive.finalLetter || '✓'}
                      </div>
                      {typeof archive.finalScore === 'number' && (
                        <div className="text-[11px] font-bold font-mono text-[#6E6E73] dark:text-[#86868B] mt-1">
                          {archive.finalScore}%
                        </div>
                      )}
                    </div>
                  </div>
                </div>

                <div className="w-full pt-3 border-t border-black/[0.06] dark:border-white/[0.08] flex items-center justify-between gap-2 text-[11px]">
                  <span className="text-[#6E6E73] dark:text-[#86868B] truncate">
                    {term || getCategoryLabel(planCourse?.cat)}
                  </span>
                  <span className="font-bold text-[#0071E3] dark:text-[#2997FF] shrink-0 group-hover:underline">
                    {dict.tapCardForDetails}
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      )}

      {/* Full Completed Course Detail Modal (All details + Retake options) */}
      {selectedEntry && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-md"
          onClick={() => setSelectedCode(null)}
        >
          <div
            className="w-full max-w-lg max-h-[90vh] flex flex-col bg-white dark:bg-[#161617] border border-black/[0.08] dark:border-white/[0.1] rounded-2xl shadow-2xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header */}
            <div className="px-6 py-4 border-b border-black/[0.06] dark:border-white/[0.08] flex items-center justify-between gap-3 shrink-0">
              <div className="min-w-0">
                <p className="text-[11px] font-bold font-mono text-[#0071E3] dark:text-[#2997FF]">
                  {selectedEntry.archive.code} · {selectedEntry.archive.ch} {dict.chUnit}
                </p>
                <h3 className="text-base font-extrabold text-[#1D1D1F] dark:text-[#F5F5F7] truncate mt-0.5">
                  {selectedEntry.archive.name}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setSelectedCode(null)}
                className="w-8 h-8 rounded-full bg-black/[0.04] dark:bg-white/[0.06] hover:bg-black/[0.08] dark:hover:bg-white/[0.12] flex items-center justify-center text-[#6E6E73] dark:text-[#86868B] shrink-0"
                aria-label="Close"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Body */}
            <div className="p-6 overflow-y-auto space-y-5">
              {/* Grade KPI Row */}
              <div className="grid grid-cols-3 gap-3 text-center">
                <div className="p-3.5 rounded-2xl bg-[#F5F5F7] dark:bg-[#1D1D1F]">
                  <p className="text-[11px] font-semibold text-[#6E6E73] dark:text-[#86868B]">
                    {dict.gradeLabel}
                  </p>
                  <p
                    className={`mt-1 text-2xl font-black font-mono ${getGradeTone(
                      selectedEntry.archive.finalScore,
                      selectedEntry.archive.finalLetter
                    )}`}
                  >
                    {selectedEntry.archive.finalLetter || dict.passedNoGrade}
                  </p>
                </div>

                <div className="p-3.5 rounded-2xl bg-[#F5F5F7] dark:bg-[#1D1D1F]">
                  <p className="text-[11px] font-semibold text-[#6E6E73] dark:text-[#86868B]">
                    {dict.projected}
                  </p>
                  <p className="mt-1 text-2xl font-black font-mono text-[#1D1D1F] dark:text-[#F5F5F7]">
                    {typeof selectedEntry.archive.finalScore === 'number'
                      ? `${selectedEntry.archive.finalScore}%`
                      : '—'}
                  </p>
                </div>

                <div className="p-3.5 rounded-2xl bg-[#F5F5F7] dark:bg-[#1D1D1F]">
                  <p className="text-[11px] font-semibold text-[#6E6E73] dark:text-[#86868B]">
                    {dict.gpaPointsLbl}
                  </p>
                  <p className="mt-1 text-2xl font-black font-mono text-[#0071E3] dark:text-[#2997FF]">
                    {typeof selectedEntry.archive.finalPoints === 'number'
                      ? selectedEntry.archive.finalPoints.toFixed(2)
                      : typeof selectedEntry.archive.finalScore === 'number'
                        ? getGradeInfo(selectedEntry.archive.finalScore, state.config.scale).points.toFixed(2)
                        : '—'}
                    <span className="text-[11px] text-[#86868B] font-normal">/{maxScale}</span>
                  </p>
                </div>
              </div>

              {/* Metadata Details */}
              <div className="p-4 rounded-2xl bg-[#F5F5F7] dark:bg-[#1D1D1F] border border-black/[0.06] dark:border-white/[0.08] space-y-2.5 text-xs">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[#6E6E73] dark:text-[#86868B] flex items-center gap-1.5">
                    <BookOpen className="w-3.5 h-3.5" />
                    <span>{dict.categoryLbl}</span>
                  </span>
                  <span className="font-bold text-[#1D1D1F] dark:text-[#F5F5F7]">
                    {getCategoryLabel(selectedEntry.planCourse?.cat)}
                  </span>
                </div>

                <div className="flex items-center justify-between gap-2">
                  <span className="text-[#6E6E73] dark:text-[#86868B] flex items-center gap-1.5">
                    <Calendar className="w-3.5 h-3.5" />
                    <span>{dict.termLbl}</span>
                  </span>
                  <span className="font-bold text-[#1D1D1F] dark:text-[#F5F5F7]">
                    {(selectedEntry.archive.term || selectedEntry.planCourse?.term || '').trim() ||
                      '—'}
                  </span>
                </div>

                {selectedEntry.planCourse?.prereqs && selectedEntry.planCourse.prereqs.length > 0 && (
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[#6E6E73] dark:text-[#86868B] flex items-center gap-1.5">
                      <Award className="w-3.5 h-3.5" />
                      <span>{dict.prereqLabel}</span>
                    </span>
                    <span className="font-bold font-mono text-[#1D1D1F] dark:text-[#F5F5F7]">
                      {selectedEntry.planCourse.prereqs.join(', ')}
                    </span>
                  </div>
                )}

                {selectedEntry.archive.savedCourseData && (
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[#6E6E73] dark:text-[#86868B] flex items-center gap-1.5">
                      <UserCheck className="w-3.5 h-3.5" />
                      <span>{dict.attendanceLabel}</span>
                    </span>
                    <span className="font-bold font-mono text-[#248A3D] dark:text-[#30D158]">
                      {selectedEntry.archive.savedCourseData.attendance}%
                    </span>
                  </div>
                )}
              </div>

              {/* Saved Assessment Breakdown */}
              <div className="space-y-2.5">
                <div className="flex items-center gap-1.5 text-xs font-extrabold text-[#1D1D1F] dark:text-[#F5F5F7]">
                  <ClipboardList className="w-4 h-4 text-[#0071E3] dark:text-[#2997FF]" />
                  <span>{dict.assessmentBreakdownLbl}</span>
                </div>

                {selectedEntry.archive.savedCourseData &&
                selectedEntry.archive.savedCourseData.items.length > 0 ? (
                  <div className="rounded-2xl bg-[#F5F5F7] dark:bg-[#1D1D1F] border border-black/[0.06] dark:border-white/[0.08] divide-y divide-black/[0.06] dark:divide-white/[0.08]">
                    {selectedEntry.archive.savedCourseData.items.map((it, idx) => (
                      <div
                        key={it.id + idx}
                        className="px-4 py-2.5 flex items-center justify-between gap-3 text-xs"
                      >
                        <div className="min-w-0">
                          <span className="font-semibold text-[#1D1D1F] dark:text-[#F5F5F7]">
                            {it.name}
                          </span>
                          <span className="ms-2 text-[11px] font-mono text-[#86868B]">
                            ({it.weight}%)
                          </span>
                        </div>
                        <span className="font-mono font-bold text-[#1D1D1F] dark:text-[#F5F5F7] shrink-0">
                          {it.score} / {it.max}
                        </span>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-xs text-[#6E6E73] dark:text-[#86868B] p-3.5 rounded-xl bg-[#F5F5F7] dark:bg-[#1D1D1F]">
                    {dict.noBreakdownSaved}
                  </p>
                )}
              </div>

              {/* Actions: Retake Now, Schedule Retake Later, Edit Grade */}
              <div className="pt-3 border-t border-black/[0.06] dark:border-white/[0.08] space-y-2.5">
                <button
                  type="button"
                  onClick={() => {
                    const code = selectedEntry.archive.code;
                    setSelectedCode(null);
                    onRetakeNow(code);
                  }}
                  className="w-full py-2.5 px-4 rounded-xl bg-[#0071E3] hover:bg-[#0077ED] text-white text-xs font-bold flex items-center justify-center gap-2 transition-colors"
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
                    className="py-2.5 px-3.5 rounded-xl bg-[#FF9F0A]/12 hover:bg-[#FF9F0A]/20 text-[#B25000] dark:text-[#FF9F0A] text-xs font-bold flex items-center justify-center gap-1.5 transition-colors"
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
                    className="py-2.5 px-3.5 rounded-xl bg-[#F5F5F7] dark:bg-[#1D1D1F] hover:bg-black/[0.06] dark:hover:bg-white/[0.08] border border-black/[0.08] dark:border-white/[0.1] text-[#1D1D1F] dark:text-[#F5F5F7] text-xs font-bold flex items-center justify-center gap-1.5 transition-colors"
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
