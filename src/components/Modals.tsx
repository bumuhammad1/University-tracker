import { useEffect, useState, type ReactNode } from 'react';
import {
  AlertTriangle,
  Building2,
  Check,
  Download,
  FileCheck2,
  FileCode2,
  FilePlus2,
  FileSpreadsheet,
  FolderOpen,
  Globe,
  ImagePlus,
  Loader2,
  Plus,
  Search,
  Settings,
  ShieldCheck,
  Sparkles,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { createAssessmentPreset, STARTER_TEMPLATES } from '../data/defaultPlan';
import type { LocaleDict } from '../locales';
import type {
  ActiveCourse,
  AppState,
  AssessmentItem,
  CompletedArchiveItem,
  ConfirmModalState,
  CourseCategory,
  CurriculumProfile,
  DegreeLevel,
  GradingScale,
  Language,
  PlanCourse,
  UniversityConfig,
} from '../types/academic';
import {
  formatGpaValue,
  getGradeInfo,
  getGradeInfoFromNumericValue,
  getLetterGradeOptions,
  getScaleBounds,
  getScaleClassification,
  isNumericScale,
  isReverseScale,
  numericValueToApproxPct,
  parseCurriculumText,
} from '../utils/academicEngine';
import {
  extractCurriculumSmart,
  type ExtractedPlanSummary,
} from '../utils/curriculumExtractor';
import {
  cleanDomainInput,
  findKnownUniversityDomain,
  getFaviconLogoUrl,
  resizeLogoFileToDataUrl,
  resolveUniversityLogo,
} from '../utils/universityLogo';
import { UniversityLogoBadge } from './BrandElements';
import { FreeNumberInput } from './FreeNumberInput';

function ModalShell({
  open,
  title,
  subtitle,
  icon,
  maxWidth = 'max-w-lg',
  onClose,
  children,
}: {
  open: boolean;
  title: string;
  subtitle?: string;
  icon?: ReactNode;
  maxWidth?: string;
  onClose: () => void;
  children: ReactNode;
}) {
  if (!open) return null;
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        className={`w-full ${maxWidth} max-h-[90vh] flex flex-col bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-lg shadow-2xl overflow-hidden`}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-900/60 flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            {icon && (
              <div className="w-8 h-8 rounded-md bg-[#1B365D]/10 dark:bg-[#2563EB]/15 text-[#1B365D] dark:text-[#60A5FA] flex items-center justify-center shrink-0">
                {icon}
              </div>
            )}
            <div className="min-w-0">
              <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100 truncate">
                {title}
              </h3>
              {subtitle && (
                <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                  {subtitle}
                </p>
              )}
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-md bg-white dark:bg-[#111827] hover:bg-slate-100 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-700 flex items-center justify-center text-slate-500 dark:text-slate-400 transition-colors shrink-0"
            aria-label="Close"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
        <div className="p-5 overflow-y-auto space-y-4">{children}</div>
      </div>
    </div>
  );
}

/* 1. Add Active Semester Course Modal */
export function AddActiveCourseModal({
  open,
  state,
  dict,
  onClose,
  onSave,
}: {
  open: boolean;
  state: AppState;
  dict: LocaleDict;
  onClose: () => void;
  onSave: (course: ActiveCourse) => void;
}) {
  const [selectedPlanCode, setSelectedPlanCode] = useState('');
  const [code, setCode] = useState('');
  const [name, setName] = useState('');
  const [ch, setCh] = useState(3);
  const [preset, setPreset] = useState('standard');
  const [items, setItems] = useState<AssessmentItem[]>(() =>
    createAssessmentPreset('standard', state.lang)
  );

  const pickPlanCourse = (planCode: string) => {
    setSelectedPlanCode(planCode);
    const found = state.plan.find((p) => p.code === planCode);
    if (found) {
      setCode(found.code);
      setName(found.name);
      setCh(found.ch || 3);
    }
  };

  const handlePresetChange = (nextPreset: string) => {
    setPreset(nextPreset);
    setItems(createAssessmentPreset(nextPreset, state.lang));
  };

  const totalWeight = items.reduce((s, it) => s + (Number(it.weight) || 0), 0);

  const autoBalance = () => {
    if (items.length === 0) return;
    const sum = items.reduce((s, it) => s + (Number(it.weight) || 0), 0) || 1;
    let acc = 0;
    const balanced = items.map((it, i) => {
      if (i === items.length - 1) {
        const rem = Math.max(1, 100 - acc);
        return { ...it, weight: rem, max: rem };
      }
      const w = Math.max(1, Math.round(((Number(it.weight) || 0) / sum) * 100));
      acc += w;
      return { ...it, weight: w, max: w };
    });
    setItems(balanced);
  };

  const handleSubmit = () => {
    const cleanCode = code.trim();
    const cleanName = name.trim();
    if (!cleanCode || !cleanName) return;
    onSave({
      code: cleanCode,
      name: cleanName,
      ch: Math.max(1, ch),
      attendance: 100,
      pendingExcuse: false,
      excuseNote: '',
      items: items.map((it, idx) => ({
        ...it,
        id: it.id || `item_${idx}`,
        weight: Math.max(1, Number(it.weight) || 10),
        max: Math.max(1, Number(it.max) || Number(it.weight) || 10),
        score: 0,
        graded: false,
      })),
    });
    setSelectedPlanCode('');
    setCode('');
    setName('');
    setCh(3);
    onClose();
  };

  const availablePlanCourses = state.plan.filter(
    (p) => !state.activeCourses.some((ac) => ac.code.toLowerCase() === p.code.toLowerCase())
  );

  return (
    <ModalShell
      open={open}
      title={dict.addCourse}
      icon={<Plus className="w-4 h-4" />}
      maxWidth="max-w-xl"
      onClose={onClose}
    >
      {availablePlanCourses.length > 0 && (
        <div>
          <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1.5">
            {dict.pickFromPlanLbl}
          </label>
          <select
            value={selectedPlanCode}
            onChange={(e) => pickPlanCourse(e.target.value)}
            className="w-full px-3 py-2 rounded-md bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-900 dark:text-slate-100 focus:outline-none focus:border-[#1B365D] dark:focus:border-[#3B82F6]"
          >
            <option value="">{dict.manualEntryOpt}</option>
            {availablePlanCourses.map((c) => (
              <option key={c.code} value={c.code}>
                {c.code} — {c.name} ({c.ch} {dict.chShort})
              </option>
            ))}
          </select>
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div>
          <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1.5">
            {dict.courseCodeLbl}
          </label>
          <input
            type="text"
            value={code}
            onChange={(e) => setCode(e.target.value)}
            placeholder="CS 101 / عرب 101"
            className="w-full px-3 py-2 rounded-md bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs font-bold text-slate-900 dark:text-slate-100 focus:outline-none focus:border-[#1B365D] dark:focus:border-[#3B82F6]"
          />
        </div>
        <div className="sm:col-span-2">
          <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1.5">
            {dict.courseTitleLbl}
          </label>
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder={
              state.lang === 'ar'
                ? 'اسم المقرر الدراسي'
                : state.lang === 'fr'
                  ? 'Intitulé du cours'
                  : 'Course title'
            }
            className="w-full px-3 py-2 rounded-md bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-900 dark:text-slate-100 focus:outline-none focus:border-[#1B365D] dark:focus:border-[#3B82F6]"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div>
          <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1.5">
            {dict.creditsLbl}
          </label>
          <FreeNumberInput
            value={ch}
            min={1}
            max={18}
            onChange={(v) => setCh(Math.round(v))}
            className="w-full px-3 py-2 rounded-md bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs font-bold font-mono text-slate-900 dark:text-slate-100 focus:outline-none focus:border-[#1B365D] dark:focus:border-[#3B82F6]"
          />
        </div>
        <div className="sm:col-span-2">
          <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1.5">
            {dict.breakdownPresetLbl}
          </label>
          <select
            value={preset}
            onChange={(e) => handlePresetChange(e.target.value)}
            className="w-full px-3 py-2 rounded-md bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-900 dark:text-slate-100 focus:outline-none focus:border-[#1B365D] dark:focus:border-[#3B82F6]"
          >
            <option value="standard">{dict.presetStandard}</option>
            <option value="two_mids">{dict.presetTwoMids}</option>
            <option value="univ">{dict.presetUniv}</option>
            <option value="custom">{dict.presetCustom}</option>
          </select>
        </div>
      </div>

      <div className="space-y-2.5 pt-2 border-t border-slate-200 dark:border-slate-800">
        <div className="flex items-center justify-between">
          <span className="text-xs font-bold text-slate-900 dark:text-slate-100">
            {dict.breakdownItemsLbl} ({totalWeight}%)
          </span>
          <div className="flex items-center gap-2">
            {totalWeight !== 100 && (
              <button
                type="button"
                onClick={autoBalance}
                className="px-2.5 py-1 rounded-md bg-[#1B365D]/10 dark:bg-[#2563EB]/15 text-[#1B365D] dark:text-[#60A5FA] text-[11px] font-semibold"
              >
                {dict.autoBalance}
              </button>
            )}
            <button
              type="button"
              onClick={() =>
                setItems((prev) => [
                  ...prev,
                  {
                    id: `it_${Date.now()}`,
                    name: `${dict.addItem} ${prev.length + 1}`,
                    weight: 10,
                    max: 10,
                    score: 0,
                    graded: false,
                  },
                ])
              }
              className="px-2.5 py-1 rounded-md bg-slate-50 dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-800 dark:text-slate-200"
            >
              + {dict.addItem}
            </button>
          </div>
        </div>

        <div className="space-y-2">
          {items.map((it, idx) => (
            <div key={it.id + idx} className="flex items-center gap-2">
              <input
                type="text"
                value={it.name}
                onChange={(e) =>
                  setItems((prev) =>
                    prev.map((row, i) => (i === idx ? { ...row, name: e.target.value } : row))
                  )
                }
                className="flex-1 px-3 py-2 rounded-md bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-slate-100 focus:outline-none focus:border-[#1B365D] dark:focus:border-[#3B82F6]"
              />
              <FreeNumberInput
                value={it.weight}
                min={1}
                max={100}
                onChange={(v) =>
                  setItems((prev) =>
                    prev.map((row, i) => (i === idx ? { ...row, weight: v, max: v } : row))
                  )
                }
                className="w-20 text-center py-2 rounded-md bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs font-bold font-mono text-slate-900 dark:text-slate-100 focus:outline-none focus:border-[#1B365D] dark:focus:border-[#3B82F6]"
              />
              {items.length > 1 && (
                <button
                  type="button"
                  onClick={() => setItems((prev) => prev.filter((_, i) => i !== idx))}
                  className="p-2 rounded-md text-slate-400 hover:text-red-700 dark:hover:text-red-400"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          ))}
        </div>
      </div>

      <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-200 dark:border-slate-800">
        <button
          type="button"
          onClick={onClose}
          className="px-4 py-2 rounded-md bg-slate-100 dark:bg-slate-800 hover:bg-slate-200/70 dark:hover:bg-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-300"
        >
          {dict.cancel}
        </button>
        <button
          type="button"
          onClick={handleSubmit}
          disabled={!code.trim() || !name.trim()}
          className="px-5 py-2 rounded-md bg-[#1B365D] hover:bg-[#132847] dark:bg-[#2563EB] dark:hover:bg-[#3B82F6] disabled:opacity-50 text-white text-xs font-semibold"
        >
          {dict.saveChanges}
        </button>
      </div>
    </ModalShell>
  );
}

/* 2. Add / Edit Plan Course Modal (Free typing of any letters & numbers!) */
export function PlanCourseModal({
  open,
  editingCourse,
  dict,
  onClose,
  onSave,
}: {
  open: boolean;
  editingCourse: PlanCourse | null;
  dict: LocaleDict;
  onClose: () => void;
  onSave: (course: PlanCourse, originalCode?: string) => void;
}) {
  const [code, setCode] = useState(editingCourse?.code || '');
  const [name, setName] = useState(editingCourse?.name || '');
  const [ch, setCh] = useState(editingCourse?.ch || 3);
  const [cat, setCat] = useState<CourseCategory>(editingCourse?.cat || 'major');
  const [prereqsText, setPrereqsText] = useState((editingCourse?.prereqs || []).join(', '));
  const [term, setTerm] = useState(editingCourse?.term || '');

  const handleSubmit = () => {
    if (!code.trim() || !name.trim()) return;
    const prereqs = prereqsText
      .split(/[,،]+/)
      .map((s) => s.trim())
      .filter(Boolean);

    onSave(
      {
        code: code.trim(),
        name: name.trim(),
        ch: Math.max(1, ch),
        cat,
        prereqs,
        status: editingCourse?.status || 'remaining',
        term: term.trim(),
        finalScore: editingCourse?.finalScore,
        finalLetter: editingCourse?.finalLetter,
        finalPoints: editingCourse?.finalPoints,
      },
      editingCourse?.code
    );
    onClose();
  };

  return (
    <ModalShell
      open={open}
      title={editingCourse ? dict.editLabel : dict.newCourse}
      icon={<Plus className="w-4 h-4" />}
      onClose={onClose}
    >
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div>
          <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1.5">
            {dict.courseCodeLbl}
          </label>
          <input
            type="text"
            value={code}
            onChange={(e) => setCode(e.target.value)}
            placeholder="MATH 101"
            className="w-full px-3 py-2 rounded-md bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs font-bold text-slate-900 dark:text-slate-100 focus:outline-none focus:border-[#1B365D] dark:focus:border-[#3B82F6]"
          />
        </div>
        <div className="sm:col-span-2">
          <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1.5">
            {dict.courseTitleLbl}
          </label>
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="w-full px-3 py-2 rounded-md bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-900 dark:text-slate-100 focus:outline-none focus:border-[#1B365D] dark:focus:border-[#3B82F6]"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div>
          <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1.5">
            {dict.creditsLbl}
          </label>
          <FreeNumberInput
            value={ch}
            min={1}
            max={18}
            onChange={(v) => setCh(Math.round(v))}
            className="w-full px-3 py-2 rounded-md bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs font-bold font-mono text-slate-900 dark:text-slate-100 focus:outline-none focus:border-[#1B365D] dark:focus:border-[#3B82F6]"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1.5">
            {dict.categoryLbl}
          </label>
          <select
            value={cat}
            onChange={(e) => setCat(e.target.value as CourseCategory)}
            className="w-full px-3 py-2 rounded-md bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-900 dark:text-slate-100 focus:outline-none focus:border-[#1B365D] dark:focus:border-[#3B82F6]"
          >
            <option value="university">{dict.catUniversity}</option>
            <option value="college">{dict.catCollege}</option>
            <option value="major">{dict.catMajor}</option>
            <option value="elective">{dict.catElective}</option>
          </select>
        </div>
      </div>

      <div>
        <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1.5">
          {dict.prereqInputLbl}
        </label>
        <input
          type="text"
          value={prereqsText}
          onChange={(e) => setPrereqsText(e.target.value)}
          placeholder="CS 101, MATH 101"
          className="w-full px-3 py-2 rounded-md bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-slate-100 focus:outline-none focus:border-[#1B365D] dark:focus:border-[#3B82F6]"
        />
      </div>

      <div>
        <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1.5">
          {dict.termLbl}
        </label>
        <input
          type="text"
          value={term}
          onChange={(e) => setTerm(e.target.value)}
          className="w-full px-3 py-2 rounded-md bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-slate-100 focus:outline-none focus:border-[#1B365D] dark:focus:border-[#3B82F6]"
        />
      </div>

      <div className="flex justify-end gap-2 pt-3 border-t border-slate-200 dark:border-slate-800">
        <button
          type="button"
          onClick={onClose}
          className="px-4 py-2 rounded-md bg-slate-100 dark:bg-slate-800 hover:bg-slate-200/70 dark:hover:bg-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-300"
        >
          {dict.cancel}
        </button>
        <button
          type="button"
          onClick={handleSubmit}
          disabled={!code.trim() || !name.trim()}
          className="px-5 py-2 rounded-md bg-[#1B365D] hover:bg-[#132847] dark:bg-[#2563EB] dark:hover:bg-[#3B82F6] disabled:opacity-50 text-white text-xs font-semibold"
        >
          {dict.saveChanges}
        </button>
      </div>
    </ModalShell>
  );
}

export interface CompletedGradeSavePayload {
  mode: 'grade' | 'P' | 'NP' | 'W';
  finalScore: number | null;
  finalLetter: string;
  finalPoints: number | null;
  term: string;
}

/* 3. Edit Completed Course Modal — Supports All 9 Scales + Universal P / NP / W */
export function EditCompletedModal({
  item,
  scale,
  lang,
  dict,
  onClose,
  onSave,
}: {
  item: CompletedArchiveItem | null;
  scale: GradingScale;
  lang: Language;
  dict: LocaleDict;
  onClose: () => void;
  onSave: (code: string, payload: CompletedGradeSavePayload) => void;
}) {
  const numericMode = isNumericScale(scale);
  const bounds = getScaleBounds(scale);
  const letterOptions = getLetterGradeOptions(scale);

  const initialMode = (): 'grade' | 'P' | 'NP' | 'W' => {
    const raw = String(item?.finalLetter || '').trim().toUpperCase();
    if (raw === 'P' || raw === 'PASS') return 'P';
    if (raw === 'NP' || raw === 'NO PASS') return 'NP';
    if (raw === 'W' || raw === 'WITHDRAWN') return 'W';
    return 'grade';
  };

  const initialLetter = (): string => {
    const raw = String(item?.finalLetter || '').trim().toUpperCase();
    const match = letterOptions.find((o) => o.letter.toUpperCase() === raw);
    if (match) return match.letter;
    if (typeof item?.finalScore === 'number') {
      return getGradeInfo(item.finalScore, scale).letter;
    }
    return letterOptions[0]?.letter || 'A';
  };

  const initialNumericValue = (): number => {
    if (
      typeof item?.finalPoints === 'number' &&
      (!item.gradeScale || item.gradeScale === scale) &&
      item.finalPoints >= bounds.min &&
      item.finalPoints <= bounds.max
    ) {
      return item.finalPoints;
    }
    if (typeof item?.finalScore === 'number') {
      return getGradeInfo(item.finalScore, scale).points;
    }
    if (scale === 'german') return 2.0;
    if (scale === 'twenty') return 14;
    if (scale === 'ten') return 8;
    return 85;
  };

  const [mode, setMode] = useState<'grade' | 'P' | 'NP' | 'W'>(initialMode);
  const [selectedLetter, setSelectedLetter] = useState<string>(initialLetter);
  const [numericVal, setNumericVal] = useState<number>(initialNumericValue);
  const [term, setTerm] = useState(item?.term || '');

  if (!item) return null;

  const liveNumericInfo = getGradeInfoFromNumericValue(numericVal, scale);
  const liveClassif = getScaleClassification(liveNumericInfo.points, scale, lang, true);
  const selectedLetterOpt =
    letterOptions.find((o) => o.letter === selectedLetter) || letterOptions[0];

  const handleSave = () => {
    const cleanTerm = term.trim();
    if (mode === 'P' || mode === 'NP' || mode === 'W') {
      onSave(item.code, {
        mode,
        finalScore: null,
        finalLetter: mode,
        finalPoints: null,
        term: cleanTerm,
      });
      onClose();
      return;
    }

    if (numericMode) {
      const clamped = Math.min(bounds.max, Math.max(bounds.min, Number(numericVal) || bounds.min));
      const info = getGradeInfoFromNumericValue(clamped, scale);
      onSave(item.code, {
        mode: 'grade',
        finalScore: numericValueToApproxPct(clamped, scale),
        finalLetter: info.letter,
        finalPoints: info.points,
        term: cleanTerm,
      });
      onClose();
      return;
    }

    const opt = selectedLetterOpt || letterOptions[0];
    onSave(item.code, {
      mode: 'grade',
      finalScore: opt.minPct > 0 ? Math.min(100, opt.minPct + 2) : 50,
      finalLetter: opt.letter,
      finalPoints: opt.points,
      term: cleanTerm,
    });
    onClose();
  };

  const modeButtons: { id: 'grade' | 'P' | 'NP' | 'W'; label: string }[] = [
    { id: 'grade', label: dict.gradingModeGraded },
    { id: 'P', label: 'P' },
    { id: 'NP', label: 'NP' },
    { id: 'W', label: 'W' },
  ];

  return (
    <ModalShell
      open={Boolean(item)}
      title={`${dict.editLabel} · ${item.code}`}
      subtitle={item.name}
      onClose={onClose}
    >
      <div className="space-y-4">
        {/* Universal Grading Mode Selector (Graded | P | NP | W) */}
        <div>
          <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1.5">
            {dict.gradeModeLbl}
          </label>
          <div className="grid grid-cols-4 gap-1.5">
            {modeButtons.map((btn) => (
              <button
                key={btn.id}
                type="button"
                onClick={() => setMode(btn.id)}
                className={`py-2 px-2 rounded-md text-xs font-bold border transition-colors ${
                  mode === btn.id
                    ? btn.id === 'P'
                      ? 'bg-emerald-700 dark:bg-emerald-600 text-white border-emerald-700 dark:border-emerald-600'
                      : btn.id === 'NP' || btn.id === 'W'
                        ? 'bg-red-700 dark:bg-red-600 text-white border-red-700 dark:border-red-600'
                        : 'bg-[#1B365D] dark:bg-[#2563EB] text-white border-[#1B365D] dark:border-[#2563EB]'
                    : 'bg-slate-50 dark:bg-slate-900 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800'
                }`}
              >
                {btn.label}
              </button>
            ))}
          </div>
          {mode === 'P' && (
            <p className="mt-1.5 text-[11px] font-medium text-emerald-700 dark:text-emerald-400">
              {dict.passCreditOnlyHint}
            </p>
          )}
          {(mode === 'NP' || mode === 'W') && (
            <p className="mt-1.5 text-[11px] font-medium text-red-700 dark:text-red-400">
              {dict.noCreditHint}
            </p>
          )}
        </div>

        {/* Dynamic Grade Input (Letter dropdown OR validated numeric field) */}
        {mode === 'grade' && (
          <div className="space-y-2">
            <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400">
              {dict.directGradeLbl}{' '}
              {numericMode && (
                <span className="font-mono text-slate-400">
                  ({bounds.min} – {bounds.max}
                  {bounds.unitSuffix})
                </span>
              )}
            </label>

            {numericMode ? (
              <div className="space-y-2">
                <div className="flex items-center gap-3">
                  <FreeNumberInput
                    value={numericVal}
                    min={bounds.min}
                    max={bounds.max}
                    onChange={setNumericVal}
                    className="flex-1 px-3 py-2 rounded-md bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-base font-extrabold font-mono text-slate-900 dark:text-slate-100 focus:outline-none focus:border-[#1B365D] dark:focus:border-[#3B82F6]"
                  />
                  {liveClassif && (
                    <span
                      className={`px-3 py-2 rounded-md bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs font-bold shrink-0 ${liveClassif.colorClass}`}
                    >
                      {liveClassif.label}
                    </span>
                  )}
                </div>
                {isReverseScale(scale) && (
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">
                    {dict.germanLowerBetterHint}
                  </p>
                )}
              </div>
            ) : (
              <select
                value={selectedLetter}
                onChange={(e) => setSelectedLetter(e.target.value)}
                className="w-full px-3 py-2.5 rounded-md bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm font-bold font-mono text-slate-900 dark:text-slate-100 focus:outline-none focus:border-[#1B365D] dark:focus:border-[#3B82F6]"
              >
                {letterOptions.map((opt) => (
                  <option key={opt.letter} value={opt.letter}>
                    {opt.letter} — {opt.points.toFixed(2)} / {bounds.max.toFixed(2)}
                  </option>
                ))}
              </select>
            )}
          </div>
        )}

        <div>
          <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1.5">
            {dict.termLbl}
          </label>
          <input
            type="text"
            value={term}
            onChange={(e) => setTerm(e.target.value)}
            className="w-full px-3 py-2 rounded-md bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-slate-100 focus:outline-none focus:border-[#1B365D] dark:focus:border-[#3B82F6]"
          />
        </div>
      </div>

      <div className="flex justify-end gap-2 pt-3 border-t border-slate-200 dark:border-slate-800">
        <button
          type="button"
          onClick={onClose}
          className="px-4 py-2 rounded-md bg-slate-100 dark:bg-slate-800 hover:bg-slate-200/70 dark:hover:bg-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-300"
        >
          {dict.cancel}
        </button>
        <button
          type="button"
          onClick={handleSave}
          className="px-5 py-2 rounded-md bg-[#1B365D] hover:bg-[#132847] dark:bg-[#2563EB] dark:hover:bg-[#3B82F6] text-white text-xs font-semibold"
        >
          {dict.saveChanges}
        </button>
      </div>
    </ModalShell>
  );
}

/* 4. Bulk Text Import Modal */
export function BulkImportModal({
  open,
  dict,
  onClose,
  onImport,
}: {
  open: boolean;
  dict: LocaleDict;
  onClose: () => void;
  onImport: (courses: PlanCourse[]) => void;
}) {
  const [raw, setRaw] = useState('');
  const parsed = raw.trim() ? parseCurriculumText(raw) : [];

  return (
    <ModalShell
      open={open}
      title={dict.bulkImport}
      icon={<FileSpreadsheet className="w-4 h-4" />}
      maxWidth="max-w-xl"
      onClose={onClose}
    >
      <textarea
        rows={7}
        value={raw}
        onChange={(e) => setRaw(e.target.value)}
        placeholder={'CS 101 | Intro to Computer Science | 3\nMATH 101 | Calculus I | 3\nPHYS 102 | Physics | 4'}
        className="w-full p-3.5 rounded-md bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs font-mono text-slate-900 dark:text-slate-100 focus:outline-none focus:border-[#1B365D] dark:focus:border-[#3B82F6]"
      />
      <div className="flex items-center justify-between pt-2 border-t border-slate-200 dark:border-slate-800 text-xs text-slate-500 dark:text-slate-400">
        <span className="font-mono font-semibold tabular-nums">
          {parsed.length} {dict.coursesWord}
        </span>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-md bg-slate-100 dark:bg-slate-800 hover:bg-slate-200/70 dark:hover:bg-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-300"
          >
            {dict.cancel}
          </button>
          <button
            type="button"
            disabled={parsed.length === 0}
            onClick={() => {
              onImport(parsed);
              setRaw('');
              onClose();
            }}
            className="px-5 py-2 rounded-md bg-[#1B365D] hover:bg-[#132847] dark:bg-[#2563EB] dark:hover:bg-[#3B82F6] disabled:opacity-50 text-white text-xs font-semibold"
          >
            {dict.saveChanges}
          </button>
        </div>
      </div>
    </ModalShell>
  );
}

export type SettingsTab = 'identity' | 'features' | 'data';

/* 4b. Dedicated University Identity & Logo Modal (triggered from brand logo) */
export function UniversityIdentityModal({
  open,
  config,
  dict,
  onClose,
  onSave,
}: {
  open: boolean;
  config: UniversityConfig;
  dict: LocaleDict;
  onClose: () => void;
  onSave: (
    patch: Pick<
      UniversityConfig,
      'universityName' | 'universityDomain' | 'universityLogo' | 'collegeName' | 'majorName'
    >
  ) => void;
}) {
  const [draft, setDraft] = useState<UniversityConfig>(config);
  const [fetchingLogo, setFetchingLogo] = useState(false);
  const [logoStatus, setLogoStatus] = useState<'idle' | 'found' | 'not_found'>('idle');

  // Auto-resolve university logo automatically when typing any university name
  useEffect(() => {
    if (!open) return;
    const name = draft.universityName.trim();
    if (name.length < 3) return;
    if (draft.universityLogo.startsWith('data:image/')) return;
    const known = findKnownUniversityDomain(name);
    if (known) return; // already handled instantaneously on change

    let cancelled = false;
    const timer = window.setTimeout(async () => {
      setFetchingLogo(true);
      try {
        const resolved = await resolveUniversityLogo(name, draft.universityDomain);
        if (!cancelled && resolved) {
          setDraft((prev) => {
            if (prev.universityName.trim() !== name || prev.universityLogo.startsWith('data:image/')) {
              return prev;
            }
            return {
              ...prev,
              universityDomain: resolved.domain || prev.universityDomain,
              universityLogo: resolved.logoUrl,
            };
          });
          setLogoStatus('found');
        }
      } finally {
        if (!cancelled) setFetchingLogo(false);
      }
    }, 650);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [open, draft.universityName, draft.universityDomain, draft.universityLogo]);

  const handleUniversityNameChange = (val: string) => {
    const knownDomain = findKnownUniversityDomain(val);
    const hasManualUploadedLogo = draft.universityLogo.startsWith('data:image/');
    if (knownDomain && !hasManualUploadedLogo) {
      setDraft({
        ...draft,
        universityName: val,
        universityDomain: knownDomain,
        universityLogo: getFaviconLogoUrl(knownDomain),
      });
      setLogoStatus('found');
    } else if (!hasManualUploadedLogo) {
      setDraft({ ...draft, universityName: val, universityLogo: '', universityDomain: '' });
      setLogoStatus('idle');
    } else {
      setDraft({ ...draft, universityName: val });
      setLogoStatus('idle');
    }
  };

  const handleDomainChange = (val: string) => {
    const cleaned = cleanDomainInput(val);
    if (cleaned) {
      setDraft({
        ...draft,
        universityDomain: val,
        universityLogo: getFaviconLogoUrl(cleaned),
      });
      setLogoStatus('found');
    } else {
      setDraft({ ...draft, universityDomain: val });
    }
  };

  const handleAutoFetchLogo = async () => {
    if (!draft.universityName.trim() && !draft.universityDomain.trim()) return;
    setFetchingLogo(true);
    setLogoStatus('idle');
    try {
      const resolved = await resolveUniversityLogo(draft.universityName, draft.universityDomain);
      if (resolved) {
        setDraft((prev) => ({
          ...prev,
          universityDomain: resolved.domain || prev.universityDomain,
          universityLogo: resolved.logoUrl,
        }));
        setLogoStatus('found');
      } else {
        setLogoStatus('not_found');
      }
    } finally {
      setFetchingLogo(false);
    }
  };

  const handleLogoFileUpload = async (file: File | undefined) => {
    if (!file) return;
    try {
      const dataUrl = await resizeLogoFileToDataUrl(file);
      setDraft((prev) => ({ ...prev, universityLogo: dataUrl }));
      setLogoStatus('found');
    } catch {
      setLogoStatus('not_found');
    }
  };

  return (
    <ModalShell
      open={open}
      title={dict.universityIdentityTitle}
      subtitle={dict.universityIdentitySub}
      icon={<Building2 className="w-4 h-4" />}
      maxWidth="max-w-lg"
      onClose={onClose}
    >
      {/* University Logo Preview & Actions */}
      <div className="p-4 rounded-md bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center gap-4">
        <UniversityLogoBadge config={draft} size="lg" />
        <div className="flex-1 min-w-0 space-y-2">
          <div>
            <p className="text-xs font-bold text-slate-900 dark:text-slate-100">
              {dict.universityLogoLbl}
            </p>
            {logoStatus === 'found' && (
              <p className="text-[11px] font-semibold text-emerald-700 dark:text-emerald-400 mt-0.5">
                {dict.logoAutoDetected}
              </p>
            )}
            {logoStatus === 'not_found' && (
              <p className="text-[11px] font-medium text-amber-700 dark:text-amber-400 mt-0.5">
                {dict.logoNotFound}
              </p>
            )}
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={fetchingLogo || (!draft.universityName.trim() && !draft.universityDomain.trim())}
              onClick={() => void handleAutoFetchLogo()}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-[#1B365D] hover:bg-[#132847] dark:bg-[#2563EB] dark:hover:bg-[#3B82F6] disabled:opacity-45 text-white text-[11px] font-semibold transition-colors"
            >
              {fetchingLogo ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Search className="w-3.5 h-3.5" />
              )}
              <span>{dict.fetchLogoBtn}</span>
            </button>

            <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-700 text-[11px] font-semibold text-slate-800 dark:text-slate-200 cursor-pointer hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors">
              <ImagePlus className="w-3.5 h-3.5" />
              <span>{dict.uploadLogoBtn}</span>
              <input
                type="file"
                accept="image/png,image/jpeg,image/webp"
                className="hidden"
                onChange={(e) => {
                  void handleLogoFileUpload(e.target.files?.[0]);
                  e.target.value = '';
                }}
              />
            </label>

            {draft.universityLogo && (
              <button
                type="button"
                onClick={() => {
                  setDraft({ ...draft, universityLogo: '', universityDomain: '' });
                  setLogoStatus('idle');
                }}
                className="px-2.5 py-1.5 rounded-md text-[11px] font-semibold text-red-700 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/40 transition-colors"
              >
                {dict.removeLogoBtn}
              </button>
            )}
          </div>
        </div>
      </div>

      {/* University, College, Major & Domain Fields */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
        <div className="sm:col-span-2">
          <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1.5">
            {dict.universityNameLbl}
          </label>
          <input
            type="text"
            value={draft.universityName}
            onChange={(e) => handleUniversityNameChange(e.target.value)}
            placeholder="جامعة لوسيل / Qatar University / جامعة الملك سعود / MIT"
            className="w-full px-3 py-2 rounded-md bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-900 dark:text-slate-100 focus:outline-none focus:border-[#1B365D] dark:focus:border-[#3B82F6]"
          />
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1.5">
            {dict.collegeNameLbl}
          </label>
          <input
            type="text"
            value={draft.collegeName}
            onChange={(e) => setDraft({ ...draft, collegeName: e.target.value })}
            className="w-full px-3 py-2 rounded-md bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-slate-100 focus:outline-none focus:border-[#1B365D] dark:focus:border-[#3B82F6]"
          />
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1.5">
            {dict.majorNameLbl}
          </label>
          <input
            type="text"
            value={draft.majorName}
            onChange={(e) => setDraft({ ...draft, majorName: e.target.value })}
            className="w-full px-3 py-2 rounded-md bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-slate-100 focus:outline-none focus:border-[#1B365D] dark:focus:border-[#3B82F6]"
          />
        </div>

        <div className="sm:col-span-2">
          <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1.5">
            {dict.universityDomainLbl}
          </label>
          <div className="relative">
            <Globe className="w-3.5 h-3.5 text-slate-400 absolute top-1/2 -translate-y-1/2 start-3" />
            <input
              type="text"
              dir="ltr"
              value={draft.universityDomain}
              onChange={(e) => handleDomainChange(e.target.value)}
              placeholder="lu.edu.qa / qu.edu.qa / ksu.edu.sa"
              className="w-full ps-9 pe-3 py-2 rounded-md bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs font-mono text-slate-900 dark:text-slate-100 focus:outline-none focus:border-[#1B365D] dark:focus:border-[#3B82F6]"
            />
          </div>
        </div>
      </div>

      {/* Save Row */}
      <div className="flex justify-end gap-2 pt-3 border-t border-slate-200 dark:border-slate-800">
        <button
          type="button"
          onClick={onClose}
          className="px-4 py-2 rounded-md bg-slate-100 dark:bg-slate-800 hover:bg-slate-200/70 dark:hover:bg-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-300"
        >
          {dict.cancel}
        </button>
        <button
          type="button"
          onClick={() => {
            onSave({
              universityName: draft.universityName.trim(),
              universityDomain: draft.universityDomain.trim(),
              universityLogo: draft.universityLogo,
              collegeName: draft.collegeName.trim(),
              majorName: draft.majorName.trim(),
            });
            onClose();
          }}
          className="px-5 py-2 rounded-md bg-[#1B365D] hover:bg-[#132847] dark:bg-[#2563EB] dark:hover:bg-[#3B82F6] text-white text-xs font-semibold"
        >
          {dict.saveChanges}
        </button>
      </div>
    </ModalShell>
  );
}

/* 5. Organized 3-Tab Settings Modal — Academic System, Features & Policy, Data & Backup */
export function SettingsModal({
  open,
  initialTab = 'identity',
  config,
  uploadedCount,
  planCount,
  lastBackupAt,
  dict,
  onClose,
  onSave,
  onExportJson,
  onImportJson,
  onExportCsv,
  onDeleteAllFilesAndPlan,
  onFullReset,
}: {
  open: boolean;
  initialTab?: SettingsTab;
  config: UniversityConfig;
  uploadedCount: number;
  planCount: number;
  lastBackupAt: string | null;
  dict: LocaleDict;
  onClose: () => void;
  onSave: (next: UniversityConfig) => void;
  onExportJson: () => void;
  onImportJson: (file: File) => void;
  onExportCsv: () => void;
  onDeleteAllFilesAndPlan: () => void;
  onFullReset: () => void;
}) {
  const [tab, setTab] = useState<SettingsTab>(initialTab);
  const [draft, setDraft] = useState<UniversityConfig>(config);

  const handleDegreeLevelChange = (level: DegreeLevel) => {
    setDraft((prev) => ({
      ...prev,
      degreeLevel: level,
      internshipEnabled: level === 'bachelor' ? true : false,
      internshipCh: level === 'bachelor' ? (prev.internshipCh > 0 ? prev.internshipCh : 75) : prev.internshipCh,
    }));
  };

  const safeAttFloor = Math.max(0, 100 - (Number(draft.absenceLimit) || 0));

  const tabs: { id: SettingsTab; label: string }[] = [
    { id: 'identity', label: dict.settingsTabIdentity },
    { id: 'features', label: dict.settingsTabFeatures },
    { id: 'data', label: dict.settingsTabData },
  ];

  return (
    <ModalShell
      open={open}
      title={dict.settingsTitle}
      subtitle={dict.settingsSub}
      icon={<Settings className="w-4 h-4" />}
      maxWidth="max-w-xl"
      onClose={onClose}
    >
      {/* 3-Tab Segmented Control */}
      <div className="grid grid-cols-3 gap-1 p-1 rounded-md bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
        {tabs.map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id)}
            className={`py-2 px-2 rounded-sm text-xs font-semibold transition-all truncate ${
              tab === t.id
                ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 shadow-xs'
                : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* TAB 1: Academic System Only (Degree Level, Total Graduation Credits, Grading Scale) */}
      {tab === 'identity' && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1.5">
                {dict.degreeLevelLbl}
              </label>
              <select
                value={draft.degreeLevel}
                onChange={(e) => handleDegreeLevelChange(e.target.value as DegreeLevel)}
                className="w-full px-3 py-2 rounded-md bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-900 dark:text-slate-100 focus:outline-none focus:border-[#1B365D] dark:focus:border-[#3B82F6]"
              >
                <option value="bachelor">{dict.degreeBachelor}</option>
                <option value="master">{dict.degreeMaster}</option>
                <option value="diploma">{dict.degreeDiploma}</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1.5">
                {dict.totalChLbl}
              </label>
              <FreeNumberInput
                value={draft.totalCh}
                min={1}
                max={400}
                onChange={(v) => setDraft({ ...draft, totalCh: Math.round(v) })}
                className="w-full px-3 py-2 rounded-md bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs font-bold font-mono text-slate-900 dark:text-slate-100 focus:outline-none focus:border-[#1B365D] dark:focus:border-[#3B82F6]"
              />
            </div>

            <div className="sm:col-span-2 space-y-2">
              <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400">
                {dict.gradingScaleLbl}
              </label>
              <select
                value={draft.scale}
                onChange={(e) => setDraft({ ...draft, scale: e.target.value as GradingScale })}
                className="w-full px-3 py-2.5 rounded-md bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-900 dark:text-slate-100 focus:outline-none focus:border-[#1B365D] dark:focus:border-[#3B82F6]"
              >
                <optgroup label={dict.scaleGroupPoints}>
                  <option value="standard">{dict.scaleStandard}</option>
                  <option value="minus">{dict.scaleMinus}</option>
                  <option value="five">{dict.scaleFive}</option>
                  <option value="four_three">{dict.scaleFourThree}</option>
                </optgroup>
                <optgroup label={dict.scaleGroupNumeric}>
                  <option value="percentage">{dict.scalePercentage}</option>
                  <option value="twenty">{dict.scaleTwenty}</option>
                  <option value="ten">{dict.scaleTen}</option>
                  <option value="uk">{dict.scaleUk}</option>
                  <option value="german">{dict.scaleGerman}</option>
                </optgroup>
              </select>

              {(() => {
                const sb = getScaleBounds(draft.scale);
                return (
                  <div className="px-3 py-2 rounded-md bg-slate-50/80 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-600 dark:text-slate-400">
                    <span className="font-mono tabular-nums">
                      {sb.min} – {sb.max}
                      {sb.unitSuffix} · {dict.scalePassHint}:{' '}
                      <strong className="text-slate-900 dark:text-slate-100">
                        {isReverseScale(draft.scale) ? '≤ ' : '≥ '}
                        {formatGpaValue(sb.passThreshold, draft.scale)}
                      </strong>
                    </span>
                    <span className="font-mono text-[10px] text-slate-500">
                      P / NP / W ✓
                    </span>
                  </div>
                );
              })()}
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: Optional Features (Explicit On/Off Toggles) & Attendance Policy */}
      {tab === 'features' && (
        <div className="space-y-4">
          {/* Explicit On/Off Toggle for Field Internship Tracker */}
          <div className="p-4 rounded-md bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800 space-y-3">
            <div className="flex items-center justify-between gap-4">
              <div className="min-w-0">
                <p className="text-xs font-bold text-slate-900 dark:text-slate-100">
                  {dict.internshipToggleLbl}
                </p>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                  {dict.internshipToggleSub}
                </p>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={draft.internshipEnabled}
                onClick={() =>
                  setDraft((prev) => ({
                    ...prev,
                    internshipEnabled: !prev.internshipEnabled,
                    internshipCh:
                      !prev.internshipEnabled && prev.internshipCh <= 0 ? 75 : prev.internshipCh,
                  }))
                }
                className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-sm transition-colors ${
                  draft.internshipEnabled
                    ? 'bg-emerald-700 dark:bg-emerald-600'
                    : 'bg-slate-300 dark:bg-slate-700'
                }`}
              >
                <span
                  className={`inline-block h-4 w-4 rounded-xs bg-white shadow-xs transition-transform ${
                    draft.internshipEnabled ? 'translate-x-6 rtl:-translate-x-6' : 'translate-x-1 rtl:-translate-x-1'
                  }`}
                />
              </button>
            </div>

            {draft.internshipEnabled && (
              <div className="pt-3 border-t border-slate-200 dark:border-slate-800">
                <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1.5">
                  {dict.internshipChLbl}
                </label>
                <FreeNumberInput
                  value={draft.internshipCh || 75}
                  min={1}
                  max={400}
                  onChange={(v) => setDraft({ ...draft, internshipCh: Math.max(1, Math.round(v)) })}
                  className="w-full px-3 py-2 rounded-md bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-700 text-xs font-bold font-mono text-slate-900 dark:text-slate-100 focus:outline-none focus:border-[#1B365D] dark:focus:border-[#3B82F6]"
                />
              </div>
            )}
          </div>

          {/* Attendance Deprivation Policy */}
          <div className="p-4 rounded-md bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800 space-y-2">
            <label className="block text-xs font-bold text-slate-900 dark:text-slate-100">
              {dict.absenceLimitLbl}
            </label>
            <FreeNumberInput
              value={draft.absenceLimit}
              min={0}
              max={100}
              onChange={(v) => setDraft({ ...draft, absenceLimit: Math.round(v) })}
              className="w-full px-3 py-2 rounded-md bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-700 text-xs font-bold font-mono text-slate-900 dark:text-slate-100 focus:outline-none focus:border-[#1B365D] dark:focus:border-[#3B82F6]"
            />
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              {dict.attendanceFloorPrefix}:{' '}
              <span className="font-mono font-bold text-slate-900 dark:text-slate-100">
                {safeAttFloor}%
              </span>
            </p>
          </div>
        </div>
      )}

      {/* TAB 3: Backup, Export & Full Deletion (Local + Cloud) */}
      {tab === 'data' && (
        <div className="space-y-4">
          {/* Backup & Export */}
          <div className="p-4 rounded-md bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800 space-y-3">
            <div>
              <h4 className="text-xs font-bold text-slate-900 dark:text-slate-100">
                {dict.backupTitle}
              </h4>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                {lastBackupAt
                  ? `${dict.lastBackupPrefix}: ${new Date(lastBackupAt).toLocaleString()}`
                  : dict.noBackupYet}
              </p>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <button
                type="button"
                onClick={onExportJson}
                className="py-2.5 px-3 rounded-md bg-[#1B365D] hover:bg-[#132847] dark:bg-[#2563EB] dark:hover:bg-[#3B82F6] text-white text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors"
              >
                <Download className="w-3.5 h-3.5 shrink-0" />
                <span className="truncate">{dict.exportJson}</span>
              </button>
              <label className="py-2.5 px-3 rounded-md bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-800 dark:text-slate-200 flex items-center justify-center gap-1.5 cursor-pointer hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors">
                <Upload className="w-3.5 h-3.5 shrink-0" />
                <span className="truncate">{dict.importJson}</span>
                <input
                  type="file"
                  accept=".json"
                  className="hidden"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) {
                      onImportJson(f);
                      onClose();
                    }
                    e.target.value = '';
                  }}
                />
              </label>
            </div>
            <button
              type="button"
              onClick={onExportCsv}
              className="w-full py-2 px-3 rounded-md bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-800 dark:text-slate-200 flex items-center justify-center gap-1.5 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
            >
              <FileSpreadsheet className="w-3.5 h-3.5 shrink-0" />
              <span>{dict.exportCsv}</span>
            </button>
          </div>

          {/* Danger Zone: Delete Uploaded Files & Plan / Full Factory Reset */}
          <div className="p-4 rounded-md bg-red-50/70 dark:bg-red-950/25 border border-red-200 dark:border-red-900/50 space-y-3">
            <div>
              <h4 className="text-xs font-bold text-red-700 dark:text-red-400">
                {dict.dangerZoneTitle}
              </h4>
              <p className="text-[11px] text-slate-600 dark:text-slate-400 mt-0.5">
                {dict.dangerZoneSub}
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <button
                type="button"
                disabled={uploadedCount === 0 && planCount === 0}
                onClick={() => {
                  onClose();
                  onDeleteAllFilesAndPlan();
                }}
                className="py-2.5 px-3.5 rounded-md bg-white dark:bg-[#111827] hover:bg-red-50 dark:hover:bg-red-950/50 border border-red-200 dark:border-red-900/50 disabled:opacity-40 text-red-700 dark:text-red-400 text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors"
              >
                <Trash2 className="w-3.5 h-3.5 shrink-0" />
                <span className="truncate">{dict.deleteAllFilesPlanBtn}</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  onClose();
                  onFullReset();
                }}
                className="py-2.5 px-3.5 rounded-md bg-red-700 hover:bg-red-800 text-white text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors"
              >
                <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                <span className="truncate">{dict.fullResetBtn}</span>
              </button>
            </div>
          </div>

          {/* Privacy Policy Link */}
          <div className="pt-1 flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <a
              href="./privacy.html"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 font-semibold text-[#1E40AF] dark:text-[#60A5FA] hover:underline"
            >
              <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
              <span>سياسة الخصوصية · Privacy Policy</span>
            </a>
          </div>
        </div>
      )}

      {/* Save Settings Row (shown on Identity & Features tabs) */}
      {tab !== 'data' && (
        <div className="flex justify-end gap-2 pt-3 border-t border-slate-200 dark:border-slate-800">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-md bg-slate-100 dark:bg-slate-800 hover:bg-slate-200/70 dark:hover:bg-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-300"
          >
            {dict.cancel}
          </button>
          <button
            type="button"
            onClick={() => {
              onSave(draft);
              onClose();
            }}
            className="px-5 py-2 rounded-md bg-[#1B365D] hover:bg-[#132847] dark:bg-[#2563EB] dark:hover:bg-[#3B82F6] text-white text-xs font-semibold"
          >
            {dict.saveChanges}
          </button>
        </div>
      )}
    </ModalShell>
  );
}

