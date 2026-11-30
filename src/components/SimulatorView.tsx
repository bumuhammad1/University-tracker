import { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  ChevronDown,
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
  getFinalTargetRows,
  getGpaColorClass,
  getGpaProgressPct,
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
    items: (course.items || []).map((it) => ({ ...it })),
  };
}

function areCourseDraftsEqual(a: ActiveCourse | null, b: ActiveCourse | null): boolean {
  if (!a || !b) return a === b;
  if ((a.nonGpaStatus || null) !== (b.nonGpaStatus || null)) return false;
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

  const [targetOpen, setTargetOpen] = useState(false);
  const [targetGpa, setTargetGpa] = useState<number>(() => getDefaultTargetForScale(scale));
  const [nudgeSave, setNudgeSave] = useState(false);

  const topStripRef = useRef<HTMLElement | null>(null);
  const workspaceRef = useRef<HTMLElement | null>(null);
  const nudgeTimerRef = useRef<number | null>(null);

  useEffect(() => {
    setTargetGpa(getDefaultTargetForScale(scale));
  }, [scale]);

  // Only select a course when state.selectedSimCode explicitly matches one (no forced auto-select)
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

  // Sync draft whenever the selected saved course changes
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
    nudgeTimerRef.current = window.setTimeout(() => setNudgeSave(false), 2200);
  };

  useEffect(() => {
    return () => {
      if (nudgeTimerRef.current) window.clearTimeout(nudgeTimerRef.current);
    };
  }, []);

  // Clicking empty space outside the workspace hides the selected course (if no unsaved edits)
  useEffect(() => {
    if (!savedCourse) return;

    const handleOutsideMouseDown = (e: MouseEvent) => {
      const target = e.target as HTMLElement | null;
      if (!target) return;
      if (workspaceRef.current?.contains(target)) return;
      if (topStripRef.current?.contains(target)) return;
      // Ignore clicks inside navigation, sidebar, header, or open modals
      if (target.closest('aside, header, nav, button, a, input, select, [role="dialog"]')) return;

      if (isDirty) {
        triggerSaveNudge();
      } else {
        onSelectCourse('');
      }
    };

    document.addEventListener('mousedown', handleOutsideMouseDown);
    return () => document.removeEventListener('mousedown', handleOutsideMouseDown);
  }, [savedCourse, isDirty, onSelectCourse]);

  // Live preview stats incorporating unsaved draft edits so students see immediate GPA impact
  const previewStats = useMemo(() => {
    if (!draftCourse || !isDirty) return stats;
    const simulatedActive = state.activeCourses.map((c) =>
      normalizeCodeKey(c.code) === normalizeCodeKey(draftCourse.code) ? draftCourse : c
    );
    return calcOverallStats({ ...state, activeCourses: simulatedActive });
  }, [state, stats, draftCourse, isDirty]);

  // Target Cumulative GPA Planner calculation (supports both standard & German reverse scale)
  const earnedChSoFar = Math.max(0, previewStats.actualGpaCh + previewStats.semCh);
  const futureCh = Math.max(0, previewStats.totalTarget - previewStats.completedCh - previewStats.semCh);
  const safeTarget = Math.min(bounds.max, Math.max(bounds.min, targetGpa));
  const requiredFutureGpa =
    futureCh > 0
      ? (safeTarget * (earnedChSoFar + futureCh) - previewStats.cumGpa * earnedChSoFar) / futureCh
      : null;

  const targetAchieved =
    requiredFutureGpa !== null &&
    (reverse ? requiredFutureGpa > bounds.max : requiredFutureGpa <= bounds.min);
  const targetImpossible =
    requiredFutureGpa !== null &&
    (reverse ? requiredFutureGpa < bounds.min : requiredFutureGpa > bounds.max);

  const targetPresets = getTargetPresets(scale, state.lang);

  // Draft mutation helpers (applied locally until user clicks Save Changes)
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

  const balanceDraftItems = () => {
    setDraftCourse((prev) => {
      if (!prev || prev.items.length === 0) return prev;
      const sum = prev.items.reduce((s, it) => s + (Number(it.weight) || 0), 0) || 1;
      let acc = 0;
      const balanced = prev.items.map((it, i) => {
        const oldMax = Number(it.max) || 1;
        const ratio = Math.min(1, Math.max(0, (Number(it.score) || 0) / oldMax));
        const nextW =
          i === prev.items.length - 1
            ? Math.max(1, 100 - acc)
            : Math.max(1, Math.round(((Number(it.weight) || 0) / sum) * 100));
        if (i < prev.items.length - 1) acc += nextW;
        return {
          ...it,
          weight: nextW,
          max: nextW,
          score: Math.round(ratio * nextW * 2) / 2,
        };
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

  const handleCourseTabClick = (code: string) => {
    const isSame = savedCourse && normalizeCodeKey(savedCourse.code) === normalizeCodeKey(code);
    if (isDirty) {
      triggerSaveNudge();
      return;
    }
    onSelectCourse(isSame ? '' : code);
  };

  const metrics = draftCourse ? calcCourseMetrics(draftCourse, scale) : null;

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
          const max = Number(it.max) || 1;
          const w = Number(it.weight) || 0;
          const s = Math.min(Math.max(Number(it.score) || 0, 0), max);
          return sum + (s / max) * w;
        }, 0)
    : 0;

  const finalWeight = finalItem ? Number(finalItem.weight) || 0 : 0;
  const finalMax = finalItem ? Number(finalItem.max) || finalWeight || 40 : 40;
  const targets = getFinalTargetRows(scale);

  const hasUngradedItems = Boolean(draftCourse?.items.some((it) => !it.graded));
  const simOnlyContribution = metrics
    ? Math.max(0, Number((metrics.projectedTotal - metrics.guaranteedScore).toFixed(1)))
    : 0;

  const semHasData = previewStats.semCh > 0;
  const cumHasData = previewStats.actualGpaCh + previewStats.semCh > 0;
  const actualHasData = previewStats.actualGpaCh > 0;

  const semColor = getGpaColorClass(previewStats.semGpa, scale, semHasData);
  const cumColor = getGpaColorClass(previewStats.cumGpa, scale, cumHasData);
  const semClassif = getScaleClassification(previewStats.semGpa, scale, state.lang, semHasData);
  const cumClassif = getScaleClassification(previewStats.cumGpa, scale, state.lang, cumHasData);

  const cumDelta =
    actualHasData && semHasData
      ? Number((previewStats.cumGpa - previewStats.actualCumGpa).toFixed(bounds.decimals))
      : null;
  const isPositiveDelta =
    cumDelta !== null && (reverse ? cumDelta < 0 : cumDelta > 0);
  const isNegativeDelta =
    cumDelta !== null && (reverse ? cumDelta > 0 : cumDelta < 0);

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

  return (
    <div className="space-y-4">
      {/* SURFACE 1: Slim Executive GPA Strip + Collapsible Target Planner */}
      <section
        ref={topStripRef}
        className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-lg overflow-hidden"
      >
        <div className="grid grid-cols-1 md:grid-cols-12 divide-y md:divide-y-0 md:divide-x rtl:md:divide-x-reverse divide-slate-200 dark:divide-slate-800">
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

          {/* Cumulative Projected GPA + Delta vs Current */}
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
                  {cumDelta > 0 ? `+${cumDelta.toFixed(bounds.decimals)}` : cumDelta.toFixed(bounds.decimals)}{' '}
                  <span className="font-sans font-medium text-[11px] opacity-80">
                    {dict.vsCurrentGpa}
                  </span>
                </span>
              ) : (
                <span className="text-[11px] font-mono text-slate-500 dark:text-slate-400 tabular-nums">
                  {previewStats.actualGpaCh + previewStats.semCh} {dict.calculatedChSuffix}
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

          {/* Integrated Target GPA Drawer Trigger */}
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

        {/* Collapsible Target GPA Drawer (hairline-separated, zero extra card) */}
        {targetOpen && (
          <div className="px-5 py-4 border-t border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/40 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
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

              <div className="ps-4 border-s border-slate-200 dark:border-slate-700 min-w-[170px]">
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
                    <span className="text-red-700 dark:text-red-400 font-sans text-xs font-bold">
                      {dict.targetGpaImpossible} ({formatGpaValue(requiredFutureGpa, scale)})
                    </span>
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
      </section>

      {/* SURFACE 2: Unified Course Simulator Workspace (Integrated Tabs + Flat Split Layout) */}
      <section
        ref={workspaceRef}
        className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-lg overflow-hidden"
      >
        {/* Integrated Folder-Style Course Tabs Bar (Clicking empty bar space deselects course) */}
        <div
          onClick={(e) => {
            if (e.target === e.currentTarget && savedCourse) {
              if (isDirty) triggerSaveNudge();
              else onSelectCourse('');
            }
          }}
          className="px-4 border-b border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/50 flex items-center justify-between gap-3 overflow-x-auto"
        >
          <div
            onClick={(e) => {
              if (e.target === e.currentTarget && savedCourse) {
                if (isDirty) triggerSaveNudge();
                else onSelectCourse('');
              }
            }}
            className="flex items-center gap-1 min-w-0 flex-1"
          >
            {state.activeCourses.map((course) => {
              const selected = Boolean(
                savedCourse && normalizeCodeKey(savedCourse.code) === normalizeCodeKey(course.code)
              );
              const displayCourse = selected && draftCourse ? draftCourse : course;
              const cMetrics = calcCourseMetrics(displayCourse, scale);
              const gradeLabel = displayCourse.nonGpaStatus || cMetrics.grade.letter;
              const gradeColor =
                displayCourse.nonGpaStatus === 'P'
                  ? 'text-emerald-700 dark:text-emerald-400'
                  : displayCourse.nonGpaStatus === 'NP' || displayCourse.nonGpaStatus === 'W'
                    ? 'text-red-700 dark:text-red-400'
                    : cMetrics.grade.colorClass;

              return (
                <button
                  key={course.code}
                  type="button"
                  onClick={() => handleCourseTabClick(course.code)}
                  className={`relative px-3.5 py-3 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 inline-flex items-center gap-2 border-b-2 -mb-px ${
                    selected
                      ? 'border-[#1B365D] dark:border-[#3B82F6] text-slate-900 dark:text-slate-100 bg-white dark:bg-[#111827]'
                      : 'border-transparent text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
                  }`}
                >
                  <span className="font-mono font-bold">{course.code}</span>
                  <span className="opacity-35" aria-hidden="true">
                    ·
                  </span>
                  <span className={`font-mono font-extrabold ${gradeColor}`}>{gradeLabel}</span>
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={onOpenAddCourse}
            className="my-2 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-[#1B365D] hover:bg-[#132847] dark:bg-[#2563EB] dark:hover:bg-[#3B82F6] text-white text-xs font-semibold transition-colors whitespace-nowrap shrink-0"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>{dict.addCourse}</span>
          </button>
        </div>

        {/* Workspace Content */}
        {state.activeCourses.length === 0 ? (
          <div className="p-12 text-center space-y-3">
            <SlidersHorizontal className="w-7 h-7 text-[#1B365D] dark:text-[#60A5FA] mx-auto opacity-80" />
            <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100">
              {dict.simEmptyTitle}
            </h2>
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
        ) : !draftCourse || !metrics ? (
          /* Clean Empty Selection State — Nothing shown until a course is picked */
          <div className="py-16 px-6 text-center space-y-2">
            <SlidersHorizontal className="w-6 h-6 text-slate-400 dark:text-slate-500 mx-auto" />
            <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">
              {dict.selectCoursePrompt}
            </p>
          </div>
        ) : (
          /* Unified 2-Column Split (1px hairline divider, ZERO nested cards) */
          <div className="flex flex-col xl:flex-row divide-y xl:divide-y-0 xl:divide-x rtl:xl:divide-x-reverse divide-slate-200 dark:divide-slate-800">
            {/* Main Column: Assessment Items & Save Changes Bar */}
            <div className="flex-1 min-w-0 flex flex-col justify-between">
              <div>
                {/* Course Title & Unified Toolbar */}
                <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-3">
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

                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={addDraftItem}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-md bg-slate-50 dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-800 dark:text-slate-200 whitespace-nowrap"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        <span>{dict.addItem}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => onRemoveActiveCourse(draftCourse.code)}
                        className="p-1.5 rounded-md bg-red-50 dark:bg-red-950/40 hover:bg-red-100 dark:hover:bg-red-950/70 border border-red-200 dark:border-red-900/50 text-red-700 dark:text-red-400 transition-colors"
                        title={dict.deleteLabel}
                        aria-label={dict.deleteLabel}
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  {/* Single-line Grading Mode + Weight Audit */}
                  <div className="flex flex-wrap items-center justify-between gap-2 pt-2.5 border-t border-slate-200/70 dark:border-slate-800">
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

                    <div className="flex items-center gap-2">
                      <span
                        className={`inline-flex items-center gap-1 text-[11px] font-mono font-bold tabular-nums ${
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
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-amber-50 dark:bg-amber-950/40 hover:bg-amber-100 dark:hover:bg-amber-950/70 border border-amber-200 dark:border-amber-900/50 text-amber-800 dark:text-amber-400 text-[11px] font-semibold transition-colors whitespace-nowrap"
                        >
                          <Scale className="w-3 h-3" />
                          <span>{dict.autoBalance}</span>
                        </button>
                      )}
                    </div>
                  </div>

                  {courseMode !== 'graded' && (
                    <p
                      className={`text-[11px] font-semibold ${
                        courseMode === 'P'
                          ? 'text-emerald-700 dark:text-emerald-400'
                          : 'text-red-700 dark:text-red-400'
                      }`}
                    >
                      {courseMode === 'P' ? dict.passCreditOnlyHint : dict.noCreditHint}
                    </p>
                  )}
                </div>

                {/* Flat Assessment Items List */}
                <div className="divide-y divide-slate-200/80 dark:divide-slate-800 px-5">
                  {draftCourse.items.map((item, idx) => {
                    const max = Number(item.max) || 1;
                    const score = Math.min(Math.max(Number(item.score) || 0, 0), max);

                    return (
                      <div key={item.id + idx} className="py-3.5 space-y-2.5">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex items-center gap-1.5 flex-1 min-w-[160px]">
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
                          <div className="col-span-12 sm:col-span-6">
                            <PrecisionSlider
                              value={score}
                              min={0}
                              max={max}
                              step={0.5}
                              isRtl={state.lang === 'ar'}
                              ariaLabel={item.name}
                              onChange={(v) => updateDraftItem(idx, { score: v })}
                            />
                          </div>

                          <div className="col-span-6 sm:col-span-3 flex items-center gap-1.5">
                            <FreeNumberInput
                              value={score}
                              min={0}
                              max={max}
                              onChange={(v) => updateDraftItem(idx, { score: v })}
                              className="w-full px-2 py-1.5 rounded-md bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs font-bold font-mono text-center text-slate-900 dark:text-slate-100 focus:outline-none focus:border-[#1B365D] dark:focus:border-[#3B82F6]"
                            />
                            <span className="text-xs font-mono text-slate-400">/</span>
                            <FreeNumberInput
                              value={max}
                              min={1}
                              max={200}
                              onChange={(v) =>
                                updateDraftItem(idx, {
                                  max: Math.max(1, v),
                                  weight: Math.max(1, v),
                                })
                              }
                              className="w-full px-2 py-1.5 rounded-md bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs font-mono text-center text-slate-600 dark:text-slate-300 focus:outline-none focus:border-[#1B365D] dark:focus:border-[#3B82F6]"
                            />
                          </div>

                          <div className="col-span-6 sm:col-span-3 text-end text-xs font-mono text-slate-500 dark:text-slate-400 tabular-nums">
                            {state.lang === 'ar'
                              ? 'الوزن'
                              : state.lang === 'fr'
                                ? 'Poids'
                                : 'Weight'}
                            :{' '}
                            <strong className="text-slate-900 dark:text-slate-100">
                              {item.weight}%
                            </strong>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Explicit Save Changes Footer Bar */}
              <div
                className={`px-5 py-3.5 border-t flex flex-wrap items-center justify-between gap-3 transition-colors ${
                  nudgeSave
                    ? 'bg-amber-50 dark:bg-amber-950/40 border-amber-300 dark:border-amber-800'
                    : isDirty
                      ? 'bg-blue-50/60 dark:bg-blue-950/25 border-blue-200/80 dark:border-blue-900/50'
                      : 'bg-slate-50/70 dark:bg-slate-900/40 border-slate-200 dark:border-slate-800'
                }`}
              >
                <div className="flex items-center gap-2 text-xs">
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
                        className={`font-semibold ${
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
                      <span className="text-slate-500 dark:text-slate-400">
                        {dict.changesSavedToast}
                      </span>
                    </>
                  )}
                </div>

                <div className="flex items-center gap-2">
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
                    className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-md bg-[#1B365D] hover:bg-[#132847] dark:bg-[#2563EB] dark:hover:bg-[#3B82F6] disabled:opacity-40 disabled:pointer-events-none text-white text-xs font-semibold transition-colors whitespace-nowrap"
                  >
                    <Save className="w-3.5 h-3.5" />
                    <span>{dict.saveChanges}</span>
                  </button>
                </div>
              </div>
            </div>

            {/* Integrated Side Column: Live Summary + Compact Final Target List + Approve */}
            <aside className="xl:w-[340px] 2xl:w-[360px] shrink-0 bg-slate-50/40 dark:bg-slate-900/30 flex flex-col divide-y divide-slate-200 dark:divide-slate-800">
              {/* Block A: Live Course Result (Unboxed, clean typographic rhythm) */}
              <div className="p-5 space-y-4">
                <div className="flex items-baseline justify-between gap-2">
                  <div>
                    <span className="block text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                      {dict.gradeLabel}
                    </span>
                    <span
                      className={`text-4xl font-extrabold font-mono leading-none mt-1 block ${
                        courseMode === 'P'
                          ? 'text-emerald-700 dark:text-emerald-400'
                          : courseMode === 'NP' || courseMode === 'W'
                            ? 'text-red-700 dark:text-red-400'
                            : metrics.grade.colorClass
                      }`}
                    >
                      {courseMode !== 'graded' ? courseMode : metrics.grade.letter}
                    </span>
                  </div>

                  <div className="flex items-baseline gap-4 text-end font-mono tabular-nums">
                    <div>
                      <span className="block font-sans text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                        {dict.projected}
                      </span>
                      <span className="text-xl font-extrabold text-slate-900 dark:text-slate-100">
                        {metrics.projectedTotal}%
                      </span>
                    </div>
                    <div>
                      <span className="block font-sans text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                        {dict.gpaPointsLbl}
                      </span>
                      <span className="text-xl font-extrabold text-[#1E40AF] dark:text-[#60A5FA]">
                        {courseMode !== 'graded'
                          ? '—'
                          : formatGpaValue(metrics.grade.points, scale)}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Guaranteed vs Remaining Bar */}
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-[11px] font-mono tabular-nums">
                    <span className="text-emerald-700 dark:text-emerald-400 font-semibold">
                      {dict.guaranteedLbl}: {metrics.guaranteedScore}%
                    </span>
                    <span className="text-slate-500 dark:text-slate-400">
                      {dict.simulatedLbl}: +{simOnlyContribution}%
                    </span>
                  </div>
                  <div className="h-1.5 rounded-xs bg-slate-200 dark:bg-slate-800 overflow-hidden flex">
                    <div
                      className="h-full bg-emerald-600 dark:bg-emerald-500 transition-all duration-300"
                      style={{ width: `${Math.min(100, metrics.guaranteedScore)}%` }}
                    />
                    <div
                      className="h-full bg-[#1B365D]/60 dark:bg-[#3B82F6]/65 transition-all duration-300"
                      style={{
                        width: `${Math.min(
                          Math.max(0, 100 - metrics.guaranteedScore),
                          simOnlyContribution
                        )}%`,
                      }}
                    />
                  </div>
                </div>

                {/* What-If Quick Presets */}
                {hasUngradedItems && (
                  <div className="grid grid-cols-3 gap-1.5 pt-1">
                    <button
                      type="button"
                      onClick={() => applyDraftWhatIf(1)}
                      className="py-1.5 px-2 rounded-md bg-white dark:bg-[#111827] hover:bg-slate-100 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-700 text-[11px] font-semibold text-slate-700 dark:text-slate-300 transition-colors whitespace-nowrap"
                    >
                      {dict.presetBest}
                    </button>
                    <button
                      type="button"
                      onClick={() => applyDraftWhatIf(0.8)}
                      className="py-1.5 px-2 rounded-md bg-white dark:bg-[#111827] hover:bg-slate-100 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-700 text-[11px] font-semibold text-slate-700 dark:text-slate-300 transition-colors whitespace-nowrap"
                    >
                      {dict.presetMid}
                    </button>
                    <button
                      type="button"
                      onClick={() => applyDraftWhatIf(0)}
                      className="py-1.5 px-2 rounded-md bg-white dark:bg-[#111827] hover:bg-slate-100 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-700 text-[11px] font-semibold text-slate-700 dark:text-slate-300 transition-colors whitespace-nowrap"
                    >
                      {dict.presetZero}
                    </button>
                  </div>
                )}
              </div>

              {/* Block B: Compact Required on Final List (Flat rows, zero nested card boxes) */}
              <div className="p-5 flex-1 space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-xs font-bold text-slate-800 dark:text-slate-200">
                    {dict.requiredFinalTitle}
                  </h3>
                  <span className="text-[11px] font-mono tabular-nums text-slate-500 dark:text-slate-400">
                    {courseworkEarned.toFixed(1)} / {courseworkWeight}
                  </span>
                </div>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  {dict.clickTargetHint}
                </p>

                <div className="divide-y divide-slate-200/70 dark:divide-slate-800/80 border-t border-slate-200/70 dark:border-slate-800/80">
                  {targets.map((t) => {
                    const neededWeighted = t.minPct - courseworkEarned;
                    const neededRaw =
                      finalWeight > 0 ? (neededWeighted / finalWeight) * finalMax : 0;
                    const secured = neededWeighted <= 0;
                    const impossible = neededWeighted > finalWeight;
                    const roundedNeeded = Math.min(finalMax, Math.ceil(neededRaw * 10) / 10);

                    return (
                      <button
                        key={t.letter}
                        type="button"
                        disabled={impossible || finalItemIndex < 0}
                        onClick={() => {
                          if (finalItemIndex >= 0) {
                            updateDraftItem(finalItemIndex, {
                              score: secured ? 0 : roundedNeeded,
                            });
                          }
                        }}
                        className={`w-full py-2 px-1.5 flex items-center justify-between gap-3 text-xs transition-colors ${
                          impossible
                            ? 'opacity-45 cursor-not-allowed'
                            : 'hover:bg-slate-100/80 dark:hover:bg-slate-800/50 cursor-pointer rounded-sm'
                        }`}
                      >
                        <div className="flex items-center gap-2">
                          <span className="font-mono font-extrabold text-slate-900 dark:text-slate-100 min-w-[34px] text-start">
                            {t.letter}
                          </span>
                          <span className="text-[11px] font-mono text-slate-400 tabular-nums">
                            {Number(t.minPct.toFixed(0))}%
                          </span>
                        </div>

                        <div className="font-mono font-bold tabular-nums">
                          {secured ? (
                            <span className="text-emerald-700 dark:text-emerald-400 font-sans text-[11px]">
                              {dict.secured}
                            </span>
                          ) : impossible ? (
                            <span className="text-red-700 dark:text-red-400 font-sans text-[11px]">
                              {dict.unreachable}
                            </span>
                          ) : (
                            <span className="text-[#1E40AF] dark:text-[#60A5FA]">
                              {roundedNeeded} / {finalMax}
                            </span>
                          )}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Block C: Approve & Archive Action */}
              <div className="p-4">
                <button
                  type="button"
                  onClick={() => onApproveCourse(draftCourse.code, draftCourse)}
                  className="w-full py-2.5 px-4 rounded-md bg-emerald-700 hover:bg-emerald-800 dark:bg-emerald-600 dark:hover:bg-emerald-500 text-white text-xs font-semibold flex items-center justify-center gap-2 transition-colors whitespace-nowrap"
                >
                  <CheckCircle2 className="w-4 h-4" />
                  <span>{dict.approveTransfer}</span>
                </button>
              </div>
            </aside>
          </div>
        )}
      </section>
    </div>
  );
}
