import { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Plus,
  RotateCcw,
  Save,
  Scale,
  SlidersHorizontal,
  Target,
  Trash2,
  X,
} from 'lucide-react';
import type { LocaleDict } from '../locales';
import type { ActiveCourse, AppState, NonGpaStatus, OverallStats } from '../types/academic';
import {
  calcCourseMetrics,
  calcOverallStats,
  formatGpaValue,
  formatScaleDenominator,
  getCourseGpaStepImpact,
  getFinalTargetRows,
  getGpaColorClass,
  getGpaProgressPct,
  getGradeInfo,
  getScaleBounds,
  getScaleClassification,
  getTargetPresets,
  isReverseScale,
  normalizeCodeKey,
} from '../utils/academicEngine';
import { FreeNumberInput } from './FreeNumberInput';
import { PrecisionSlider } from './PrecisionSlider';

interface SimulatorViewProps {
  state: AppState;
  stats: OverallStats;
  dict: LocaleDict;
  onSelectCourse: (code: string) => void;
  onOpenAddCourse: () => void;
  onRemoveActiveCourse: (code: string) => void;
  onSaveCourseDraft: (course: ActiveCourse) => void;
  onApproveCourse: (code: string, courseOverride?: ActiveCourse) => void;
}

function getDefaultTargetForScale(scale: AppState['config']['scale']): number {
  switch (scale) {
    case 'five':
      return 4.5;
    case 'four_three':
      return 3.7;
    case 'percentage':
      return 85;
    case 'twenty':
      return 15;
    case 'ten':
      return 8.5;
    case 'uk':
      return 70;
    case 'german':
      return 1.7;
    case 'minus':
    case 'standard':
    default:
      return 3.5;
  }
}

function cloneCourse(course: ActiveCourse): ActiveCourse {
  return {
    ...course,
    bonus: Number(course.bonus) || 0,
    items: (course.items || []).map((it) => ({ ...it })),
  };
}

function areCourseDraftsEqual(a: ActiveCourse | null, b: ActiveCourse | null): boolean {
  if (!a || !b) return a === b;
  if ((a.nonGpaStatus || null) !== (b.nonGpaStatus || null)) return false;
  if ((Number(a.bonus) || 0) !== (Number(b.bonus) || 0)) return false;
  if (a.items.length !== b.items.length) return false;
  for (let i = 0; i < a.items.length; i++) {
    const x = a.items[i];
    const y = b.items[i];
    if (
      x.id !== y.id ||
      x.name !== y.name ||
      Number(x.weight) !== Number(y.weight) ||
      Number(x.max) !== Number(y.max) ||
      Number(x.score) !== Number(y.score) ||
      Boolean(x.graded) !== Boolean(y.graded)
    ) {
      return false;
    }
  }
  return true;
}