/* 6. Universal Curriculum Library & PDF/CSV Upload Modal */
export function CurriculumModal({
  open,
  profiles,
  activeId,
  dict,
  onClose,
  onActivateProfile,
  onStartBlank,
  onSaveUploadedProfile,
  onDeleteProfile,
}: {
  open: boolean;
  profiles: CurriculumProfile[];
  activeId: string;
  dict: LocaleDict;
  onClose: () => void;
  onActivateProfile: (profile: CurriculumProfile) => void;
  onStartBlank: () => void;
  onSaveUploadedProfile: (profile: CurriculumProfile) => void;
  onDeleteProfile: (id: string) => void;
}) {
  const [university, setUniversity] = useState('');
  const [college, setCollege] = useState('');
  const [major, setMajor] = useState('');
  const [parsedCourses, setParsedCourses] = useState<PlanCourse[]>([]);
  const [sourceFile, setSourceFile] = useState('');
  const [parsing, setParsing] = useState(false);
  const [usedAi, setUsedAi] = useState(false);
  const [extractError, setExtractError] = useState('');
  const [planSummary, setPlanSummary] = useState<ExtractedPlanSummary | null>(null);

  const resetUpload = () => {
    setParsedCourses([]);
    setUniversity('');
    setCollege('');
    setMajor('');
    setSourceFile('');
    setUsedAi(false);
    setExtractError('');
    setPlanSummary(null);
  };

  const handleFile = async (file: File | undefined) => {
    if (!file) return;
    setParsing(true);
    setExtractError('');
    setSourceFile(file.name);
    setParsedCourses([]);
    setPlanSummary(null);
    setUsedAi(false);

    try {
      const result = await extractCurriculumSmart(file);
      if (result.university) setUniversity(result.university);
      if (result.college) setCollege(result.college);
      if (result.major) setMajor(result.major);
      setUsedAi(result.usedAi);
      setPlanSummary(result.summary);
      setParsedCourses(result.courses);

      if (result.courses.length === 0) {
        setExtractError(
          'تم رفع الملف ولكن لم يتم التعرف على مقررات تلقائياً (قد يكون الملف صورة ممسوحة ضوئياً أو فارغاً). يمكنك تجربة ملف PDF نصي أو CSV أو إدخال المواد يدوياً.'
        );
      }
    } catch {
      setExtractError(
        'تعذر قراءة هذا الملف. تأكد أنه بصيغة PDF أو صورة واضحة أو CSV/TXT وحاول مجدداً.'
      );
    } finally {
      setParsing(false);
    }
  };

  const confirmUpload = () => {
    if (parsedCourses.length === 0) return;
    const profile: CurriculumProfile = {
      id: `custom_${Date.now()}`,
      university: university.trim() || sourceFile,
      college: college.trim(),
      major: major.trim() || `${parsedCourses.length} ${dict.coursesWord}`,
      sourceFile,
      importedAt: new Date().toISOString(),
      courses: parsedCourses,
    };
    onSaveUploadedProfile(profile);
    resetUpload();
    onClose();
  };

  return (
    <ModalShell
      open={open}
      title={dict.templatesTitle}
      subtitle={dict.templatesSub}
      icon={<FolderOpen className="w-4 h-4" />}
      maxWidth="max-w-2xl"
      onClose={onClose}
    >
      {/* Upload Any University Curriculum File */}
      <div className="p-4 rounded-md bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-xs font-bold text-slate-900 dark:text-slate-100">
            {dict.uploadCurriculumLbl}
          </span>
          <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-[#1B365D] hover:bg-[#132847] dark:bg-[#2563EB] dark:hover:bg-[#3B82F6] text-white text-xs font-semibold cursor-pointer transition-colors">
            {parsing ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <Upload className="w-3.5 h-3.5" />
            )}
            <span>{parsing ? 'جاري التحليل...' : 'PDF / صورة / CSV / TXT'}</span>
            <input
              type="file"
              accept=".pdf,.png,.jpg,.jpeg,.webp,.csv,.txt"
              className="hidden"
              onChange={(e) => {
                void handleFile(e.target.files?.[0]);
                e.target.value = '';
              }}
            />
          </label>
        </div>

        {/* Always display uploaded file name clearly as soon as a file is uploaded */}
        {sourceFile && (
          <div className="px-3 py-2.5 rounded-md bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-700 flex items-center justify-between gap-2 text-xs">
            <div className="flex items-center gap-2 min-w-0">
              {parsing ? (
                <Loader2 className="w-4 h-4 text-[#1E40AF] dark:text-[#60A5FA] animate-spin shrink-0" />
              ) : (
                <FileCheck2 className="w-4 h-4 text-emerald-700 dark:text-emerald-400 shrink-0" />
              )}
              <div className="min-w-0">
                <p className="font-bold text-slate-900 dark:text-slate-100 truncate">
                  {parsing ? `جاري قراءة الملف: ${sourceFile}` : `تم رفع الملف: ${sourceFile}`}
                </p>
                {!parsing && parsedCourses.length > 0 && (
                  <p className="text-[11px] text-emerald-700 dark:text-emerald-400 font-semibold flex items-center gap-1 mt-0.5">
                    {usedAi && <Sparkles className="w-3 h-3 shrink-0" />}
                    <span>
                      تم استخراج {parsedCourses.length} {dict.coursesWord} بنجاح
                    </span>
                  </p>
                )}
              </div>
            </div>
            {!parsing && (
              <button
                type="button"
                onClick={resetUpload}
                className="p-1.5 rounded-md text-slate-400 hover:text-red-700 dark:hover:text-red-400 shrink-0"
                title={dict.discardFile}
                aria-label={dict.discardFile}
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        )}

        {extractError && (
          <div className="p-3 rounded-md bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-900/50 text-xs font-medium text-amber-800 dark:text-amber-400">
            {extractError}
          </div>
        )}

        {parsedCourses.length > 0 && (
          <div className="space-y-3 pt-3 border-t border-slate-200 dark:border-slate-800">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              <input
                type="text"
                value={university}
                onChange={(e) => setUniversity(e.target.value)}
                placeholder={dict.universityNameLbl}
                className="px-3 py-2 rounded-md bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-slate-100 focus:outline-none focus:border-[#1B365D] dark:focus:border-[#3B82F6]"
              />
              <input
                type="text"
                value={college}
                onChange={(e) => setCollege(e.target.value)}
                placeholder={dict.collegeNameLbl}
                className="px-3 py-2 rounded-md bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-slate-100 focus:outline-none focus:border-[#1B365D] dark:focus:border-[#3B82F6]"
              />
              <input
                type="text"
                value={major}
                onChange={(e) => setMajor(e.target.value)}
                placeholder={dict.majorNameLbl}
                className="px-3 py-2 rounded-md bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-slate-100 focus:outline-none focus:border-[#1B365D] dark:focus:border-[#3B82F6]"
              />
            </div>

            {/* Analytical Plan Summary from Multimodal Extraction */}
            {planSummary &&
              (planSummary.duration_and_load ||
                planSummary.credits_breakdown.length > 0 ||
                planSummary.structural_notes.length > 0) && (
                <div className="p-3 rounded-md bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 space-y-2 text-[11px]">
                  {planSummary.duration_and_load && (
                    <p className="font-bold text-slate-900 dark:text-slate-100">
                      {planSummary.duration_and_load}
                    </p>
                  )}
                  {planSummary.credits_breakdown.length > 0 && (
                    <p className="text-slate-600 dark:text-slate-400">
                      {planSummary.credits_breakdown.join(' · ')}
                    </p>
                  )}
                  {planSummary.structural_notes.length > 0 && (
                    <div className="pt-1.5 border-t border-slate-200 dark:border-slate-800 space-y-1">
                      {planSummary.structural_notes.map((note, idx) => (
                        <p key={idx} className="text-amber-700 dark:text-amber-400 font-medium">
                          • {note}
                        </p>
                      ))}
                    </div>
                  )}
                </div>
              )}

            {/* Interactive Extracted Courses Preview */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-[11px] font-bold text-slate-600 dark:text-slate-400">
                <span>{dict.extractedPreview}</span>
                <span className="font-mono text-emerald-700 dark:text-emerald-400">
                  ✓ {parsedCourses.length} {dict.coursesWord}
                </span>
              </div>
              <div className="max-h-48 overflow-y-auto rounded-md bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 divide-y divide-slate-200/80 dark:divide-slate-800">
                {parsedCourses.map((c, idx) => (
                  <div
                    key={c.code + idx}
                    className="px-3 py-2 flex items-center justify-between gap-2 text-xs"
                  >
                    <div className="min-w-0 flex items-center gap-2">
                      <span className="font-mono font-bold text-[#1E40AF] dark:text-[#60A5FA] shrink-0">
                        {c.code}
                      </span>
                      <span className="font-semibold text-slate-900 dark:text-slate-100 truncate">
                        {c.name}
                      </span>
                      <span className="font-mono text-[11px] text-slate-400 shrink-0">
                        ({c.ch} {dict.chShort})
                      </span>
                      {c.prereqs.length > 0 && (
                        <span className="font-mono text-[10px] text-amber-700 dark:text-amber-400 shrink-0">
                          [{c.prereqs.join(', ')}]
                        </span>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        setParsedCourses((prev) => prev.filter((_, i) => i !== idx))
                      }
                      className="p-1 rounded-sm text-slate-400 hover:text-red-700 dark:hover:text-red-400 shrink-0"
                      aria-label="Remove course"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2">
              <button
                type="button"
                onClick={resetUpload}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-md bg-red-50 dark:bg-red-950/40 hover:bg-red-100 dark:hover:bg-red-950/70 border border-red-200 dark:border-red-900/50 text-red-700 dark:text-red-400 text-xs font-semibold"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>{dict.discardFile}</span>
              </button>
              <button
                type="button"
                onClick={confirmUpload}
                className="px-4 py-2 rounded-md bg-emerald-700 hover:bg-emerald-800 dark:bg-emerald-600 dark:hover:bg-emerald-500 text-white text-xs font-semibold"
              >
                {dict.confirmActivateCurriculum}
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Start Blank Plan */}
      <button
        type="button"
        onClick={() => {
          onStartBlank();
          onClose();
        }}
        className="w-full p-3.5 rounded-md bg-slate-50 dark:bg-slate-900/60 hover:bg-slate-100 dark:hover:bg-slate-800 border border-dashed border-slate-300 dark:border-slate-700 flex items-center justify-center gap-2 text-xs font-semibold text-slate-800 dark:text-slate-200 transition-colors"
      >
        <FilePlus2 className="w-4 h-4 text-[#1B365D] dark:text-[#60A5FA]" />
        <span>{dict.startBlankPlan}</span>
      </button>

      {/* Saved User Profiles */}
      {profiles.length > 0 && (
        <div className="divide-y divide-slate-200 dark:divide-slate-800 rounded-md border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/40 overflow-hidden">
          {profiles.map((p) => {
            const isAct = p.id === activeId;
            return (
              <div
                key={p.id}
                className="p-3.5 flex items-center justify-between gap-3"
              >
                <div className="min-w-0">
                  <div className="text-xs font-bold text-slate-900 dark:text-slate-100 truncate">
                    {p.university} — {p.major}
                  </div>
                  <div className="text-[11px] font-mono text-slate-500 dark:text-slate-400 truncate mt-0.5">
                    {p.courses.length} {dict.coursesWord} · {p.sourceFile}
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  {isAct ? (
                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-900/50 text-emerald-700 dark:text-emerald-400 text-[11px] font-semibold">
                      <Check className="w-3 h-3" />
                      {dict.activeBadge}
                    </span>
                  ) : (
                    <button
                      type="button"
                      onClick={() => {
                        onActivateProfile(p);
                        onClose();
                      }}
                      className="px-3 py-1.5 rounded-md bg-[#1B365D] hover:bg-[#132847] dark:bg-[#2563EB] dark:hover:bg-[#3B82F6] text-white text-[11px] font-semibold"
                    >
                      {dict.activateBtn}
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => onDeleteProfile(p.id)}
                    title={dict.deleteFileAndCourses}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md bg-red-50 dark:bg-red-950/40 hover:bg-red-100 dark:hover:bg-red-950/70 border border-red-200 dark:border-red-900/50 text-red-700 dark:text-red-400 text-[11px] font-semibold"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span className="hidden sm:inline">{dict.deleteLabel}</span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Optional Starter Templates (General Business, CS, Lusail SCM) */}
      <div className="divide-y divide-slate-200 dark:divide-slate-800 rounded-md border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] overflow-hidden">
        {STARTER_TEMPLATES.map((tpl) => {
          const isAct = tpl.id === activeId;
          return (
            <div
              key={tpl.id}
              className="p-3.5 flex items-center justify-between gap-3"
            >
              <div className="min-w-0">
                <div className="text-xs font-bold text-slate-900 dark:text-slate-100 truncate">
                  {tpl.major}
                </div>
                <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate mt-0.5">
                  {tpl.university} · {tpl.courses.length} {dict.coursesWord}
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  onActivateProfile(tpl);
                  onClose();
                }}
                className={`shrink-0 px-3 py-1.5 rounded-md text-[11px] font-semibold border transition-colors ${
                  isAct
                    ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-200 dark:border-emerald-900/50 text-emerald-700 dark:text-emerald-400'
                    : 'bg-slate-50 dark:bg-slate-900 hover:bg-[#1B365D] dark:hover:bg-[#2563EB] hover:text-white border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-200'
                }`}
              >
                {isAct ? dict.activeBadge : dict.activateBtn}
              </button>
            </div>
          );
        })}
      </div>
    </ModalShell>
  );
}

/* 7. Backup & Data Management Modal */
export function BackupModal({
  open,
  lastBackupAt,
  dict,
  onClose,
  onExportJson,
  onImportJson,
  onExportCsv,
  onClearData,
}: {
  open: boolean;
  lastBackupAt: string | null;
  dict: LocaleDict;
  onClose: () => void;
  onExportJson: () => void;
  onImportJson: (file: File) => void;
  onExportCsv: () => void;
  onClearData: () => void;
}) {
  return (
    <ModalShell
      open={open}
      title={dict.backupTitle}
      subtitle={
        lastBackupAt
          ? `${dict.lastBackupPrefix}: ${new Date(lastBackupAt).toLocaleString()}`
          : dict.noBackupYet
      }
      icon={<FileCode2 className="w-4 h-4" />}
      onClose={onClose}
    >
      <div className="space-y-2.5">
        <button
          type="button"
          onClick={onExportJson}
          className="w-full py-2.5 px-4 rounded-md bg-[#1B365D] hover:bg-[#132847] dark:bg-[#2563EB] dark:hover:bg-[#3B82F6] text-white text-xs font-semibold flex items-center justify-center gap-2 transition-colors"
        >
          <Download className="w-4 h-4" />
          <span>{dict.exportJson}</span>
        </button>

        <label className="w-full py-2.5 px-4 rounded-md bg-slate-50 dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-800 dark:text-slate-200 flex items-center justify-center gap-2 cursor-pointer transition-colors">
          <Upload className="w-4 h-4" />
          <span>{dict.importJson}</span>
          <input
            type="file"
            accept=".json,application/json"
            className="hidden"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) onImportJson(f);
              e.target.value = '';
            }}
          />
        </label>

        <button
          type="button"
          onClick={onExportCsv}
          className="w-full py-2.5 px-4 rounded-md bg-slate-50 dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-800 dark:text-slate-200 flex items-center justify-center gap-2 transition-colors"
        >
          <FileSpreadsheet className="w-4 h-4" />
          <span>{dict.exportCsv}</span>
        </button>

        <div className="pt-3 mt-3 border-t border-slate-200 dark:border-slate-800">
          <button
            type="button"
            onClick={() => {
              onClose();
              onClearData();
            }}
            className="w-full py-2.5 px-4 rounded-md bg-red-50 dark:bg-red-950/40 hover:bg-red-100 dark:hover:bg-red-950/70 border border-red-200 dark:border-red-900/50 text-red-700 dark:text-red-400 text-xs font-semibold flex items-center justify-center gap-2 transition-colors"
          >
            <Trash2 className="w-4 h-4" />
            <span>{dict.clearLocalData}</span>
          </button>
        </div>
      </div>
    </ModalShell>
  );
}

/* 8. Confirm Dialog */
export function ConfirmDialog({
  dialog,
  cancelLabel,
  onClose,
}: {
  dialog: ConfirmModalState | null;
  cancelLabel: string;
  onClose: () => void;
}) {
  if (!dialog) return null;
  return (
    <ModalShell
      open={Boolean(dialog)}
      title={dialog.title}
      icon={<AlertTriangle className="w-4 h-4" />}
      maxWidth="max-w-sm"
      onClose={onClose}
    >
      <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
        {dialog.message}
      </p>
      <div className="flex justify-end gap-2 pt-3 border-t border-slate-200 dark:border-slate-800">
        <button
          type="button"
          onClick={onClose}
          className="px-4 py-2 rounded-md bg-slate-100 dark:bg-slate-800 hover:bg-slate-200/70 dark:hover:bg-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-300"
        >
          {cancelLabel}
        </button>
        <button
          type="button"
          onClick={() => {
            dialog.onConfirm();
            onClose();
          }}
          className={`px-4 py-2 rounded-md text-xs font-semibold text-white transition-colors ${
            dialog.destructive
              ? 'bg-red-700 hover:bg-red-800'
              : 'bg-[#1B365D] hover:bg-[#132847] dark:bg-[#2563EB] dark:hover:bg-[#3B82F6]'
          }`}
        >
          {dialog.confirmLabel}
        </button>
      </div>
    </ModalShell>
  );
}
