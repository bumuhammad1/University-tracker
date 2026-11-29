import { useEffect, useState, type ReactNode } from 'react';
import {
  AlertTriangle,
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
  PlanCourse,
  UniversityConfig,
} from '../types/academic';
import { parseCurriculumText } from '../utils/academicEngine';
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
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-md"
      onClick={onClose}
    >
      <div
        className={`w-full ${maxWidth} max-h-[90vh] flex flex-col bg-white dark:bg-[#161617] border border-black/[0.08] dark:border-white/[0.1] rounded-2xl shadow-2xl overflow-hidden`}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-6 py-4 border-b border-black/[0.06] dark:border-white/[0.08] flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            {icon && (
              <div className="w-8 h-8 rounded-xl bg-[#0071E3]/10 dark:bg-[#2997FF]/15 text-[#0071E3] dark:text-[#2997FF] flex items-center justify-center shrink-0">
                {icon}
              </div>
            )}
            <div className="min-w-0">
              <h3 className="text-sm font-extrabold text-[#1D1D1F] dark:text-[#F5F5F7] truncate">
                {title}
              </h3>
              {subtitle && (
                <p className="text-[11px] text-[#6E6E73] dark:text-[#86868B] truncate">
                  {subtitle}
                </p>
              )}
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-black/[0.04] dark:bg-white/[0.06] hover:bg-black/[0.08] dark:hover:bg-white/[0.12] flex items-center justify-center text-[#6E6E73] dark:text-[#86868B] shrink-0"
            aria-label="Close"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
        <div className="p-6 overflow-y-auto space-y-4">{children}</div>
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
          <label className="block text-xs font-semibold text-[#6E6E73] dark:text-[#86868B] mb-1.5">
            {dict.pickFromPlanLbl}
          </label>
          <select
            value={selectedPlanCode}
            onChange={(e) => pickPlanCourse(e.target.value)}
            className="w-full px-3.5 py-2.5 rounded-xl bg-[#F5F5F7] dark:bg-[#1D1D1F] border border-black/[0.08] dark:border-white/[0.1] text-xs font-semibold text-[#1D1D1F] dark:text-[#F5F5F7]"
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
          <label className="block text-xs font-semibold text-[#6E6E73] dark:text-[#86868B] mb-1.5">
            {dict.courseCodeLbl}
          </label>
          <input
            type="text"
            value={code}
            onChange={(e) => setCode(e.target.value)}
            placeholder="CS 101 / عرب 101"
            className="w-full px-3.5 py-2.5 rounded-xl bg-[#F5F5F7] dark:bg-[#1D1D1F] border border-black/[0.08] dark:border-white/[0.1] text-xs font-bold text-[#1D1D1F] dark:text-[#F5F5F7] focus:outline-none focus:border-[#0071E3]"
          />
        </div>
        <div className="sm:col-span-2">
          <label className="block text-xs font-semibold text-[#6E6E73] dark:text-[#86868B] mb-1.5">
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
            className="w-full px-3.5 py-2.5 rounded-xl bg-[#F5F5F7] dark:bg-[#1D1D1F] border border-black/[0.08] dark:border-white/[0.1] text-xs font-semibold text-[#1D1D1F] dark:text-[#F5F5F7] focus:outline-none focus:border-[#0071E3]"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div>
          <label className="block text-xs font-semibold text-[#6E6E73] dark:text-[#86868B] mb-1.5">
            {dict.creditsLbl}
          </label>
          <FreeNumberInput
            value={ch}
            min={1}
            max={18}
            onChange={(v) => setCh(Math.round(v))}
            className="w-full px-3.5 py-2.5 rounded-xl bg-[#F5F5F7] dark:bg-[#1D1D1F] border border-black/[0.08] dark:border-white/[0.1] text-xs font-bold font-mono text-[#1D1D1F] dark:text-[#F5F5F7]"
          />
        </div>
        <div className="sm:col-span-2">
          <label className="block text-xs font-semibold text-[#6E6E73] dark:text-[#86868B] mb-1.5">
            {dict.breakdownPresetLbl}
          </label>
          <select
            value={preset}
            onChange={(e) => handlePresetChange(e.target.value)}
            className="w-full px-3.5 py-2.5 rounded-xl bg-[#F5F5F7] dark:bg-[#1D1D1F] border border-black/[0.08] dark:border-white/[0.1] text-xs font-semibold text-[#1D1D1F] dark:text-[#F5F5F7]"
          >
            <option value="standard">{dict.presetStandard}</option>
            <option value="two_mids">{dict.presetTwoMids}</option>
            <option value="univ">{dict.presetUniv}</option>
            <option value="custom">{dict.presetCustom}</option>
          </select>
        </div>
      </div>

      <div className="space-y-2.5">
        <div className="flex items-center justify-between">
          <span className="text-xs font-bold text-[#1D1D1F] dark:text-[#F5F5F7]">
            {dict.breakdownItemsLbl} ({totalWeight}%)
          </span>
          <div className="flex items-center gap-2">
            {totalWeight !== 100 && (
              <button
                type="button"
                onClick={autoBalance}
                className="px-2.5 py-1 rounded-lg bg-[#0071E3]/10 text-[#0071E3] dark:text-[#2997FF] text-[11px] font-bold"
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
              className="px-2.5 py-1 rounded-lg bg-[#F5F5F7] dark:bg-[#1D1D1F] text-xs font-bold text-[#1D1D1F] dark:text-[#F5F5F7]"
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
                className="flex-1 px-3 py-2 rounded-xl bg-[#F5F5F7] dark:bg-[#1D1D1F] border border-black/[0.08] dark:border-white/[0.1] text-xs text-[#1D1D1F] dark:text-[#F5F5F7]"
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
                className="w-20 text-center py-2 rounded-xl bg-[#F5F5F7] dark:bg-[#1D1D1F] border border-black/[0.08] dark:border-white/[0.1] text-xs font-bold font-mono text-[#1D1D1F] dark:text-[#F5F5F7]"
              />
              {items.length > 1 && (
                <button
                  type="button"
                  onClick={() => setItems((prev) => prev.filter((_, i) => i !== idx))}
                  className="p-2 text-[#86868B] hover:text-[#D70015]"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          ))}
        </div>
      </div>

      <div className="flex items-center justify-end gap-2 pt-2">
        <button
          type="button"
          onClick={onClose}
          className="px-4 py-2 rounded-xl bg-[#F5F5F7] dark:bg-[#1D1D1F] text-xs font-bold text-[#6E6E73] dark:text-[#A1A1A6]"
        >
          {dict.cancel}
        </button>
        <button
          type="button"
          onClick={handleSubmit}
          disabled={!code.trim() || !name.trim()}
          className="px-5 py-2 rounded-xl bg-[#0071E3] hover:bg-[#0077ED] disabled:opacity-50 text-white text-xs font-bold"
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
          <label className="block text-xs font-semibold text-[#6E6E73] dark:text-[#86868B] mb-1.5">
            {dict.courseCodeLbl}
          </label>
          <input
            type="text"
            value={code}
            onChange={(e) => setCode(e.target.value)}
            placeholder="MATH 101"
            className="w-full px-3.5 py-2.5 rounded-xl bg-[#F5F5F7] dark:bg-[#1D1D1F] border border-black/[0.08] dark:border-white/[0.1] text-xs font-bold text-[#1D1D1F] dark:text-[#F5F5F7] focus:outline-none focus:border-[#0071E3]"
          />
        </div>
        <div className="sm:col-span-2">
          <label className="block text-xs font-semibold text-[#6E6E73] dark:text-[#86868B] mb-1.5">
            {dict.courseTitleLbl}
          </label>
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="w-full px-3.5 py-2.5 rounded-xl bg-[#F5F5F7] dark:bg-[#1D1D1F] border border-black/[0.08] dark:border-white/[0.1] text-xs font-semibold text-[#1D1D1F] dark:text-[#F5F5F7] focus:outline-none focus:border-[#0071E3]"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div>
          <label className="block text-xs font-semibold text-[#6E6E73] dark:text-[#86868B] mb-1.5">
            {dict.creditsLbl}
          </label>
          <FreeNumberInput
            value={ch}
            min={1}
            max={18}
            onChange={(v) => setCh(Math.round(v))}
            className="w-full px-3.5 py-2.5 rounded-xl bg-[#F5F5F7] dark:bg-[#1D1D1F] border border-black/[0.08] dark:border-white/[0.1] text-xs font-bold font-mono text-[#1D1D1F] dark:text-[#F5F5F7]"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold text-[#6E6E73] dark:text-[#86868B] mb-1.5">
            {dict.categoryLbl}
          </label>
          <select
            value={cat}
            onChange={(e) => setCat(e.target.value as CourseCategory)}
            className="w-full px-3.5 py-2.5 rounded-xl bg-[#F5F5F7] dark:bg-[#1D1D1F] border border-black/[0.08] dark:border-white/[0.1] text-xs font-semibold text-[#1D1D1F] dark:text-[#F5F5F7]"
          >
            <option value="university">{dict.catUniversity}</option>
            <option value="college">{dict.catCollege}</option>
            <option value="major">{dict.catMajor}</option>
            <option value="elective">{dict.catElective}</option>
          </select>
        </div>
      </div>

      <div>
        <label className="block text-xs font-semibold text-[#6E6E73] dark:text-[#86868B] mb-1.5">
          {dict.prereqInputLbl}
        </label>
        <input
          type="text"
          value={prereqsText}
          onChange={(e) => setPrereqsText(e.target.value)}
          placeholder="CS 101, MATH 101"
          className="w-full px-3.5 py-2.5 rounded-xl bg-[#F5F5F7] dark:bg-[#1D1D1F] border border-black/[0.08] dark:border-white/[0.1] text-xs text-[#1D1D1F] dark:text-[#F5F5F7]"
        />
      </div>

      <div>
        <label className="block text-xs font-semibold text-[#6E6E73] dark:text-[#86868B] mb-1.5">
          {dict.termLbl}
        </label>
        <input
          type="text"
          value={term}
          onChange={(e) => setTerm(e.target.value)}
          className="w-full px-3.5 py-2.5 rounded-xl bg-[#F5F5F7] dark:bg-[#1D1D1F] border border-black/[0.08] dark:border-white/[0.1] text-xs text-[#1D1D1F] dark:text-[#F5F5F7]"
        />
      </div>

      <div className="flex justify-end gap-2 pt-2">
        <button
          type="button"
          onClick={onClose}
          className="px-4 py-2 rounded-xl bg-[#F5F5F7] dark:bg-[#1D1D1F] text-xs font-bold text-[#6E6E73] dark:text-[#A1A1A6]"
        >
          {dict.cancel}
        </button>
        <button
          type="button"
          onClick={handleSubmit}
          disabled={!code.trim() || !name.trim()}
          className="px-5 py-2 rounded-xl bg-[#0071E3] hover:bg-[#0077ED] disabled:opacity-50 text-white text-xs font-bold"
        >
          {dict.saveChanges}
        </button>
      </div>
    </ModalShell>
  );
}

/* 3. Edit Completed Course Modal */
export function EditCompletedModal({
  item,
  dict,
  onClose,
  onSave,
}: {
  item: CompletedArchiveItem | null;
  dict: LocaleDict;
  onClose: () => void;
  onSave: (code: string, score: number, term: string) => void;
}) {
  const [score, setScore] = useState(typeof item?.finalScore === 'number' ? item.finalScore : 85);
  const [term, setTerm] = useState(item?.term || '');

  if (!item) return null;

  return (
    <ModalShell
      open={Boolean(item)}
      title={`${dict.editLabel} · ${item.code}`}
      subtitle={item.name}
      onClose={onClose}
    >
      <div className="space-y-3">
        <div>
          <label className="block text-xs font-semibold text-[#6E6E73] dark:text-[#86868B] mb-1.5">
            {dict.projected} (0 - 100%)
          </label>
          <FreeNumberInput
            value={score}
            min={0}
            max={100}
            onChange={setScore}
            className="w-full px-3.5 py-2.5 rounded-xl bg-[#F5F5F7] dark:bg-[#1D1D1F] border border-black/[0.08] dark:border-white/[0.1] text-sm font-bold font-mono text-[#1D1D1F] dark:text-[#F5F5F7]"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold text-[#6E6E73] dark:text-[#86868B] mb-1.5">
            {dict.termLbl}
          </label>
          <input
            type="text"
            value={term}
            onChange={(e) => setTerm(e.target.value)}
            className="w-full px-3.5 py-2.5 rounded-xl bg-[#F5F5F7] dark:bg-[#1D1D1F] border border-black/[0.08] dark:border-white/[0.1] text-xs text-[#1D1D1F] dark:text-[#F5F5F7]"
          />
        </div>
      </div>

      <div className="flex justify-end gap-2 pt-2">
        <button
          type="button"
          onClick={onClose}
          className="px-4 py-2 rounded-xl bg-[#F5F5F7] dark:bg-[#1D1D1F] text-xs font-bold text-[#6E6E73] dark:text-[#A1A1A6]"
        >
          {dict.cancel}
        </button>
        <button
          type="button"
          onClick={() => {
            onSave(item.code, score, term.trim());
            onClose();
          }}
          className="px-5 py-2 rounded-xl bg-[#0071E3] hover:bg-[#0077ED] text-white text-xs font-bold"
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
        className="w-full p-3.5 rounded-xl bg-[#F5F5F7] dark:bg-[#1D1D1F] border border-black/[0.08] dark:border-white/[0.1] text-xs font-mono text-[#1D1D1F] dark:text-[#F5F5F7] focus:outline-none focus:border-[#0071E3]"
      />
      <div className="flex items-center justify-between text-xs text-[#6E6E73] dark:text-[#86868B]">
        <span>{parsed.length} {dict.coursesWord}</span>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl bg-[#F5F5F7] dark:bg-[#1D1D1F] text-xs font-bold"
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
            className="px-5 py-2 rounded-xl bg-[#0071E3] hover:bg-[#0077ED] disabled:opacity-50 text-white text-xs font-bold"
          >
            {dict.saveChanges}
          </button>
        </div>
      </div>
    </ModalShell>
  );
}

export type SettingsTab = 'identity' | 'features' | 'data';

/* 5. Organized 3-Tab Settings Modal — Identity & Logo, Features & Policy, Data & Backup */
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
      <div className="grid grid-cols-3 gap-1 p-1 rounded-xl bg-[#F5F5F7] dark:bg-[#1D1D1F] border border-black/[0.06] dark:border-white/[0.08]">
        {tabs.map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id)}
            className={`py-2 px-2 rounded-lg text-xs font-bold transition-all truncate ${
              tab === t.id
                ? 'bg-white dark:bg-[#2C2C2E] text-[#1D1D1F] dark:text-[#F5F5F7] shadow-xs'
                : 'text-[#6E6E73] dark:text-[#86868B] hover:text-[#1D1D1F] dark:hover:text-[#F5F5F7]'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* TAB 1: University Identity, Auto-Logo & Academic System */}
      {tab === 'identity' && (
        <div className="space-y-4">
          {/* University Logo Preview & Actions */}
          <div className="p-4 rounded-2xl bg-[#F5F5F7] dark:bg-[#1D1D1F] border border-black/[0.06] dark:border-white/[0.08] flex flex-col sm:flex-row sm:items-center gap-4">
            <UniversityLogoBadge config={draft} size="lg" />
            <div className="flex-1 min-w-0 space-y-2">
              <div>
                <p className="text-xs font-extrabold text-[#1D1D1F] dark:text-[#F5F5F7]">
                  {dict.universityLogoLbl}
                </p>
                {logoStatus === 'found' && (
                  <p className="text-[11px] font-semibold text-[#248A3D] dark:text-[#30D158] mt-0.5">
                    {dict.logoAutoDetected}
                  </p>
                )}
                {logoStatus === 'not_found' && (
                  <p className="text-[11px] font-medium text-[#B25000] dark:text-[#FF9F0A] mt-0.5">
                    {dict.logoNotFound}
                  </p>
                )}
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  disabled={fetchingLogo || (!draft.universityName.trim() && !draft.universityDomain.trim())}
                  onClick={() => void handleAutoFetchLogo()}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#0071E3] hover:bg-[#0077ED] disabled:opacity-45 text-white text-[11px] font-bold transition-colors"
                >
                  {fetchingLogo ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Search className="w-3.5 h-3.5" />
                  )}
                  <span>{dict.fetchLogoBtn}</span>
                </button>

                <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white dark:bg-[#2C2C2E] border border-black/[0.08] dark:border-white/[0.1] text-[11px] font-bold text-[#1D1D1F] dark:text-[#F5F5F7] cursor-pointer hover:bg-black/[0.03] dark:hover:bg-white/[0.08] transition-colors">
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
                    className="px-2.5 py-1.5 rounded-xl text-[11px] font-bold text-[#D70015] dark:text-[#FF453A] hover:bg-[#D70015]/10 transition-colors"
                  >
                    {dict.removeLogoBtn}
                  </button>
                )}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-[#6E6E73] dark:text-[#86868B] mb-1.5">
                {dict.universityNameLbl}
              </label>
              <input
                type="text"
                value={draft.universityName}
                onChange={(e) => handleUniversityNameChange(e.target.value)}
                placeholder="جامعة لوسيل / Qatar University / جامعة الملك سعود / MIT"
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#F5F5F7] dark:bg-[#1D1D1F] border border-black/[0.08] dark:border-white/[0.1] text-xs font-semibold text-[#1D1D1F] dark:text-[#F5F5F7] focus:outline-none focus:border-[#0071E3]"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-[#6E6E73] dark:text-[#86868B] mb-1.5">
                {dict.universityDomainLbl}
              </label>
              <div className="relative">
                <Globe className="w-3.5 h-3.5 text-[#86868B] absolute top-1/2 -translate-y-1/2 start-3.5" />
                <input
                  type="text"
                  dir="ltr"
                  value={draft.universityDomain}
                  onChange={(e) => handleDomainChange(e.target.value)}
                  placeholder="lu.edu.qa / qu.edu.qa / ksu.edu.sa"
                  className="w-full ps-9 pe-3.5 py-2.5 rounded-xl bg-[#F5F5F7] dark:bg-[#1D1D1F] border border-black/[0.08] dark:border-white/[0.1] text-xs font-mono text-[#1D1D1F] dark:text-[#F5F5F7] focus:outline-none focus:border-[#0071E3]"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#6E6E73] dark:text-[#86868B] mb-1.5">
                {dict.collegeNameLbl}
              </label>
              <input
                type="text"
                value={draft.collegeName}
                onChange={(e) => setDraft({ ...draft, collegeName: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#F5F5F7] dark:bg-[#1D1D1F] border border-black/[0.08] dark:border-white/[0.1] text-xs text-[#1D1D1F] dark:text-[#F5F5F7]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#6E6E73] dark:text-[#86868B] mb-1.5">
                {dict.majorNameLbl}
              </label>
              <input
                type="text"
                value={draft.majorName}
                onChange={(e) => setDraft({ ...draft, majorName: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#F5F5F7] dark:bg-[#1D1D1F] border border-black/[0.08] dark:border-white/[0.1] text-xs text-[#1D1D1F] dark:text-[#F5F5F7]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#6E6E73] dark:text-[#86868B] mb-1.5">
                {dict.degreeLevelLbl}
              </label>
              <select
                value={draft.degreeLevel}
                onChange={(e) => handleDegreeLevelChange(e.target.value as DegreeLevel)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#F5F5F7] dark:bg-[#1D1D1F] border border-black/[0.08] dark:border-white/[0.1] text-xs font-bold text-[#1D1D1F] dark:text-[#F5F5F7]"
              >
                <option value="bachelor">{dict.degreeBachelor}</option>
                <option value="master">{dict.degreeMaster}</option>
                <option value="diploma">{dict.degreeDiploma}</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#6E6E73] dark:text-[#86868B] mb-1.5">
                {dict.totalChLbl}
              </label>
              <FreeNumberInput
                value={draft.totalCh}
                min={1}
                max={400}
                onChange={(v) => setDraft({ ...draft, totalCh: Math.round(v) })}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#F5F5F7] dark:bg-[#1D1D1F] border border-black/[0.08] dark:border-white/[0.1] text-xs font-bold font-mono text-[#1D1D1F] dark:text-[#F5F5F7]"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-[#6E6E73] dark:text-[#86868B] mb-1.5">
                {dict.gradingScaleLbl}
              </label>
              <select
                value={draft.scale}
                onChange={(e) => setDraft({ ...draft, scale: e.target.value as GradingScale })}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#F5F5F7] dark:bg-[#1D1D1F] border border-black/[0.08] dark:border-white/[0.1] text-xs font-bold text-[#1D1D1F] dark:text-[#F5F5F7]"
              >
                <option value="standard">{dict.scaleStandard}</option>
                <option value="minus">{dict.scaleMinus}</option>
                <option value="five">{dict.scaleFive}</option>
              </select>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: Optional Features (Explicit On/Off Toggles) & Attendance Policy */}
      {tab === 'features' && (
        <div className="space-y-4">
          {/* Explicit On/Off Toggle for Field Internship Tracker */}
          <div className="p-4 rounded-2xl bg-[#F5F5F7] dark:bg-[#1D1D1F] border border-black/[0.06] dark:border-white/[0.08] space-y-3">
            <div className="flex items-center justify-between gap-4">
              <div className="min-w-0">
                <p className="text-xs font-extrabold text-[#1D1D1F] dark:text-[#F5F5F7]">
                  {dict.internshipToggleLbl}
                </p>
                <p className="text-[11px] text-[#6E6E73] dark:text-[#86868B] mt-0.5">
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
                className={`relative inline-flex h-7 w-12 shrink-0 items-center rounded-full transition-colors ${
                  draft.internshipEnabled
                    ? 'bg-[#248A3D] dark:bg-[#30D158]'
                    : 'bg-black/20 dark:bg-white/20'
                }`}
              >
                <span
                  className={`inline-block h-5 w-5 rounded-full bg-white shadow-sm transition-transform ${
                    draft.internshipEnabled ? 'translate-x-6 rtl:-translate-x-6' : 'translate-x-1 rtl:-translate-x-1'
                  }`}
                />
              </button>
            </div>

            {draft.internshipEnabled && (
              <div className="pt-3 border-t border-black/[0.06] dark:border-white/[0.08]">
                <label className="block text-xs font-semibold text-[#6E6E73] dark:text-[#86868B] mb-1.5">
                  {dict.internshipChLbl}
                </label>
                <FreeNumberInput
                  value={draft.internshipCh || 75}
                  min={1}
                  max={400}
                  onChange={(v) => setDraft({ ...draft, internshipCh: Math.max(1, Math.round(v)) })}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-white dark:bg-[#161617] border border-black/[0.08] dark:border-white/[0.1] text-xs font-bold font-mono text-[#1D1D1F] dark:text-[#F5F5F7]"
                />
              </div>
            )}
          </div>

          {/* Attendance Deprivation Policy */}
          <div className="p-4 rounded-2xl bg-[#F5F5F7] dark:bg-[#1D1D1F] border border-black/[0.06] dark:border-white/[0.08] space-y-2">
            <label className="block text-xs font-extrabold text-[#1D1D1F] dark:text-[#F5F5F7]">
              {dict.absenceLimitLbl}
            </label>
            <FreeNumberInput
              value={draft.absenceLimit}
              min={0}
              max={100}
              onChange={(v) => setDraft({ ...draft, absenceLimit: Math.round(v) })}
              className="w-full px-3.5 py-2.5 rounded-xl bg-white dark:bg-[#161617] border border-black/[0.08] dark:border-white/[0.1] text-xs font-bold font-mono text-[#1D1D1F] dark:text-[#F5F5F7]"
            />
            <p className="text-[11px] text-[#6E6E73] dark:text-[#86868B]">
              {dict.attendanceFloorPrefix}:{' '}
              <span className="font-mono font-bold text-[#1D1D1F] dark:text-[#F5F5F7]">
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
          <div className="p-4 rounded-2xl bg-[#F5F5F7] dark:bg-[#1D1D1F] border border-black/[0.06] dark:border-white/[0.08] space-y-2.5">
            <div>
              <h4 className="text-xs font-extrabold text-[#1D1D1F] dark:text-[#F5F5F7]">
                {dict.backupTitle}
              </h4>
              <p className="text-[11px] text-[#6E6E73] dark:text-[#86868B] mt-0.5">
                {lastBackupAt
                  ? `${dict.lastBackupPrefix}: ${new Date(lastBackupAt).toLocaleString()}`
                  : dict.noBackupYet}
              </p>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <button
                type="button"
                onClick={onExportJson}
                className="py-2.5 px-3 rounded-xl bg-[#0071E3] hover:bg-[#0077ED] text-white text-xs font-bold flex items-center justify-center gap-1.5 transition-colors"
              >
                <Download className="w-3.5 h-3.5 shrink-0" />
                <span className="truncate">{dict.exportJson}</span>
              </button>
              <label className="py-2.5 px-3 rounded-xl bg-white dark:bg-[#2C2C2E] border border-black/[0.08] dark:border-white/[0.1] text-xs font-bold text-[#1D1D1F] dark:text-[#F5F5F7] flex items-center justify-center gap-1.5 cursor-pointer hover:bg-black/[0.03] dark:hover:bg-white/[0.08] transition-colors">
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
              className="w-full py-2 px-3 rounded-xl bg-white dark:bg-[#2C2C2E] border border-black/[0.08] dark:border-white/[0.1] text-xs font-bold text-[#1D1D1F] dark:text-[#F5F5F7] flex items-center justify-center gap-1.5 hover:bg-black/[0.03] dark:hover:bg-white/[0.08] transition-colors"
            >
              <FileSpreadsheet className="w-3.5 h-3.5 shrink-0" />
              <span>{dict.exportCsv}</span>
            </button>
          </div>

          {/* Danger Zone: Delete Uploaded Files & Plan / Full Factory Reset */}
          <div className="p-4 rounded-2xl bg-[#D70015]/[0.04] dark:bg-[#FF453A]/[0.06] border border-[#D70015]/20 dark:border-[#FF453A]/20 space-y-3">
            <div>
              <h4 className="text-xs font-extrabold text-[#D70015] dark:text-[#FF453A]">
                {dict.dangerZoneTitle}
              </h4>
              <p className="text-[11px] text-[#6E6E73] dark:text-[#86868B] mt-0.5">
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
                className="py-2.5 px-3.5 rounded-xl bg-[#D70015]/10 hover:bg-[#D70015]/15 disabled:opacity-40 text-[#D70015] dark:text-[#FF453A] text-xs font-bold flex items-center justify-center gap-1.5 transition-colors"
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
                className="py-2.5 px-3.5 rounded-xl bg-[#D70015] hover:bg-[#B80012] text-white text-xs font-bold flex items-center justify-center gap-1.5 transition-colors"
              >
                <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                <span className="truncate">{dict.fullResetBtn}</span>
              </button>
            </div>
          </div>

          {/* Privacy Policy Link */}
          <div className="pt-1 flex items-center justify-between text-xs text-[#6E6E73] dark:text-[#86868B]">
            <a
              href="./privacy.html"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 font-semibold text-[#0071E3] dark:text-[#2997FF] hover:underline"
            >
              <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
              <span>سياسة الخصوصية · Privacy Policy</span>
            </a>
          </div>
        </div>
      )}

      {/* Save Settings Row (shown on Identity & Features tabs) */}
      {tab !== 'data' && (
        <div className="flex justify-end gap-2 pt-2 border-t border-black/[0.06] dark:border-white/[0.08]">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl bg-[#F5F5F7] dark:bg-[#1D1D1F] text-xs font-bold text-[#6E6E73] dark:text-[#A1A1A6]"
          >
            {dict.cancel}
          </button>
          <button
            type="button"
            onClick={() => {
              onSave(draft);
              onClose();
            }}
            className="px-5 py-2 rounded-xl bg-[#0071E3] hover:bg-[#0077ED] text-white text-xs font-bold"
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
      <div className="p-4 rounded-2xl bg-[#F5F5F7] dark:bg-[#1D1D1F] border border-black/[0.06] dark:border-white/[0.08] space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-xs font-extrabold text-[#1D1D1F] dark:text-[#F5F5F7]">
            {dict.uploadCurriculumLbl}
          </span>
          <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#0071E3] hover:bg-[#0077ED] text-white text-xs font-bold cursor-pointer">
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
          <div className="px-3 py-2.5 rounded-xl bg-white dark:bg-[#161617] border border-black/[0.08] dark:border-white/[0.1] flex items-center justify-between gap-2 text-xs">
            <div className="flex items-center gap-2 min-w-0">
              {parsing ? (
                <Loader2 className="w-4 h-4 text-[#0071E3] dark:text-[#2997FF] animate-spin shrink-0" />
              ) : (
                <FileCheck2 className="w-4 h-4 text-[#248A3D] dark:text-[#30D158] shrink-0" />
              )}
              <div className="min-w-0">
                <p className="font-bold text-[#1D1D1F] dark:text-[#F5F5F7] truncate">
                  {parsing ? `جاري قراءة الملف: ${sourceFile}` : `تم رفع الملف: ${sourceFile}`}
                </p>
                {!parsing && parsedCourses.length > 0 && (
                  <p className="text-[11px] text-[#248A3D] dark:text-[#30D158] font-semibold flex items-center gap-1 mt-0.5">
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
                className="p-1.5 rounded-lg text-[#86868B] hover:text-[#D70015] dark:hover:text-[#FF453A] shrink-0"
                title={dict.discardFile}
                aria-label={dict.discardFile}
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        )}

        {extractError && (
          <div className="p-3 rounded-xl bg-[#FF9F0A]/12 border border-[#FF9F0A]/25 text-xs font-medium text-[#B25000] dark:text-[#FF9F0A]">
            {extractError}
          </div>
        )}

        {parsedCourses.length > 0 && (
          <div className="space-y-3 pt-2 border-t border-black/[0.06] dark:border-white/[0.08]">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              <input
                type="text"
                value={university}
                onChange={(e) => setUniversity(e.target.value)}
                placeholder={dict.universityNameLbl}
                className="px-3 py-2 rounded-xl bg-white dark:bg-[#161617] border border-black/[0.08] dark:border-white/[0.1] text-xs text-[#1D1D1F] dark:text-[#F5F5F7]"
              />
              <input
                type="text"
                value={college}
                onChange={(e) => setCollege(e.target.value)}
                placeholder={dict.collegeNameLbl}
                className="px-3 py-2 rounded-xl bg-white dark:bg-[#161617] border border-black/[0.08] dark:border-white/[0.1] text-xs text-[#1D1D1F] dark:text-[#F5F5F7]"
              />
              <input
                type="text"
                value={major}
                onChange={(e) => setMajor(e.target.value)}
                placeholder={dict.majorNameLbl}
                className="px-3 py-2 rounded-xl bg-white dark:bg-[#161617] border border-black/[0.08] dark:border-white/[0.1] text-xs text-[#1D1D1F] dark:text-[#F5F5F7]"
              />
            </div>

            {/* Analytical Plan Summary from Multimodal Extraction */}
            {planSummary &&
              (planSummary.duration_and_load ||
                planSummary.credits_breakdown.length > 0 ||
                planSummary.structural_notes.length > 0) && (
                <div className="p-3 rounded-xl bg-white dark:bg-[#161617] border border-black/[0.07] dark:border-white/[0.08] space-y-2 text-[11px]">
                  {planSummary.duration_and_load && (
                    <p className="font-bold text-[#1D1D1F] dark:text-[#F5F5F7]">
                      {planSummary.duration_and_load}
                    </p>
                  )}
                  {planSummary.credits_breakdown.length > 0 && (
                    <p className="text-[#6E6E73] dark:text-[#A1A1A6]">
                      {planSummary.credits_breakdown.join(' · ')}
                    </p>
                  )}
                  {planSummary.structural_notes.length > 0 && (
                    <div className="pt-1 border-t border-black/[0.06] dark:border-white/[0.08] space-y-1">
                      {planSummary.structural_notes.map((note, idx) => (
                        <p key={idx} className="text-[#B25000] dark:text-[#FF9F0A] font-medium">
                          • {note}
                        </p>
                      ))}
                    </div>
                  )}
                </div>
              )}

            {/* Interactive Extracted Courses Preview */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-[11px] font-bold text-[#6E6E73] dark:text-[#86868B]">
                <span>{dict.extractedPreview}</span>
                <span className="font-mono text-[#248A3D] dark:text-[#30D158]">
                  ✓ {parsedCourses.length} {dict.coursesWord}
                </span>
              </div>
              <div className="max-h-48 overflow-y-auto rounded-xl bg-white dark:bg-[#161617] border border-black/[0.07] dark:border-white/[0.08] divide-y divide-black/[0.05] dark:divide-white/[0.06]">
                {parsedCourses.map((c, idx) => (
                  <div
                    key={c.code + idx}
                    className="px-3 py-2 flex items-center justify-between gap-2 text-xs"
                  >
                    <div className="min-w-0 flex items-center gap-2">
                      <span className="font-mono font-bold text-[#0071E3] dark:text-[#2997FF] shrink-0">
                        {c.code}
                      </span>
                      <span className="font-semibold text-[#1D1D1F] dark:text-[#F5F5F7] truncate">
                        {c.name}
                      </span>
                      <span className="font-mono text-[11px] text-[#86868B] shrink-0">
                        ({c.ch} {dict.chShort})
                      </span>
                      {c.prereqs.length > 0 && (
                        <span className="font-mono text-[10px] text-[#B25000] dark:text-[#FF9F0A] shrink-0">
                          [{c.prereqs.join(', ')}]
                        </span>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        setParsedCourses((prev) => prev.filter((_, i) => i !== idx))
                      }
                      className="p-1 rounded-md text-[#86868B] hover:text-[#D70015] dark:hover:text-[#FF453A] shrink-0"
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
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#D70015]/10 hover:bg-[#D70015]/15 text-[#D70015] dark:text-[#FF453A] text-xs font-bold"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>{dict.discardFile}</span>
              </button>
              <button
                type="button"
                onClick={confirmUpload}
                className="px-4 py-2 rounded-xl bg-[#248A3D] dark:bg-[#30D158] text-white dark:text-black text-xs font-bold"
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
        className="w-full p-3.5 rounded-2xl bg-[#F5F5F7] dark:bg-[#1D1D1F] hover:bg-black/[0.06] dark:hover:bg-white/[0.08] border border-dashed border-black/[0.14] dark:border-white/[0.16] flex items-center justify-center gap-2 text-xs font-bold text-[#1D1D1F] dark:text-[#F5F5F7] transition-colors"
      >
        <FilePlus2 className="w-4 h-4 text-[#0071E3] dark:text-[#2997FF]" />
        <span>{dict.startBlankPlan}</span>
      </button>

      {/* Saved User Profiles */}
      {profiles.length > 0 && (
        <div className="space-y-2">
          {profiles.map((p) => {
            const isAct = p.id === activeId;
            return (
              <div
                key={p.id}
                className="p-3.5 rounded-2xl bg-[#F5F5F7]/70 dark:bg-[#1D1D1F] border border-black/[0.06] dark:border-white/[0.08] flex items-center justify-between gap-3"
              >
                <div className="min-w-0">
                  <div className="text-xs font-extrabold text-[#1D1D1F] dark:text-[#F5F5F7] truncate">
                    {p.university} — {p.major}
                  </div>
                  <div className="text-[11px] font-mono text-[#86868B] truncate">
                    {p.courses.length} {dict.coursesWord} · {p.sourceFile}
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  {isAct ? (
                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#248A3D]/12 text-[#248A3D] dark:text-[#30D158] text-[11px] font-bold">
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
                      className="px-3 py-1.5 rounded-lg bg-[#0071E3] text-white text-[11px] font-bold"
                    >
                      {dict.activateBtn}
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => onDeleteProfile(p.id)}
                    title={dict.deleteFileAndCourses}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#D70015]/10 hover:bg-[#D70015]/15 text-[#D70015] dark:text-[#FF453A] text-[11px] font-bold"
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
      <div className="space-y-2">
        {STARTER_TEMPLATES.map((tpl) => {
          const isAct = tpl.id === activeId;
          return (
            <div
              key={tpl.id}
              className="p-3.5 rounded-2xl bg-white dark:bg-[#161617] border border-black/[0.08] dark:border-white/[0.1] flex items-center justify-between gap-3"
            >
              <div className="min-w-0">
                <div className="text-xs font-extrabold text-[#1D1D1F] dark:text-[#F5F5F7] truncate">
                  {tpl.major}
                </div>
                <div className="text-[11px] text-[#6E6E73] dark:text-[#86868B] truncate">
                  {tpl.university} · {tpl.courses.length} {dict.coursesWord}
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  onActivateProfile(tpl);
                  onClose();
                }}
                className={`shrink-0 px-3 py-1.5 rounded-lg text-[11px] font-bold transition-colors ${
                  isAct
                    ? 'bg-[#248A3D]/12 text-[#248A3D] dark:text-[#30D158]'
                    : 'bg-[#F5F5F7] dark:bg-[#1D1D1F] hover:bg-[#0071E3] hover:text-white text-[#1D1D1F] dark:text-[#F5F5F7]'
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
          className="w-full py-3 px-4 rounded-xl bg-[#0071E3] hover:bg-[#0077ED] text-white text-xs font-bold flex items-center justify-center gap-2 transition-colors"
        >
          <Download className="w-4 h-4" />
          <span>{dict.exportJson}</span>
        </button>

        <label className="w-full py-3 px-4 rounded-xl bg-[#F5F5F7] dark:bg-[#1D1D1F] hover:bg-black/[0.06] dark:hover:bg-white/[0.08] border border-black/[0.08] dark:border-white/[0.1] text-xs font-bold text-[#1D1D1F] dark:text-[#F5F5F7] flex items-center justify-center gap-2 cursor-pointer transition-colors">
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
          className="w-full py-3 px-4 rounded-xl bg-[#F5F5F7] dark:bg-[#1D1D1F] hover:bg-black/[0.06] dark:hover:bg-white/[0.08] border border-black/[0.08] dark:border-white/[0.1] text-xs font-bold text-[#1D1D1F] dark:text-[#F5F5F7] flex items-center justify-center gap-2 transition-colors"
        >
          <FileSpreadsheet className="w-4 h-4" />
          <span>{dict.exportCsv}</span>
        </button>

        <div className="pt-3 mt-3 border-t border-black/[0.06] dark:border-white/[0.08]">
          <button
            type="button"
            onClick={() => {
              onClose();
              onClearData();
            }}
            className="w-full py-2.5 px-4 rounded-xl bg-[#D70015]/10 hover:bg-[#D70015]/15 text-[#D70015] dark:text-[#FF453A] text-xs font-bold flex items-center justify-center gap-2 transition-colors"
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
      <p className="text-xs text-[#6E6E73] dark:text-[#A1A1A6] leading-relaxed">
        {dialog.message}
      </p>
      <div className="flex justify-end gap-2 pt-2">
        <button
          type="button"
          onClick={onClose}
          className="px-4 py-2 rounded-xl bg-[#F5F5F7] dark:bg-[#1D1D1F] text-xs font-bold text-[#6E6E73] dark:text-[#A1A1A6]"
        >
          {cancelLabel}
        </button>
        <button
          type="button"
          onClick={() => {
            dialog.onConfirm();
            onClose();
          }}
          className={`px-4 py-2 rounded-xl text-xs font-bold text-white ${
            dialog.destructive
              ? 'bg-[#D70015] hover:bg-[#B80012]'
              : 'bg-[#0071E3] hover:bg-[#0077ED]'
          }`}
        >
          {dialog.confirmLabel}
        </button>
      </div>
    </ModalShell>
  );
}