export function SimulatorView({
  state,
  stats,
  dict,
  onSelectCourse,
  onOpenAddCourse,
  onRemoveActiveCourse,
  onSaveCourseDraft,
  onApproveCourse,
}: SimulatorViewProps) {
  const scale = state.config.scale;
  const bounds = getScaleBounds(scale);
  const reverse = isReverseScale(scale);
  const isRtl = state.lang === 'ar';

  const [targetOpen, setTargetOpen] = useState(false);
  const [targetGpa, setTargetGpa] = useState<number>(() => getDefaultTargetForScale(scale));
  const [nudgeSave, setNudgeSave] = useState(false);
  const nudgeTimerRef = useRef<number | null>(null);

  useEffect(() => {
    setTargetGpa(getDefaultTargetForScale(scale));
  }, [scale]);

  // Only open the drawer when a course code is explicitly selected
  const savedCourse = useMemo(
    () =>
      state.selectedSimCode
        ? state.activeCourses.find(
            (c) => normalizeCodeKey(c.code) === normalizeCodeKey(state.selectedSimCode)
          ) || null
        : null,
    [state.activeCourses, state.selectedSimCode]
  );

  const [draftCourse, setDraftCourse] = useState<ActiveCourse | null>(() =>
    savedCourse ? cloneCourse(savedCourse) : null
  );

  useEffect(() => {
    setDraftCourse(savedCourse ? cloneCourse(savedCourse) : null);
    setNudgeSave(false);
  }, [savedCourse]);

  const isDirty = useMemo(
    () => Boolean(draftCourse && savedCourse && !areCourseDraftsEqual(draftCourse, savedCourse)),
    [draftCourse, savedCourse]
  );

  const triggerSaveNudge = () => {
    setNudgeSave(true);
    if (nudgeTimerRef.current) window.clearTimeout(nudgeTimerRef.current);
    nudgeTimerRef.current = window.setTimeout(() => setNudgeSave(false), 2400);
  };

  useEffect(() => {
    return () => {
      if (nudgeTimerRef.current) window.clearTimeout(nudgeTimerRef.current);
    };
  }, []);

  const attemptCloseDrawer = () => {
    if (!savedCourse) return;
    if (isDirty) {
      triggerSaveNudge();
      return;
    }
    onSelectCourse('');
  };

  // Close drawer on Escape key & strictly lock background scroll while open
  useEffect(() => {
    if (!savedCourse) return;

    const prevBodyOverflow = document.body.style.overflow;
    const prevHtmlOverflow = document.documentElement.style.overflow;
    document.body.style.overflow = 'hidden';
    document.documentElement.style.overflow = 'hidden';

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        if (isDirty) {
          triggerSaveNudge();
        } else {
          onSelectCourse('');
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = prevBodyOverflow;
      document.documentElement.style.overflow = prevHtmlOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [savedCourse, isDirty, onSelectCourse]);

  // Live preview stats incorporating unsaved draft edits
  const previewStats = useMemo(() => {
    if (!draftCourse || !isDirty) return stats;
    const simulatedActive = state.activeCourses.map((c) =>
      normalizeCodeKey(c.code) === normalizeCodeKey(draftCourse.code) ? draftCourse : c
    );
    return calcOverallStats({ ...state, activeCourses: simulatedActive });
  }, [state, stats, draftCourse, isDirty]);

  // Target Cumulative GPA Planner calculation + Maximum Achievable Graduation GPA
  const currentEarningCh = useMemo(
    () =>
      state.activeCourses.reduce((sum, c) => {
        if (c.nonGpaStatus === 'NP' || c.nonGpaStatus === 'W') return sum;
        return sum + (Number(c.ch) || 0);
      }, 0),
    [state.activeCourses]
  );
  const earnedChSoFar = Math.max(0, previewStats.actualGpaCh + previewStats.semCh);
  const futureCh = Math.max(0, previewStats.totalTarget - previewStats.completedCh - currentEarningCh);
  const safeTarget = Math.min(bounds.max, Math.max(bounds.min, targetGpa));
  const requiredFutureGpa =
    futureCh > 0
      ? (safeTarget * (earnedChSoFar + futureCh) - previewStats.cumGpa * earnedChSoFar) / futureCh
      : null;

  const maxAchievableGpa =
    futureCh > 0
      ? (previewStats.cumGpa * earnedChSoFar + bounds.best * futureCh) / (earnedChSoFar + futureCh)
      : earnedChSoFar > 0
        ? previewStats.cumGpa
        : bounds.best;

  const targetAchieved =
    requiredFutureGpa !== null &&
    (reverse ? requiredFutureGpa > bounds.max : requiredFutureGpa <= bounds.min);
  const targetImpossible =
    requiredFutureGpa !== null &&
    (reverse ? requiredFutureGpa < bounds.min - 0.001 : requiredFutureGpa > bounds.max + 0.001);

  const targetPresets = getTargetPresets(scale, state.lang);

  // Draft mutation helpers (only committed when user clicks Save Changes)
  const updateDraftItem = (
    itemIndex: number,
    patch: Partial<ActiveCourse['items'][number]>
  ) => {
    setDraftCourse((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        items: prev.items.map((it, idx) => (idx === itemIndex ? { ...it, ...patch } : it)),
      };
    });
  };

  const moveDraftItem = (itemIndex: number, direction: 'up' | 'down') => {
    setDraftCourse((prev) => {
      if (!prev) return prev;
      const targetIndex = direction === 'up' ? itemIndex - 1 : itemIndex + 1;
      if (targetIndex < 0 || targetIndex >= prev.items.length) return prev;
      const nextItems = [...prev.items];
      const [moved] = nextItems.splice(itemIndex, 1);
      nextItems.splice(targetIndex, 0, moved);
      return { ...prev, items: nextItems };
    });
  };

  const addDraftItem = () => {
    setDraftCourse((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        items: [
          ...prev.items,
          {
            id: `item_${Date.now()}`,
            name: `${dict.addItem} ${prev.items.length + 1}`,
            weight: 10,
            max: 10,
            score: 0,
            graded: false,
          },
        ],
      };
    });
  };

  const deleteDraftItem = (itemIndex: number) => {
    setDraftCourse((prev) => {
      if (!prev || prev.items.length <= 1) return prev;
      return {
        ...prev,
        items: prev.items.filter((_, idx) => idx !== itemIndex),
      };
    });
  };

  // Auto-balances assessment weights to 100% while preserving each exam's real max & score
  const balanceDraftItems = () => {
    setDraftCourse((prev) => {
      if (!prev || prev.items.length === 0) return prev;
      const sum = prev.items.reduce((s, it) => s + (Number(it.weight) || 0), 0) || 1;
      let acc = 0;
      const balanced = prev.items.map((it, i) => {
        const nextW =
          i === prev.items.length - 1
            ? Math.max(1, 100 - acc)
            : Math.max(1, Math.round(((Number(it.weight) || 0) / sum) * 100));
        if (i < prev.items.length - 1) acc += nextW;
        return { ...it, weight: nextW };
      });
      return { ...prev, items: balanced };
    });
  };

  const applyDraftWhatIf = (ratio: number) => {
    const safeRatio = Math.min(1, Math.max(0, ratio));
    setDraftCourse((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        items: prev.items.map((it) => {
          if (it.graded) return it;
          const max = Number(it.max) || 1;
          return { ...it, score: Math.round(max * safeRatio * 2) / 2 };
        }),
      };
    });
  };

  const setDraftNonGpaStatus = (status: NonGpaStatus | null) => {
    setDraftCourse((prev) => (prev ? { ...prev, nonGpaStatus: status } : prev));
  };

  const setDraftBonus = (bonus: number) => {
    const safeBonus = Math.min(20, Math.max(0, Number(bonus) || 0));
    setDraftCourse((prev) => (prev ? { ...prev, bonus: safeBonus } : prev));
  };

  const handleSaveDraft = () => {
    if (!draftCourse || !isDirty) return;
    onSaveCourseDraft(draftCourse);
    setNudgeSave(false);
  };

  const handleDiscardDraft = () => {
    if (!savedCourse) return;
    setDraftCourse(cloneCourse(savedCourse));
    setNudgeSave(false);
  };

  const handleRowSelect = (code: string) => {
    const isSame = savedCourse && normalizeCodeKey(savedCourse.code) === normalizeCodeKey(code);
    if (isDirty) {
      triggerSaveNudge();
      return;
    }
    onSelectCourse(isSame ? '' : code);
  };

  const metrics = draftCourse ? calcCourseMetrics(draftCourse, scale) : null;
  const maxCeilingGrade = metrics ? getGradeInfo(metrics.maxPossibleTotal, scale) : null;

  const finalItemIndex = draftCourse
    ? (() => {
        const idx = draftCourse.items.findIndex((it) => /final|نهائي|فاينل/i.test(it.name));
        return idx >= 0 ? idx : draftCourse.items.length - 1;
      })()
    : -1;
  const finalItem = draftCourse && finalItemIndex >= 0 ? draftCourse.items[finalItemIndex] : null;

  const courseworkWeight = draftCourse
    ? draftCourse.items
        .filter((_, i) => i !== finalItemIndex)
        .reduce((sum, it) => sum + (Number(it.weight) || 0), 0)
    : 0;

  const courseworkEarned = draftCourse
    ? draftCourse.items
        .filter((_, i) => i !== finalItemIndex)
        .reduce((sum, it) => {
          const max = Math.max(0.01, Number(it.max) || 1);
          const w = Number(it.weight) || 0;
          const s = Math.min(Math.max(Number(it.score) || 0, 0), max);
          return sum + (s / max) * w;
        }, 0)
    : 0;

  const courseBonus = metrics ? metrics.bonus : 0;
  const effectiveCoursework = courseworkEarned + courseBonus;
  const finalWeight = finalItem ? Number(finalItem.weight) || 0 : 0;
  const finalMax = finalItem ? Math.max(1, Number(finalItem.max) || finalWeight || 40) : 40;
  const targets = getFinalTargetRows(scale);

  const hasUngradedItems = Boolean(draftCourse?.items.some((it) => !it.graded));

  const totalEnrolledCh = useMemo(
    () => state.activeCourses.reduce((sum, c) => sum + (Number(c.ch) || 0), 0),
    [state.activeCourses]
  );

  const totalGpaCh = previewStats.actualGpaCh + previewStats.semCh;
  const semHasData = previewStats.semCh > 0;
  const cumHasData = totalGpaCh > 0;
  const actualHasData = previewStats.actualGpaCh > 0;

  const semColor = getGpaColorClass(previewStats.semGpa, scale, semHasData);
  const cumColor = getGpaColorClass(previewStats.cumGpa, scale, cumHasData);
  const semClassif = getScaleClassification(previewStats.semGpa, scale, state.lang, semHasData);
  const cumClassif = getScaleClassification(previewStats.cumGpa, scale, state.lang, cumHasData);

  const cumDelta =
    actualHasData && semHasData
      ? Number((previewStats.cumGpa - previewStats.actualCumGpa).toFixed(bounds.decimals))
      : null;
  const isPositiveDelta = cumDelta !== null && (reverse ? cumDelta < 0 : cumDelta > 0);
  const isNegativeDelta = cumDelta !== null && (reverse ? cumDelta > 0 : cumDelta < 0);

  const getBarTone = (colorClass: string, hasData: boolean) => {
    if (!hasData) return 'bg-slate-300 dark:bg-slate-700';
    if (colorClass.includes('emerald')) return 'bg-emerald-600 dark:bg-emerald-500';
    if (colorClass.includes('red')) return 'bg-red-600 dark:bg-red-500';
    return 'bg-slate-500 dark:bg-slate-400';
  };

  const courseMode: 'graded' | NonGpaStatus = draftCourse?.nonGpaStatus || 'graded';
  const modeButtons: { id: 'graded' | NonGpaStatus; label: string }[] = [
    { id: 'graded', label: dict.gradingModeGraded },
    { id: 'P', label: 'P' },
    { id: 'NP', label: 'NP' },
    { id: 'W', label: 'W' },
  ];

  const RowChevron = isRtl ? ChevronLeft : ChevronRight;

  return (
    <div className="space-y-4">
      {/* UNIFIED OFFICIAL SEMESTER GRADEBOOK LEDGER */}
      <section className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-lg overflow-hidden">
        {/* Band 1: Integrated GPA Summary Header */}
        <div className="grid grid-cols-1 md:grid-cols-12 divide-y md:divide-y-0 md:divide-x rtl:md:divide-x-reverse divide-slate-200 dark:divide-slate-800 border-b border-slate-200 dark:border-slate-800">
          {/* Semester Projected GPA */}
          <div className="md:col-span-4 px-5 py-4 space-y-2">
            <div className="flex items-center justify-between gap-2 text-[11px]">
              <span className="font-semibold text-slate-500 dark:text-slate-400">
                {dict.semesterGpa}
              </span>
              {semClassif && (
                <span className={`font-bold truncate ${semClassif.colorClass}`}>
                  {semClassif.label}
                </span>
              )}
            </div>
            <div className="flex items-baseline justify-between gap-2">
              <div className="flex items-baseline gap-1.5">
                <span className={`text-3xl font-extrabold font-mono tabular-nums ${semColor}`}>
                  {semHasData ? formatGpaValue(previewStats.semGpa, scale) : '—'}
                </span>
                <span className="text-xs font-semibold text-slate-400 font-mono">
                  {formatScaleDenominator(scale)}
                </span>
              </div>
              <span className="text-[11px] font-mono text-slate-500 dark:text-slate-400 tabular-nums">
                {previewStats.semCh} {dict.chShort}
              </span>
            </div>
            <div className="h-1 rounded-xs bg-slate-200 dark:bg-slate-800 overflow-hidden">
              <div
                className={`h-full rounded-xs transition-all duration-300 ${getBarTone(semColor, semHasData)}`}
                style={{ width: `${getGpaProgressPct(previewStats.semGpa, scale, semHasData)}%` }}
              />
            </div>
          </div>

          {/* Cumulative Projected GPA + Delta */}
          <div className="md:col-span-5 px-5 py-4 space-y-2">
            <div className="flex items-center justify-between gap-2 text-[11px]">
              <span className="font-semibold text-slate-500 dark:text-slate-400">
                {dict.cumulativeGpa}
              </span>
              {cumClassif && (
                <span className={`font-bold truncate ${cumClassif.colorClass}`}>
                  {cumClassif.label}
                </span>
              )}
            </div>
            <div className="flex items-baseline justify-between gap-2 flex-wrap">
              <div className="flex items-baseline gap-1.5">
                <span className={`text-3xl font-extrabold font-mono tabular-nums ${cumColor}`}>
                  {cumHasData ? formatGpaValue(previewStats.cumGpa, scale) : '—'}
                </span>
                <span className="text-xs font-semibold text-slate-400 font-mono">
                  {formatScaleDenominator(scale)}
                </span>
              </div>

              {cumDelta !== null && Math.abs(cumDelta) >= 0.005 ? (
                <span
                  className={`text-xs font-bold font-mono tabular-nums ${
                    isPositiveDelta
                      ? 'text-emerald-700 dark:text-emerald-400'
                      : isNegativeDelta
                        ? 'text-red-700 dark:text-red-400'
                        : 'text-slate-500 dark:text-slate-400'
                  }`}
                >
                  {cumDelta > 0
                    ? `+${cumDelta.toFixed(bounds.decimals)}`
                    : cumDelta.toFixed(bounds.decimals)}{' '}
                  <span className="font-sans font-medium text-[11px] opacity-80">
                    {dict.vsCurrentGpa}
                  </span>
                </span>
              ) : (
                <span className="text-[11px] font-mono text-slate-500 dark:text-slate-400 tabular-nums">
                  {totalGpaCh} {dict.calculatedChSuffix}
                </span>
              )}
            </div>
            <div className="h-1 rounded-xs bg-slate-200 dark:bg-slate-800 overflow-hidden">
              <div
                className={`h-full rounded-xs transition-all duration-300 ${getBarTone(cumColor, cumHasData)}`}
                style={{ width: `${getGpaProgressPct(previewStats.cumGpa, scale, cumHasData)}%` }}
              />
            </div>
          </div>

          {/* Target GPA Toggle Bay */}
          <div className="md:col-span-3 px-5 py-4 flex items-center justify-between md:flex-col md:items-stretch md:justify-center gap-2 bg-slate-50/50 dark:bg-slate-900/30">
            <div className="min-w-0">
              <span className="block text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                {dict.targetGpaShort}
              </span>
              <span className="block text-sm font-extrabold font-mono tabular-nums text-slate-900 dark:text-slate-100 mt-0.5">
                {formatGpaValue(safeTarget, scale)}{' '}
                <span className="text-[11px] font-normal text-slate-400">
                  ({futureCh} {dict.chShort})
                </span>
              </span>
            </div>
            <button
              type="button"
              onClick={() => setTargetOpen((v) => !v)}
              aria-expanded={targetOpen}
              className="inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-md bg-white dark:bg-[#111827] hover:bg-slate-100 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-800 dark:text-slate-200 transition-colors whitespace-nowrap shrink-0"
            >
              <Target className="w-3.5 h-3.5 text-[#1B365D] dark:text-[#60A5FA]" />
              <span>{dict.targetGpaShort}</span>
              <ChevronDown
                className={`w-3.5 h-3.5 text-slate-400 transition-transform ${
                  targetOpen ? 'rotate-180' : ''
                }`}
              />
            </button>
          </div>
        </div>

        {/* Inline Collapsible Target GPA Planner (with Top-Score Preset & Max Achievable GPA) */}
        {targetOpen && (
          <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/40 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div className="space-y-2">
              <div className="flex flex-wrap items-center gap-1.5">
                {targetPresets.map((p) => (
                  <button
                    key={p.label}
                    type="button"
                    onClick={() => setTargetGpa(p.value)}
                    className={`px-2.5 py-1 rounded-md text-[11px] font-semibold border transition-colors whitespace-nowrap ${
                      Math.abs(safeTarget - p.value) < 0.01
                        ? 'bg-[#1B365D] dark:bg-[#2563EB] text-white border-[#1B365D] dark:border-[#2563EB]'
                        : 'bg-white dark:bg-[#111827] text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800'
                    }`}
                  >
                    {p.label}
                  </button>
                ))}
              </div>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                {reverse ? dict.germanLowerBetterHint : dict.targetGpaSub}
                {futureCh > 0 && (
                  <>
                    {' '}
                    ·{' '}
                    <span className="font-semibold text-slate-700 dark:text-slate-300">
                      {dict.maxAchievableGpaLbl}:{' '}
                      <span className="font-mono tabular-nums">
                        {formatGpaValue(maxAchievableGpa, scale)}
                      </span>
                    </span>
                  </>
                )}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-4 shrink-0">
              <label className="flex items-center gap-2">
                <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 whitespace-nowrap">
                  {dict.targetGpaInputLbl} ({bounds.min}–{bounds.max})
                </span>
                <FreeNumberInput
                  value={safeTarget}
                  min={bounds.min}
                  max={bounds.max}
                  onChange={setTargetGpa}
                  className="w-24 px-2.5 py-1.5 rounded-md bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-700 text-sm font-extrabold font-mono text-center text-slate-900 dark:text-slate-100 focus:outline-none focus:border-[#1B365D] dark:focus:border-[#3B82F6]"
                />
              </label>

              <div className="ps-4 border-s border-slate-200 dark:border-slate-700 min-w-[185px]">
                <p className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                  {dict.targetGpaNeeded} ({futureCh} {dict.chShort})
                </p>
                <div className="mt-0.5 text-sm font-extrabold font-mono tabular-nums">
                  {requiredFutureGpa === null ? (
                    <span className="text-slate-500 dark:text-slate-400 font-sans text-xs font-semibold">
                      {dict.targetGpaNoRemaining}
                    </span>
                  ) : targetAchieved ? (
                    <span className="text-emerald-700 dark:text-emerald-400 font-sans text-xs font-bold">
                      {dict.targetGpaAchieved}
                    </span>
                  ) : targetImpossible ? (
                    <div className="space-y-0.5">
                      <span className="block text-red-700 dark:text-red-400 font-sans text-xs font-bold">
                        {dict.targetGpaImpossible} ({formatGpaValue(requiredFutureGpa, scale)})
                      </span>
                      <span className="block text-[11px] font-sans font-medium text-slate-600 dark:text-slate-300">
                        {dict.maxAchievableGpaLbl}:{' '}
                        <strong className="font-mono text-slate-900 dark:text-slate-100">
                          {formatGpaValue(maxAchievableGpa, scale)}
                        </strong>
                      </span>
                    </div>
                  ) : (
                    <span className="text-[#1E40AF] dark:text-[#60A5FA] text-base">
                      {reverse ? '≤ ' : ''}
                      {formatGpaValue(requiredFutureGpa, scale)}{' '}
                      <span className="text-xs text-slate-400 font-normal">
                        {formatScaleDenominator(scale)}
                      </span>
                    </span>
                  )}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Band 2: Ledger Title & Primary Action Toolbar */}
        <div className="px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
          <div className="min-w-0">
            <div className="flex items-center gap-2 text-sm font-bold text-slate-900 dark:text-slate-100">
              <h2>{dict.ledgerTitle}</h2>
              {state.activeCourses.length > 0 && (
                <>
                  <span className="text-slate-300 dark:text-slate-700" aria-hidden="true">
                    ·
                  </span>
                  <span className="text-xs font-mono font-semibold text-slate-500 dark:text-slate-400 tabular-nums">
                    {state.activeCourses.length} {dict.coursesWord} / {totalEnrolledCh} {dict.chShort}
                  </span>
                </>
              )}
            </div>
            {state.activeCourses.length > 0 && (
              <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                {dict.ledgerClickHint}
              </p>
            )}
          </div>

          <button
            type="button"
            onClick={onOpenAddCourse}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md bg-[#1B365D] hover:bg-[#132847] dark:bg-[#2563EB] dark:hover:bg-[#3B82F6] text-white text-xs font-semibold transition-colors whitespace-nowrap shrink-0"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>{dict.addCourse}</span>
          </button>
        </div>

        {/* Band 3: Official Semester Gradebook Table */}
        {state.activeCourses.length === 0 ? (
          <div className="py-14 px-6 text-center space-y-3">
            <SlidersHorizontal className="w-7 h-7 text-[#1B365D] dark:text-[#60A5FA] mx-auto opacity-80" />
            <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
              {dict.simEmptyTitle}
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 max-w-md mx-auto">
              {dict.simEmptyDesc}
            </p>
            <button
              type="button"
              onClick={onOpenAddCourse}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-md bg-[#1B365D] hover:bg-[#132847] dark:bg-[#2563EB] dark:hover:bg-[#3B82F6] text-white text-xs font-semibold transition-colors"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>{dict.addCourse}</span>
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-start border-collapse">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/50 text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                  <th className="py-2.5 ps-5 pe-3 text-start">{dict.courseCol}</th>
                  <th className="py-2.5 px-3 text-center whitespace-nowrap">{dict.creditsCol}</th>
                  <th className="hidden md:table-cell py-2.5 px-4 text-start w-56">
                    {dict.progressCol}
                  </th>
                  <th className="hidden lg:table-cell py-2.5 px-3 text-end whitespace-nowrap">
                    {dict.impactCol}
                  </th>
                  <th className="py-2.5 px-3 text-end whitespace-nowrap">{dict.projected}</th>
                  <th className="py-2.5 px-3 text-end whitespace-nowrap">{dict.gradeLabel}</th>
                  <th className="py-2.5 ps-2 pe-4 w-9" aria-label={dict.editLabel} />
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200/80 dark:divide-slate-800">
                {state.activeCourses.map((course) => {
                  const isOpen = Boolean(
                    savedCourse && normalizeCodeKey(savedCourse.code) === normalizeCodeKey(course.code)
                  );
                  const rowCourse = isOpen && draftCourse ? draftCourse : course;
                  const cMetrics = calcCourseMetrics(rowCourse, scale);
                  const rowMode = rowCourse.nonGpaStatus || 'graded';
                  const rowSimOnly = Math.max(
                    0,
                    Number((cMetrics.projectedTotal - cMetrics.guaranteedScore).toFixed(1))
                  );
                  const gradeLabel = rowCourse.nonGpaStatus || cMetrics.grade.letter;
                  const gradeColor =
                    rowCourse.nonGpaStatus === 'P'
                      ? 'text-emerald-700 dark:text-emerald-400'
                      : rowCourse.nonGpaStatus === 'NP' || rowCourse.nonGpaStatus === 'W'
                        ? 'text-red-700 dark:text-red-400'
                        : cMetrics.grade.colorClass;

                  const stepImpact = getCourseGpaStepImpact(rowCourse, cMetrics, scale, totalGpaCh);

                  return (
                    <tr
                      key={course.code}
                      onClick={() => handleRowSelect(course.code)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          handleRowSelect(course.code);
                        }
                      }}
                      tabIndex={0}
                      role="button"
                      aria-expanded={isOpen}
                      className={`group cursor-pointer transition-colors focus-visible:outline-none focus-visible:bg-blue-50/60 dark:focus-visible:bg-blue-950/30 ${
                        isOpen
                          ? 'bg-blue-50/50 dark:bg-blue-950/25'
                          : 'hover:bg-slate-50/80 dark:hover:bg-slate-900/50'
                      }`}
                    >
                      {/* Course Code & Name */}
                      <td className="py-3.5 ps-5 pe-3 align-middle">
                        <div className="min-w-0">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="font-mono text-xs font-extrabold text-[#1E40AF] dark:text-[#60A5FA]">
                              {rowCourse.code}
                            </span>
                            {rowMode === 'graded' && cMetrics.totalWeight !== 100 && (
                              <span className="inline-flex items-center gap-1 text-[11px] font-mono font-semibold text-amber-700 dark:text-amber-400">
                                <AlertTriangle className="w-3 h-3" />
                                <span>{cMetrics.totalWeight}%</span>
                              </span>
                            )}
                            {rowMode === 'graded' && cMetrics.bonus > 0 && (
                              <span className="text-[11px] font-mono font-semibold text-emerald-700 dark:text-emerald-400">
                                +{cMetrics.bonus} {dict.bonusPointsLbl}
                              </span>
                            )}
                          </div>
                          <p className="text-sm font-semibold text-slate-900 dark:text-slate-100 truncate max-w-[220px] sm:max-w-[300px] mt-0.5">
                            {rowCourse.name}
                          </p>
                        </div>
                      </td>

                      {/* Credits */}
                      <td className="py-3.5 px-3 text-center align-middle whitespace-nowrap">
                        <span className="text-xs font-mono font-semibold text-slate-600 dark:text-slate-300 tabular-nums">
                          {rowCourse.ch}
                        </span>
                      </td>

                      {/* Dual-Segment Score Progress Bar */}
                      <td className="hidden md:table-cell py-3.5 px-4 align-middle">
                        {rowMode === 'graded' ? (
                          <div className="space-y-1.5">
                            <div className="h-1.5 w-full rounded-xs bg-slate-200 dark:bg-slate-800 overflow-hidden flex">
                              <div
                                className="h-full bg-emerald-600 dark:bg-emerald-500 transition-all duration-300"
                                style={{
                                  width: `${Math.min(100, Math.max(0, cMetrics.guaranteedScore))}%`,
                                }}
                              />
                              <div
                                className="h-full bg-[#1B365D] dark:bg-[#3B82F6] opacity-70 transition-all duration-300"
                                style={{
                                  width: `${Math.min(
                                    100 - Math.min(100, cMetrics.guaranteedScore),
                                    Math.max(0, rowSimOnly)
                                  )}%`,
                                }}
                              />
                            </div>
                            <div className="flex items-center justify-between gap-2 text-[11px] font-mono tabular-nums text-slate-500 dark:text-slate-400">
                              <span className="text-emerald-700 dark:text-emerald-400">
                                {dict.graded} {cMetrics.guaranteedScore}%
                              </span>
                              <span>
                                {dict.simulated} +{rowSimOnly}%
                              </span>
                            </div>
                          </div>
                        ) : (
                          <span className="text-xs text-slate-500 dark:text-slate-400">
                            {rowMode === 'P'
                              ? dict.gradePass
                              : rowMode === 'NP'
                                ? dict.gradeNoPass
                                : dict.gradeWithdrawn}
                          </span>
                        )}
                      </td>

                      {/* GPA Impact Column (Next Grade Step Cumulative Lift) */}
                      <td className="hidden lg:table-cell py-3.5 px-3 text-end align-middle whitespace-nowrap">
                        {stepImpact.status === 'gain' && typeof stepImpact.delta === 'number' ? (
                          <div className="inline-flex flex-col items-end">
                            <span className="text-xs font-extrabold font-mono tabular-nums text-emerald-700 dark:text-emerald-400">
                              {stepImpact.delta > 0
                                ? `+${stepImpact.delta.toFixed(bounds.decimals)}`
                                : stepImpact.delta.toFixed(bounds.decimals)}
                            </span>
                            <span className="text-[10px] font-mono text-slate-400">
                              → {stepImpact.nextLabel}
                            </span>
                          </div>
                        ) : stepImpact.status === 'maxed' ? (
                          <span className="text-[11px] font-semibold text-emerald-700 dark:text-emerald-400">
                            {dict.maxGradeReached}
                          </span>
                        ) : (
                          <span className="text-xs font-mono text-slate-400">—</span>
                        )}
                      </td>

                      {/* Projected Percentage Total */}
                      <td className="py-3.5 px-3 text-end align-middle whitespace-nowrap">
                        <span className="text-sm font-bold font-mono tabular-nums text-slate-900 dark:text-slate-100">
                          {rowMode === 'graded' ? `${cMetrics.projectedTotal}%` : '—'}
                        </span>
                      </td>

                      {/* Projected Grade & Scale Points */}
                      <td className="py-3.5 px-3 text-end align-middle whitespace-nowrap">
                        <div className="inline-flex flex-col items-end">
                          <span
                            className={`text-sm font-extrabold font-mono tabular-nums ${gradeColor}`}
                          >
                            {gradeLabel}
                          </span>
                          {rowMode === 'graded' && (
                            <span className="text-[11px] font-mono text-slate-500 dark:text-slate-400 tabular-nums">
                              {formatGpaValue(cMetrics.grade.points, scale)}
                            </span>
                          )}
                        </div>
                      </td>

                      {/* Open Inspector Affordance */}
                      <td className="py-3.5 ps-2 pe-4 text-end align-middle">
                        <RowChevron className="w-4 h-4 text-slate-400 group-hover:text-[#1B365D] dark:group-hover:text-[#60A5FA] transition-colors inline-block" />
                      </td>
                    </tr>
                  );
                })}
              </tbody>
              <tfoot>
                <tr className="border-t border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/40 text-xs">
                  <td className="py-2.5 ps-5 pe-3 font-semibold text-slate-600 dark:text-slate-300">
                    {dict.totalEnrolledSummaryLbl}
                  </td>
                  <td className="py-2.5 px-3 text-center font-mono font-bold text-slate-900 dark:text-slate-100 tabular-nums whitespace-nowrap">
                    {totalEnrolledCh} {dict.chShort}
                  </td>
                  <td
                    colSpan={5}
                    className="py-2.5 px-4 text-end text-[11px] font-mono text-slate-500 dark:text-slate-400 tabular-nums"
                  >
                    {state.activeCourses.length} {dict.coursesWord} · {previewStats.semCh}{' '}
                    {dict.calculatedChSuffix}
                  </td>
                </tr>
              </tfoot>
            </table>
          </div>
        )}
      </section>

      {/* SLIDE-OVER COURSE INSPECTOR DRAWER (Only visible when a course is selected) */}
      {savedCourse && draftCourse && metrics && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={draftCourse.name}
          className="fixed inset-0 z-50 flex justify-end"
        >
          {/* Click-outside backdrop closes the drawer (or nudges save if unsaved edits exist) */}
          <div
            onClick={attemptCloseDrawer}
            aria-hidden="true"
            className="fixed inset-0 bg-slate-950/35 dark:bg-black/60 backdrop-blur-[1px] transition-opacity touch-none"
          />

          {/* Slide-Over Sheet */}
          <aside className="relative z-10 w-full max-w-2xl h-full bg-white dark:bg-[#111827] border-s border-slate-200 dark:border-slate-800 shadow-2xl flex flex-col">
            {/* Sticky Drawer Header */}
            <header className="shrink-0 border-b border-slate-200 dark:border-slate-800">
              <div className="px-5 py-4 flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                    <span className="font-mono font-bold text-[#1E40AF] dark:text-[#60A5FA]">
                      {draftCourse.code}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono tabular-nums">
                      {draftCourse.ch} {dict.chUnit}
                    </span>
                  </div>
                  <h2 className="text-base font-bold text-slate-900 dark:text-slate-100 mt-0.5 truncate">
                    {draftCourse.name}
                  </h2>
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => onApproveCourse(draftCourse.code, draftCourse)}
                    className="inline-flex items-center gap-1.5 px-2.5 py-2 rounded-md bg-emerald-700 hover:bg-emerald-800 dark:bg-emerald-600 dark:hover:bg-emerald-500 text-white text-xs font-semibold transition-colors whitespace-nowrap"
                    title={dict.approveTransfer}
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span className="hidden sm:inline">{dict.approveTransfer}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onRemoveActiveCourse(draftCourse.code)}
                    className="p-2 rounded-md bg-red-50 dark:bg-red-950/40 hover:bg-red-100 dark:hover:bg-red-950/70 border border-red-200 dark:border-red-900/50 text-red-700 dark:text-red-400 transition-colors"
                    title={dict.deleteLabel}
                    aria-label={dict.deleteLabel}
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={attemptCloseDrawer}
                    className="p-2 rounded-md bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300 transition-colors"
                    title={dict.cancel}
                    aria-label={dict.cancel}
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {/* Live Drawer Impact Strip (Course Grade + Live Semester & Cumulative GPA) */}
              <div className="grid grid-cols-3 divide-x rtl:divide-x-reverse divide-slate-200 dark:divide-slate-800 border-t border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/50">
                <div className="px-4 py-2.5">
                  <span className="block text-[10px] font-semibold text-slate-500 dark:text-slate-400">
                    {dict.gradeLabel}
                  </span>
                  <div className="mt-0.5 flex items-baseline gap-1.5 flex-wrap">
                    <span
                      className={`text-lg font-extrabold font-mono tabular-nums ${
                        courseMode === 'P'
                          ? 'text-emerald-700 dark:text-emerald-400'
                          : courseMode === 'NP' || courseMode === 'W'
                            ? 'text-red-700 dark:text-red-400'
                            : metrics.grade.colorClass
                      }`}
                    >
                      {courseMode === 'graded' ? metrics.grade.letter : courseMode}
                    </span>
                    {courseMode === 'graded' && (
                      <span className="text-xs font-mono font-bold text-slate-600 dark:text-slate-300 tabular-nums">
                        {metrics.projectedTotal}%
                      </span>
                    )}
                  </div>
                </div>

                <div className="px-4 py-2.5">
                  <span className="block text-[10px] font-semibold text-slate-500 dark:text-slate-400">
                    {dict.semesterGpa}
                  </span>
                  <div className="mt-0.5 flex items-baseline gap-1">
                    <span className={`text-lg font-extrabold font-mono tabular-nums ${semColor}`}>
                      {semHasData ? formatGpaValue(previewStats.semGpa, scale) : '—'}
                    </span>
                    <span className="text-[10px] font-mono text-slate-400">
                      {formatScaleDenominator(scale)}
                    </span>
                  </div>
                </div>

                <div className="px-4 py-2.5">
                  <span className="block text-[10px] font-semibold text-slate-500 dark:text-slate-400">
                    {dict.cumulativeGpa}
                  </span>
                  <div className="mt-0.5 flex items-baseline gap-1.5 flex-wrap">
                    <span className={`text-lg font-extrabold font-mono tabular-nums ${cumColor}`}>
                      {cumHasData ? formatGpaValue(previewStats.cumGpa, scale) : '—'}
                    </span>
                    {cumDelta !== null && Math.abs(cumDelta) >= 0.005 && (
                      <span
                        className={`text-[11px] font-bold font-mono tabular-nums ${
                          isPositiveDelta
                            ? 'text-emerald-700 dark:text-emerald-400'
                            : isNegativeDelta
                              ? 'text-red-700 dark:text-red-400'
                              : 'text-slate-500 dark:text-slate-400'
                        }`}
                      >
                        {cumDelta > 0
                          ? `+${cumDelta.toFixed(bounds.decimals)}`
                          : cumDelta.toFixed(bounds.decimals)}
                      </span>
                    )}
                  </div>
                </div>
              </div>
            </header>

            {/* Scrollable Drawer Body */}
            <div className="flex-1 overflow-y-auto overscroll-contain divide-y divide-slate-200 dark:divide-slate-800">
              {/* Section 1: Grading Mode, Weight Audit, Extra Bonus & Add Item */}
              <div className="px-5 py-3.5 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="inline-flex items-center gap-0.5 p-0.5 rounded-md bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
                    {modeButtons.map((btn) => {
                      const active = courseMode === btn.id;
                      return (
                        <button
                          key={btn.id}
                          type="button"
                          onClick={() =>
                            setDraftNonGpaStatus(btn.id === 'graded' ? null : btn.id)
                          }
                          className={`px-2.5 py-1 rounded-sm text-[11px] font-bold transition-colors whitespace-nowrap ${
                            active
                              ? btn.id === 'P'
                                ? 'bg-emerald-700 dark:bg-emerald-600 text-white'
                                : btn.id === 'NP' || btn.id === 'W'
                                  ? 'bg-red-700 dark:bg-red-600 text-white'
                                  : 'bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 shadow-xs'
                              : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
                          }`}
                        >
                          {btn.label}
                        </button>
                      );
                    })}
                  </div>

                  <button
                    type="button"
                    onClick={addDraftItem}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-md bg-slate-50 dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-800 dark:text-slate-200 whitespace-nowrap"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>{dict.addItem}</span>
                  </button>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3 text-[11px]">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span
                      className={`inline-flex items-center gap-1 font-mono font-bold tabular-nums ${
                        metrics.totalWeight === 100
                          ? 'text-emerald-700 dark:text-emerald-400'
                          : 'text-amber-700 dark:text-amber-400'
                      }`}
                    >
                      {metrics.totalWeight !== 100 && <AlertTriangle className="w-3.5 h-3.5" />}
                      <span>
                        {dict.weightsTotalLbl}: {metrics.totalWeight}%
                      </span>
                    </span>
                    {metrics.totalWeight !== 100 && (
                      <button
                        type="button"
                        onClick={balanceDraftItems}
                        className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-amber-50 dark:bg-amber-950/40 hover:bg-amber-100 dark:hover:bg-amber-950/70 border border-amber-200 dark:border-amber-900/50 text-amber-800 dark:text-amber-400 text-[11px] font-semibold transition-colors whitespace-nowrap"
                      >
                        <Scale className="w-3 h-3" />
                        <span>{dict.autoBalance}</span>
                      </button>
                    )}
                  </div>

                  {courseMode === 'graded' ? (
                    <label className="inline-flex items-center gap-1.5">
                      <span className="font-semibold text-slate-500 dark:text-slate-400 whitespace-nowrap">
                        {dict.bonusPointsLbl} (+):
                      </span>
                      <FreeNumberInput
                        value={Number(draftCourse.bonus) || 0}
                        min={0}
                        max={20}
                        onChange={setDraftBonus}
                        className="w-16 px-2 py-1 rounded-md bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs font-bold font-mono text-center text-emerald-700 dark:text-emerald-400 focus:outline-none focus:border-[#1B365D] dark:focus:border-[#3B82F6]"
                      />
                    </label>
                  ) : (
                    <span
                      className={`font-semibold ${
                        courseMode === 'P'
                          ? 'text-emerald-700 dark:text-emerald-400'
                          : 'text-red-700 dark:text-red-400'
                      }`}
                    >
                      {courseMode === 'P' ? dict.passCreditOnlyHint : dict.noCreditHint}
                    </span>
                  )}
                </div>
              </div>

              {/* Section 2: Lost Points & Max Possible Ceiling + Realistic What-If Presets */}
              {courseMode === 'graded' && maxCeilingGrade && (
                <div className="px-5 py-3.5 bg-slate-50/40 dark:bg-slate-900/20 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="flex items-center gap-5 flex-wrap">
                    <div>
                      <span className="block text-[10px] font-semibold text-slate-500 dark:text-slate-400">
                        {dict.lostPointsLbl}
                      </span>
                      <span
                        className={`text-sm font-extrabold font-mono tabular-nums ${
                          metrics.lostPoints > 0
                            ? 'text-red-700 dark:text-red-400'
                            : 'text-emerald-700 dark:text-emerald-400'
                        }`}
                      >
                        {metrics.lostPoints > 0 ? `-${metrics.lostPoints}%` : '0%'}
                      </span>
                    </div>

                    <div className="ps-5 border-s border-slate-200 dark:border-slate-800">
                      <span className="block text-[10px] font-semibold text-slate-500 dark:text-slate-400">
                        {dict.maxPossibleLbl}
                      </span>
                      <div className="flex items-baseline gap-1.5">
                        <span className="text-sm font-extrabold font-mono tabular-nums text-slate-900 dark:text-slate-100">
                          {metrics.maxPossibleTotal}%
                        </span>
                        <span
                          className={`text-xs font-extrabold font-mono ${maxCeilingGrade.colorClass}`}
                        >
                          ({maxCeilingGrade.letter})
                        </span>
                      </div>
                    </div>
                  </div>

                  {hasUngradedItems && (
                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => applyDraftWhatIf(1)}
                        className="px-2.5 py-1.5 rounded-md bg-white dark:bg-[#111827] hover:bg-emerald-50 dark:hover:bg-emerald-950/40 border border-slate-200 dark:border-slate-700 text-[11px] font-semibold text-emerald-700 dark:text-emerald-400 transition-colors whitespace-nowrap"
                      >
                        {dict.presetBest}
                      </button>
                      <button
                        type="button"
                        onClick={() => applyDraftWhatIf(0.8)}
                        className="px-2.5 py-1.5 rounded-md bg-white dark:bg-[#111827] hover:bg-blue-50 dark:hover:bg-blue-950/40 border border-slate-200 dark:border-slate-700 text-[11px] font-semibold text-[#1E40AF] dark:text-[#60A5FA] transition-colors whitespace-nowrap"
                      >
                        {dict.presetMid}
                      </button>
                    </div>
                  )}
                </div>
              )}

              {/* Section 3: Assessment Breakdown Items (Decoupled Score/Max vs Independent Weight %) */}
              <div className="divide-y divide-slate-200/80 dark:divide-slate-800 px-5">
                {draftCourse.items.map((item, idx) => {
                  const max = Math.max(1, Number(item.max) || 1);
                  const score = Math.min(Math.max(Number(item.score) || 0, 0), max);
                  const weight = Math.max(0, Number(item.weight) || 0);

                  return (
                    <div key={item.id + idx} className="py-3.5 space-y-2.5">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-1.5 flex-1 min-w-[150px]">
                          {draftCourse.items.length > 1 && (
                            <div className="flex flex-col shrink-0">
                              <button
                                type="button"
                                disabled={idx === 0}
                                onClick={() => moveDraftItem(idx, 'up')}
                                title={dict.moveItemUp}
                                aria-label={dict.moveItemUp}
                                className="p-0.5 rounded-xs text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 disabled:opacity-25 disabled:pointer-events-none"
                              >
                                <ChevronUp className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                disabled={idx === draftCourse.items.length - 1}
                                onClick={() => moveDraftItem(idx, 'down')}
                                title={dict.moveItemDown}
                                aria-label={dict.moveItemDown}
                                className="p-0.5 rounded-xs text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 disabled:opacity-25 disabled:pointer-events-none"
                              >
                                <ChevronDown className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          )}
                          <input
                            type="text"
                            value={item.name}
                            onChange={(e) => updateDraftItem(idx, { name: e.target.value })}
                            className="flex-1 min-w-0 bg-transparent text-sm font-bold text-slate-900 dark:text-slate-100 focus:outline-none border-b border-transparent focus:border-[#1B365D] dark:focus:border-[#3B82F6]"
                          />
                        </div>

                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => updateDraftItem(idx, { graded: !item.graded })}
                            className={`px-2.5 py-1 rounded-md text-[11px] font-semibold border transition-colors whitespace-nowrap ${
                              item.graded
                                ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-200 dark:border-emerald-900/50 text-emerald-700 dark:text-emerald-400'
                                : 'bg-slate-50 dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400'
                            }`}
                          >
                            {item.graded ? dict.graded : dict.simulated}
                          </button>
                          {draftCourse.items.length > 1 && (
                            <button
                              type="button"
                              onClick={() => deleteDraftItem(idx)}
                              className="p-1 rounded-md text-slate-400 hover:text-red-700 dark:hover:text-red-400"
                              aria-label="Remove item"
                            >
                              <X className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </div>

                      <div className="grid grid-cols-12 items-center gap-3">
                        <div className="col-span-12 sm:col-span-5">
                          <PrecisionSlider
                            value={score}
                            min={0}
                            max={max}
                            step={0.5}
                            isRtl={isRtl}
                            ariaLabel={item.name}
                            onChange={(v) => updateDraftItem(idx, { score: v })}
                          />
                        </div>

                        {/* Decoupled Exam Score / Exam Max */}
                        <div className="col-span-7 sm:col-span-4 flex items-center gap-1.5">
                          <span className="text-[10px] font-semibold text-slate-400 shrink-0">
                            {dict.examScoreLbl}
                          </span>
                          <FreeNumberInput
                            value={score}
                            min={0}
                            max={max}
                            onChange={(v) => updateDraftItem(idx, { score: v })}
                            className="w-full px-1.5 py-1.5 rounded-md bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs font-bold font-mono text-center text-slate-900 dark:text-slate-100 focus:outline-none focus:border-[#1B365D] dark:focus:border-[#3B82F6]"
                          />
                          <span className="text-xs font-mono text-slate-400">/</span>
                          <FreeNumberInput
                            value={max}
                            min={1}
                            max={500}
                            onChange={(v) => {
                              const nextMax = Math.max(1, v);
                              updateDraftItem(idx, {
                                max: nextMax,
                                score: Math.min(score, nextMax),
                              });
                            }}
                            className="w-full px-1.5 py-1.5 rounded-md bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs font-mono text-center text-slate-600 dark:text-slate-300 focus:outline-none focus:border-[#1B365D] dark:focus:border-[#3B82F6]"
                          />
                        </div>

                        {/* Independent Weight % Input */}
                        <div className="col-span-5 sm:col-span-3 flex items-center justify-end gap-1.5">
                          <span className="text-[10px] font-semibold text-slate-400 shrink-0">
                            {dict.weightShortLbl}
                          </span>
                          <FreeNumberInput
                            value={weight}
                            min={0}
                            max={100}
                            onChange={(v) => updateDraftItem(idx, { weight: Math.max(0, v) })}
                            className="w-16 px-1.5 py-1.5 rounded-md bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs font-bold font-mono text-center text-slate-900 dark:text-slate-100 focus:outline-none focus:border-[#1B365D] dark:focus:border-[#3B82F6]"
                          />
                          <span className="text-xs font-mono text-slate-400">%</span>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Section 4: Required on Final Exam (Bonus & Independent-Max Aware) */}
              {courseMode === 'graded' && finalItem && finalWeight > 0 && (
                <div className="px-5 py-4 space-y-2.5">
                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <h3 className="text-xs font-bold text-slate-900 dark:text-slate-100">
                      {dict.requiredFinalTitle}
                    </h3>
                    <span className="text-[11px] font-mono text-slate-500 dark:text-slate-400 tabular-nums">
                      {dict.courseworkLabel}: {Number(courseworkEarned.toFixed(1))} /{' '}
                      {courseworkWeight}
                      {courseBonus > 0 && (
                        <span className="text-emerald-700 dark:text-emerald-400 font-bold ms-1">
                          (+{courseBonus})
                        </span>
                      )}
                    </span>
                  </div>

                  <p className="text-[11px] text-slate-500 dark:text-slate-400">
                    {dict.clickTargetHint}
                  </p>

                  <div className="divide-y divide-slate-200/80 dark:divide-slate-800 border-y border-slate-200 dark:border-slate-800">
                    {targets.map((t) => {
                      const needWeight = t.minPct - effectiveCoursework;
                      const needRaw = (needWeight / finalWeight) * finalMax;
                      const secured = needWeight <= 0;
                      const impossible = needWeight > finalWeight + 0.001;
                      const reqScore = Math.min(
                        finalMax,
                        Math.max(0, Math.ceil(needRaw * 2) / 2)
                      );
                      const pctOfFinal = Math.min(
                        100,
                        Math.max(0, Math.round((reqScore / finalMax) * 100))
                      );

                      return (
                        <button
                          key={t.letter}
                          type="button"
                          disabled={impossible}
                          onClick={() => {
                            if (impossible || finalItemIndex < 0) return;
                            updateDraftItem(finalItemIndex, {
                              score: secured ? 0 : reqScore,
                            });
                          }}
                          className={`w-full py-2 px-1.5 flex items-center justify-between gap-3 text-xs transition-colors text-start ${
                            impossible
                              ? 'opacity-45 cursor-not-allowed'
                              : 'hover:bg-slate-50 dark:hover:bg-slate-900/60 cursor-pointer'
                          }`}
                        >
                          <div className="flex items-center gap-2 min-w-0">
                            <span
                              className={`font-mono font-extrabold w-12 shrink-0 ${
                                impossible
                                  ? 'text-slate-400'
                                  : secured
                                    ? 'text-emerald-700 dark:text-emerald-400'
                                    : 'text-slate-900 dark:text-slate-100'
                              }`}
                            >
                              {t.letter}
                            </span>
                            <span className="text-[11px] font-mono text-slate-400 tabular-nums">
                              {t.minPct}%+
                            </span>
                          </div>

                          <div className="font-mono font-bold tabular-nums text-end whitespace-nowrap">
                            {impossible ? (
                              <span className="text-red-700 dark:text-red-400 font-sans text-[11px]">
                                {dict.unreachable}
                              </span>
                            ) : secured ? (
                              <span className="text-emerald-700 dark:text-emerald-400 font-sans text-[11px]">
                                {dict.secured}
                              </span>
                            ) : (
                              <span className="text-[#1E40AF] dark:text-[#60A5FA]">
                                {reqScore} / {finalMax}{' '}
                                <span className="text-[10px] font-normal text-slate-400">
                                  ({pctOfFinal}%)
                                </span>
                              </span>
                            )}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>

            {/* Sticky Drawer Footer: Explicit Save Changes & Discard Bar */}
            <footer
              className={`shrink-0 px-5 py-3.5 border-t flex flex-wrap items-center justify-between gap-3 transition-colors ${
                nudgeSave
                  ? 'bg-amber-50 dark:bg-amber-950/40 border-amber-300 dark:border-amber-800'
                  : isDirty
                    ? 'bg-blue-50/60 dark:bg-blue-950/25 border-blue-200/80 dark:border-blue-900/50'
                    : 'bg-slate-50/80 dark:bg-slate-900/50 border-slate-200 dark:border-slate-800'
              }`}
            >
              <div className="flex items-center gap-2 text-xs min-w-0">
                {isDirty ? (
                  <>
                    <AlertTriangle
                      className={`w-3.5 h-3.5 shrink-0 ${
                        nudgeSave
                          ? 'text-amber-700 dark:text-amber-400'
                          : 'text-[#1E40AF] dark:text-[#60A5FA]'
                      }`}
                    />
                    <span
                      className={`font-semibold truncate ${
                        nudgeSave
                          ? 'text-amber-800 dark:text-amber-300'
                          : 'text-slate-800 dark:text-slate-200'
                      }`}
                    >
                      {nudgeSave ? dict.saveBeforeLeaveHint : dict.unsavedChangesHint}
                    </span>
                  </>
                ) : (
                  <>
                    <Check className="w-3.5 h-3.5 text-emerald-700 dark:text-emerald-400 shrink-0" />
                    <span className="text-slate-500 dark:text-slate-400 truncate">
                      {dict.changesSavedToast}
                    </span>
                  </>
                )}
              </div>

              <div className="flex items-center gap-2 shrink-0">
                {isDirty && (
                  <button
                    type="button"
                    onClick={handleDiscardDraft}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-white dark:bg-[#111827] hover:bg-slate-100 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-300 transition-colors whitespace-nowrap"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>{dict.discardChanges}</span>
                  </button>
                )}
                <button
                  type="button"
                  disabled={!isDirty}
                  onClick={handleSaveDraft}
                  className={`inline-flex items-center gap-1.5 px-4 py-1.5 rounded-md text-xs font-semibold transition-colors whitespace-nowrap ${
                    isDirty
                      ? 'bg-[#1B365D] hover:bg-[#132847] dark:bg-[#2563EB] dark:hover:bg-[#3B82F6] text-white'
                      : 'bg-slate-200 dark:bg-slate-800 text-slate-400 dark:text-slate-500 cursor-not-allowed'
                  }`}
                >
                  <Save className="w-3.5 h-3.5" />
                  <span>{dict.saveChanges}</span>
                </button>
              </div>
            </footer>
          </aside>
        </div>
      )}
    </div>
  );
}
