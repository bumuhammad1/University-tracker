import { useState, type ReactNode } from 'react';
import {
  AlertTriangle,
  BookOpen,
  Check,
  Download,
  FileCode2,
  FileSpreadsheet,
  FolderOpen,
  Moon,
  Plus,
  Settings,
  ShieldCheck,
  Sun,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import {
  BUILTIN_LUSAIL_PROFILE,
  createAssessmentPreset,
  getDefaultTermLabel,
  UNIVERSITY_PRESETS,
} from '../data/defaultPlan';
import type { I18nDict } from '../data/i18n';
import type {
  ActiveCourse,
  AppState,
  AssessmentItem,
  CompletedArchiveItem,
  ConfirmModalState,
  CourseCategory,
  CourseStatus,
  GradingScale,
  PlanCourse,
  UniversityConfig,
} from '../types/academic';
import {
  extractCurriculumFileText,
  getGradeInfo,
  parseCurriculumText,
} from '../utils/academicEngine';

function ModalShell({
  open,
  title,
  subtitle,
  onClose,
  maxWidth = 'max-w-lg',
  children,
}: {
  open: boolean;
  title: string;
  subtitle?: string;
  onClose: () => void;
  maxWidth?: string;
  children: ReactNode;
}) {
  if (!open) return null;
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
    >
      <div
        className={`w-full ${maxWidth} bg-white dark:bg-[#12161F] border border-slate-200 dark:border-white/10 rounded-2xl shadow-2xl max-h-[90vh] flex flex-col overflow-hidden`}
      >
        <div className="px-6 py-4 border-b border-slate-200 dark:border-white/[0.08] flex items-start justify-between gap-4">
          <div className="min-w-0">
            <h3 className="text-base font-extrabold text-slate-900 dark:text-white">{title}</h3>
            {subtitle && (
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">{subtitle}</p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="w-8 h-8 rounded-xl bg-slate-100 dark:bg-white/[0.06] hover:bg-slate-200 dark:hover:bg-white/[0.1] text-slate-600 dark:text-slate-300 flex items-center justify-center shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
        <div className="p-6 overflow-y-auto space-y-4">{children}</div>
      </div>
    </div>
  );
}

/* ============================================================================
   1. ADD ACTIVE SEMESTER COURSE MODAL
============================================================================ */
export function AddActiveCourseModal({
  open,
  state,
  dict,
  onClose,
  onAdd,
  onToast,
}: {
  open: boolean;
  state: AppState;
  dict: I18nDict;
  onClose: () => void;
  onAdd: (course: ActiveCourse) => void;
  onToast: (msg: string, type?: 'success' | 'error' | 'info') => void;
}) {
  const isAr = state.lang === 'ar';
  const [selectedPlanCode, setSelectedPlanCode] = useState('');
  const [code, setCode] = useState('');
  const [nameAr, setNameAr] = useState('');
  const [nameEn, setNameEn] = useState('');
  const [ch, setCh] = useState(3);
  const [template, setTemplate] = useState('standard');
  const [items, setItems] = useState<AssessmentItem[]>(() => createAssessmentPreset('standard'));

  const activeCodes = new Set(state.activeCourses.map((c) => c.code.toUpperCase()));
  const eligiblePlanCourses = state.plan.filter(
    (p) => p.status !== 'completed' && !activeCodes.has(p.code.toUpperCase())
  );

  const weightSum = items.reduce((sum, r) => sum + (Number(r.weight) || 0), 0);

  const handlePickFromPlan = (pickedCode: string) => {
    setSelectedPlanCode(pickedCode);
    const found = state.plan.find((p) => p.code.toUpperCase() === pickedCode.toUpperCase());
    if (found) {
      setCode(found.code);
      setNameAr(found.nameAr);
      setNameEn(found.nameEn || found.nameAr);
      setCh(found.ch || 3);
    }
  };

  const handleTemplateChange = (nextTpl: string) => {
    setTemplate(nextTpl);
    setItems(createAssessmentPreset(nextTpl));
  };

  const handleAutoBalance = () => {
    if (items.length === 0) return;
    const sum = items.reduce((s, r) => s + (Number(r.weight) || 0), 0);
    let running = 0;
    const balanced = items.map((r, i) => {
      let w: number;
      if (sum <= 0) {
        const eq = Math.floor(100 / items.length);
        w = i === items.length - 1 ? 100 - eq * (items.length - 1) : eq;
      } else if (i === items.length - 1) {
        w = Math.max(1, 100 - running);
      } else {
        w = Math.max(1, Math.round((Number(r.weight) / sum) * 100));
        running += w;
      }
      return { ...r, weight: w, max: w };
    });
    setItems(balanced);
    onToast(isAr ? 'تمت موازنة الأوزان إلى 100%' : 'Auto-balanced weights to 100%', 'info');
  };

  const handleSubmit = () => {
    const cleanCode =
      code.trim().toUpperCase() || (nameAr.trim() ? `CRS ${Math.floor(100 + Math.random() * 900)}` : '');
    const cleanNameAr = nameAr.trim();
    if (!cleanCode || !cleanNameAr) {
      onToast(
        isAr ? 'يرجى إدخال رمز المادة واسمها أو اختيارها من الخطة' : 'Enter course code and title',
        'error'
      );
      return;
    }
    if (activeCodes.has(cleanCode)) {
      onToast(
        isAr ? `المقرر ${cleanCode} مضاف بالفعل هذا الفصل` : `${cleanCode} is already enrolled`,
        'error'
      );
      return;
    }

    const cleanItems: AssessmentItem[] = items.map((r, i) => ({
      id: i === items.length - 1 ? 'final' : r.id || `item_${i}`,
      nameAr: r.nameAr.trim() || 'تقييم',
      nameEn: r.nameEn.trim() || r.nameAr.trim() || 'Assessment',
      weight: Math.max(1, Number(r.weight) || 10),
      max: Math.max(1, Number(r.weight) || 10),
      score: 0,
      graded: false,
    }));

    onAdd({
      code: cleanCode,
      nameAr: cleanNameAr,
      nameEn: nameEn.trim() || cleanNameAr,
      ch: Math.max(1, Number(ch) || 3),
      attendance: 100,
      pendingExcuse: false,
      excuseNoteAr: 'يوجد عذر غياب قيد المراجعة',
      excuseNoteEn: 'Attendance excuse pending review',
      items: cleanItems,
    });

    // Reset form
    setSelectedPlanCode('');
    setCode('');
    setNameAr('');
    setNameEn('');
    setCh(3);
    setTemplate('standard');
    setItems(createAssessmentPreset('standard'));
    onClose();
  };

  return (
    <ModalShell
      open={open}
      title={isAr ? 'إضافة مقرر للفصل الحالي' : 'Add Course to Current Semester'}
      subtitle={
        isAr
          ? 'اختر مقرراً من خطة التخصص أو أدخل بياناته وتوزيع درجاته'
          : 'Pick from your degree plan or enter custom course details and grading weights'
      }
      onClose={onClose}
      maxWidth="max-w-xl"
    >
      {/* Quick-Pick */}
      <label className="block space-y-1.5">
        <span className="text-xs font-bold text-amber-600 dark:text-amber-400">
          {isAr ? 'اختيار سريع من خطة التخصص' : 'Quick-Pick from Degree Plan'}
        </span>
        <select
          value={selectedPlanCode}
          onChange={(e) => handlePickFromPlan(e.target.value)}
          className="w-full bg-slate-50 dark:bg-[#0B0E14] border border-slate-200 dark:border-white/10 rounded-xl px-3 py-2.5 text-xs font-semibold text-slate-900 dark:text-white focus:border-amber-500 focus:outline-none"
        >
          <option value="">
            {isAr ? '— إدخال يدوي أو اختر من الخطة —' : '— Manual Entry or Select from Plan —'}
          </option>
          {eligiblePlanCourses.map((p) => (
            <option key={p.code} value={p.code}>
              {p.code} — {isAr ? p.nameAr : p.nameEn || p.nameAr} ({p.ch} {dict.chShort})
            </option>
          ))}
        </select>
      </label>

      <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
        <label className="sm:col-span-4 block space-y-1">
          <span className="text-xs text-slate-500 dark:text-slate-400">
            {isAr ? 'رمز المادة *' : 'Course Code *'}
          </span>
          <input
            type="text"
            value={code}
            onChange={(e) => setCode(e.target.value)}
            placeholder="SCMT 201"
            className="w-full bg-slate-50 dark:bg-[#0B0E14] border border-slate-200 dark:border-white/10 rounded-xl px-3 py-2 text-xs font-bold uppercase text-slate-900 dark:text-white focus:border-amber-500 focus:outline-none"
          />
        </label>
        <label className="sm:col-span-5 block space-y-1">
          <span className="text-xs text-slate-500 dark:text-slate-400">
            {isAr ? 'اسم المادة (عربي) *' : 'Course Title (Arabic) *'}
          </span>
          <input
            type="text"
            value={nameAr}
            onChange={(e) => setNameAr(e.target.value)}
            placeholder={isAr ? 'مبادئ إدارة سلاسل الإمداد' : 'Principles of SCM'}
            className="w-full bg-slate-50 dark:bg-[#0B0E14] border border-slate-200 dark:border-white/10 rounded-xl px-3 py-2 text-xs font-bold text-slate-900 dark:text-white focus:border-amber-500 focus:outline-none"
          />
        </label>
        <label className="sm:col-span-3 block space-y-1">
          <span className="text-xs text-slate-500 dark:text-slate-400">
            {isAr ? 'الساعات *' : 'Credits *'}
          </span>
          <input
            type="number"
            min={1}
            max={6}
            value={ch}
            onChange={(e) => setCh(Number(e.target.value) || 3)}
            className="w-full bg-slate-50 dark:bg-[#0B0E14] border border-slate-200 dark:border-white/10 rounded-xl px-3 py-2 text-xs font-bold font-num text-slate-900 dark:text-white focus:border-amber-500 focus:outline-none"
          />
        </label>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <label className="block space-y-1">
          <span className="text-xs text-slate-500 dark:text-slate-400">
            {isAr ? 'الاسم بالإنجليزية (اختياري)' : 'English Title (Optional)'}
          </span>
          <input
            type="text"
            value={nameEn}
            onChange={(e) => setNameEn(e.target.value)}
            placeholder="Principles of Supply Chain"
            className="w-full bg-slate-50 dark:bg-[#0B0E14] border border-slate-200 dark:border-white/10 rounded-xl px-3 py-2 text-xs font-semibold text-slate-900 dark:text-white focus:border-amber-500 focus:outline-none"
          />
        </label>
        <label className="block space-y-1">
          <span className="text-xs text-slate-500 dark:text-slate-400">
            {isAr ? 'قالب توزيع الدرجات' : 'Grading Breakdown Preset'}
          </span>
          <select
            value={template}
            onChange={(e) => handleTemplateChange(e.target.value)}
            className="w-full bg-slate-50 dark:bg-[#0B0E14] border border-slate-200 dark:border-white/10 rounded-xl px-3 py-2 text-xs font-semibold text-slate-900 dark:text-white focus:border-amber-500 focus:outline-none"
          >
            <option value="standard">
              {isAr ? 'قياسي (30 ميد + 20 أعمال + 10 مشروع + 40 فاينل)' : 'Standard (30/20/10/40)'}
            </option>
            <option value="two_mids">
              {isAr ? 'ميدتيرمين (20 + 20 + 20 أعمال + 40 فاينل)' : 'Two Midterms (20/20/20/40)'}
            </option>
            <option value="univ">
              {isAr ? 'توزيع النجاح الجامعي (5/30/15/10/40)' : 'University Success (5/30/15/10/40)'}
            </option>
            <option value="custom">{isAr ? 'مخصص' : 'Custom'}</option>
          </select>
        </label>
      </div>

      {/* Assessment Breakdown Builder */}
      <div className="pt-3 border-t border-slate-200 dark:border-white/[0.08] space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-xs font-extrabold text-slate-800 dark:text-slate-100">
            {isAr ? 'بنود التقييم والأوزان' : 'Assessment Breakdown'} ·{' '}
            <span
              className={`font-num ${
                Math.abs(weightSum - 100) < 0.01
                  ? 'text-emerald-600 dark:text-emerald-400'
                  : 'text-amber-600 dark:text-amber-400'
              }`}
            >
              {weightSum}%
            </span>
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleAutoBalance}
              className="px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-white/[0.06] text-xs font-bold text-sky-600 dark:text-sky-400"
            >
              {isAr ? 'موازنة 100%' : 'Auto-Balance'}
            </button>
            <button
              type="button"
              onClick={() =>
                setItems((prev) => [
                  ...prev.slice(0, -1),
                  {
                    id: `item_${Date.now()}`,
                    nameAr: 'واجب / نشاط',
                    nameEn: 'Assignment',
                    weight: 10,
                    max: 10,
                    score: 0,
                    graded: false,
                  },
                  prev[prev.length - 1],
                ])
              }
              className="px-2.5 py-1 rounded-lg bg-amber-500/15 text-xs font-bold text-amber-700 dark:text-amber-400"
            >
              + {isAr ? 'بند' : 'Item'}
            </button>
          </div>
        </div>

        <div className="space-y-2 max-h-48 overflow-y-auto">
          {items.map((row, idx) => (
            <div key={row.id + idx} className="grid grid-cols-12 gap-2 items-center">
              <input
                type="text"
                value={isAr ? row.nameAr : row.nameEn}
                onChange={(e) => {
                  const val = e.target.value;
                  setItems((prev) =>
                    prev.map((r, i) => (i === idx ? { ...r, nameAr: val, nameEn: val } : r))
                  );
                }}
                className="col-span-7 bg-slate-50 dark:bg-[#0B0E14] border border-slate-200 dark:border-white/10 rounded-lg px-2.5 py-1.5 text-xs text-slate-900 dark:text-white focus:border-amber-500 focus:outline-none"
              />
              <div className="col-span-4 flex items-center gap-1">
                <input
                  type="number"
                  min={1}
                  max={100}
                  value={row.weight}
                  onChange={(e) => {
                    const w = Math.max(0, Number(e.target.value) || 0);
                    setItems((prev) =>
                      prev.map((r, i) => (i === idx ? { ...r, weight: w, max: w || 10 } : r))
                    );
                  }}
                  className="w-full bg-slate-50 dark:bg-[#0B0E14] border border-slate-200 dark:border-white/10 rounded-lg px-2 py-1.5 text-center text-xs font-bold text-amber-600 dark:text-amber-400 font-num focus:border-amber-500 focus:outline-none"
                />
                <span className="text-xs text-slate-400">%</span>
              </div>
              <div className="col-span-1 text-end">
                {items.length > 1 && (
                  <button
                    type="button"
                    onClick={() => setItems((prev) => prev.filter((_, i) => i !== idx))}
                    className="text-slate-400 hover:text-rose-500 p-1"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="flex justify-end gap-2 pt-3 border-t border-slate-200 dark:border-white/[0.08]">
        <button
          type="button"
          onClick={onClose}
          className="px-4 py-2 rounded-xl bg-slate-100 dark:bg-white/[0.06] text-xs font-bold text-slate-700 dark:text-slate-300"
        >
          {dict.cancel}
        </button>
        <button
          type="button"
          onClick={handleSubmit}
          className="px-5 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-extrabold flex items-center gap-1.5"
        >
          <Check className="w-3.5 h-3.5" />
          <span>{dict.addCourse}</span>
        </button>
      </div>
    </ModalShell>
  );
}

/* ============================================================================
   2. EDIT COMPLETED COURSE GRADE MODAL
============================================================================ */
export function EditCompletedModal({
  item,
  state,
  dict,
  onClose,
  onSave,
}: {
  item: CompletedArchiveItem | null;
  state: AppState;
  dict: I18nDict;
  onClose: () => void;
  onSave: (code: string, score: number, term: string) => void;
}) {
  const isAr = state.lang === 'ar';
  const [score, setScore] = useState<number>(item?.finalScore ?? 90);
  const [term, setTerm] = useState<string>(item?.term || getDefaultTermLabel(state.lang));

  if (!item) return null;
  const gInfo = getGradeInfo(score, state.config.scale);

  return (
    <ModalShell
      open={Boolean(item)}
      title={isAr ? 'تعديل درجة المقرر المكتمل' : 'Edit Completed Course Grade'}
      onClose={onClose}
      maxWidth="max-w-md"
    >
      <div className="pb-3 border-b border-slate-200 dark:border-white/[0.08]">
        <p className="text-xs font-extrabold text-amber-600 dark:text-amber-400 font-num">
          {item.code} · {item.ch} {dict.chUnit}
        </p>
        <p className="text-sm font-bold text-slate-900 dark:text-white mt-0.5">
          {isAr ? item.nameAr : item.nameEn || item.nameAr}
        </p>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <label className="block space-y-1">
          <span className="text-xs text-slate-500 dark:text-slate-400">
            {isAr ? 'الدرجة النهائية (من 100)' : 'Final Score (0–100)'}
          </span>
          <input
            type="number"
            min={0}
            max={100}
            step={0.5}
            value={score}
            onChange={(e) => setScore(Math.min(100, Math.max(0, Number(e.target.value) || 0)))}
            className="w-full bg-slate-50 dark:bg-[#0B0E14] border border-slate-200 dark:border-white/10 rounded-xl px-3 py-2.5 text-sm font-extrabold font-num text-slate-900 dark:text-white focus:border-amber-500 focus:outline-none"
          />
        </label>
        <label className="block space-y-1">
          <span className="text-xs text-slate-500 dark:text-slate-400">
            {isAr ? 'الفصل الدراسي' : 'Term'}
          </span>
          <input
            type="text"
            value={term}
            onChange={(e) => setTerm(e.target.value)}
            className="w-full bg-slate-50 dark:bg-[#0B0E14] border border-slate-200 dark:border-white/10 rounded-xl px-3 py-2.5 text-xs font-bold text-slate-900 dark:text-white focus:border-amber-500 focus:outline-none"
          />
        </label>
      </div>

      <div className="flex items-center justify-between py-2.5 px-3.5 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-xs">
        <span className="text-slate-700 dark:text-slate-300">
          {isAr ? 'التقدير والنقاط المحتسبة:' : 'Calculated Grade & Points:'}
        </span>
        <span className="font-extrabold text-emerald-700 dark:text-emerald-400 font-num">
          {gInfo.letter} ({gInfo.points.toFixed(2)})
        </span>
      </div>

      <div className="flex justify-end gap-2 pt-2">
        <button
          type="button"
          onClick={onClose}
          className="px-4 py-2 rounded-xl bg-slate-100 dark:bg-white/[0.06] text-xs font-bold text-slate-700 dark:text-slate-300"
        >
          {dict.cancel}
        </button>
        <button
          type="button"
          onClick={() => {
            onSave(item.code, score, term.trim());
            onClose();
          }}
          className="px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-extrabold"
        >
          {dict.saveChanges}
        </button>
      </div>
    </ModalShell>
  );
}

/* ============================================================================
   3. ADD / EDIT PLAN COURSE MODAL
============================================================================ */
export function PlanCourseModal({
  open,
  editingCourse,
  state,
  dict,
  onClose,
  onSave,
  onToast,
}: {
  open: boolean;
  editingCourse: PlanCourse | null;
  state: AppState;
  dict: I18nDict;
  onClose: () => void;
  onSave: (originalCode: string | null, course: PlanCourse) => void;
  onToast: (msg: string, type?: 'success' | 'error' | 'info') => void;
}) {
  const isAr = state.lang === 'ar';
  const [code, setCode] = useState(editingCourse?.code || '');
  const [nameAr, setNameAr] = useState(editingCourse?.nameAr || '');
  const [nameEn, setNameEn] = useState(editingCourse?.nameEn || '');
  const [ch, setCh] = useState(editingCourse?.ch || 3);
  const [cat, setCat] = useState<CourseCategory>(editingCourse?.cat || 'major');
  const [status, setStatus] = useState<CourseStatus>(editingCourse?.status || 'remaining');
  const [term, setTerm] = useState(editingCourse?.term || '');
  const [prereqStr, setPrereqStr] = useState((editingCourse?.prereqs || []).join(', '));

  const handleSubmit = () => {
    const cleanCode = code.trim().toUpperCase();
    const cleanNameAr = nameAr.trim();
    if (!cleanCode || !cleanNameAr) {
      onToast(isAr ? 'يرجى إدخال رمز واسم المقرر' : 'Enter course code and title', 'error');
      return;
    }

    if (
      !editingCourse &&
      state.plan.some((p) => p.code.toUpperCase() === cleanCode)
    ) {
      onToast(isAr ? 'رمز المقرر موجود مسبقاً في الخطة' : 'Course code already exists', 'error');
      return;
    }

    const prereqs = prereqStr.trim()
      ? prereqStr
          .toUpperCase()
          .split(/[,،]+/)
          .map((s) => s.trim())
          .filter(Boolean)
      : [];

    onSave(editingCourse?.code || null, {
      ...(editingCourse || {}),
      code: cleanCode,
      nameAr: cleanNameAr,
      nameEn: nameEn.trim() || cleanNameAr,
      ch: Math.max(1, Number(ch) || 3),
      cat,
      status,
      term: term.trim(),
      prereqs,
    });
    onClose();
  };

  return (
    <ModalShell
      open={open}
      title={
        editingCourse
          ? isAr
            ? `تعديل المقرر: ${editingCourse.code}`
            : `Edit Course: ${editingCourse.code}`
          : isAr
            ? 'إضافة مقرر إلى الخطة الدراسية'
            : 'Add Course to Degree Plan'
      }
      onClose={onClose}
      maxWidth="max-w-md"
    >
      <div className="grid grid-cols-3 gap-3">
        <label className="block space-y-1">
          <span className="text-xs text-slate-500 dark:text-slate-400">
            {isAr ? 'الرمز' : 'Code'}
          </span>
          <input
            type="text"
            value={code}
            onChange={(e) => setCode(e.target.value)}
            placeholder="SCMT 404"
            className="w-full bg-slate-50 dark:bg-[#0B0E14] border border-slate-200 dark:border-white/10 rounded-xl px-3 py-2 text-xs font-bold uppercase text-slate-900 dark:text-white"
          />
        </label>
        <label className="col-span-2 block space-y-1">
          <span className="text-xs text-slate-500 dark:text-slate-400">
            {isAr ? 'اسم المادة (عربي)' : 'Title (Arabic)'}
          </span>
          <input
            type="text"
            value={nameAr}
            onChange={(e) => setNameAr(e.target.value)}
            className="w-full bg-slate-50 dark:bg-[#0B0E14] border border-slate-200 dark:border-white/10 rounded-xl px-3 py-2 text-xs font-bold text-slate-900 dark:text-white"
          />
        </label>
      </div>

      <label className="block space-y-1">
        <span className="text-xs text-slate-500 dark:text-slate-400">
          {isAr ? 'اسم المادة (English - اختياري)' : 'Title (English)'}
        </span>
        <input
          type="text"
          value={nameEn}
          onChange={(e) => setNameEn(e.target.value)}
          className="w-full bg-slate-50 dark:bg-[#0B0E14] border border-slate-200 dark:border-white/10 rounded-xl px-3 py-2 text-xs font-semibold text-slate-900 dark:text-white"
        />
      </label>

      <div className="grid grid-cols-2 gap-3">
        <label className="block space-y-1">
          <span className="text-xs text-slate-500 dark:text-slate-400">
            {isAr ? 'الساعات' : 'Credits'}
          </span>
          <input
            type="number"
            min={1}
            max={12}
            value={ch}
            onChange={(e) => setCh(Number(e.target.value) || 3)}
            className="w-full bg-slate-50 dark:bg-[#0B0E14] border border-slate-200 dark:border-white/10 rounded-xl px-3 py-2 text-xs font-bold font-num text-slate-900 dark:text-white"
          />
        </label>
        <label className="block space-y-1">
          <span className="text-xs text-slate-500 dark:text-slate-400">
            {isAr ? 'التصنيف' : 'Category'}
          </span>
          <select
            value={cat}
            onChange={(e) => setCat(e.target.value as CourseCategory)}
            className="w-full bg-slate-50 dark:bg-[#0B0E14] border border-slate-200 dark:border-white/10 rounded-xl px-3 py-2 text-xs font-bold text-slate-900 dark:text-white"
          >
            <option value="university">{isAr ? 'متطلبات الجامعة' : 'University'}</option>
            <option value="college">{isAr ? 'متطلبات الكلية' : 'College'}</option>
            <option value="major">{isAr ? 'متطلبات التخصص' : 'Major'}</option>
            <option value="elective">{isAr ? 'اختيارية وتدريب' : 'Elective'}</option>
          </select>
        </label>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <label className="block space-y-1">
          <span className="text-xs text-slate-500 dark:text-slate-400">
            {isAr ? 'الحالة' : 'Status'}
          </span>
          <select
            value={status}
            onChange={(e) => setStatus(e.target.value as CourseStatus)}
            className="w-full bg-slate-50 dark:bg-[#0B0E14] border border-slate-200 dark:border-white/10 rounded-xl px-3 py-2 text-xs font-bold text-slate-900 dark:text-white"
          >
            <option value="remaining">{isAr ? 'متبقية' : 'Remaining'}</option>
            <option value="current">{isAr ? 'مسجلة حالياً' : 'Current'}</option>
            <option value="completed">{isAr ? 'مكتملة' : 'Completed'}</option>
            <option value="withdrawn">{isAr ? 'منسحب W' : 'Withdrawn'}</option>
            <option value="retake">{isAr ? 'إعادة' : 'Retake'}</option>
          </select>
        </label>
        <label className="block space-y-1">
          <span className="text-xs text-slate-500 dark:text-slate-400">
            {isAr ? 'الفصل (اختياري)' : 'Term (Optional)'}
          </span>
          <input
            type="text"
            value={term}
            onChange={(e) => setTerm(e.target.value)}
            placeholder={getDefaultTermLabel(state.lang)}
            className="w-full bg-slate-50 dark:bg-[#0B0E14] border border-slate-200 dark:border-white/10 rounded-xl px-3 py-2 text-xs font-semibold text-slate-900 dark:text-white"
          />
        </label>
      </div>

      <label className="block space-y-1">
        <span className="text-xs text-slate-500 dark:text-slate-400">
          {isAr ? 'المتطلب السابق (افصل بفاصلة)' : 'Prerequisites (comma-separated)'}
        </span>
        <input
          type="text"
          value={prereqStr}
          onChange={(e) => setPrereqStr(e.target.value)}
          placeholder="SCMT 201, MATH 110"
          className="w-full bg-slate-50 dark:bg-[#0B0E14] border border-slate-200 dark:border-white/10 rounded-xl px-3 py-2 text-xs font-bold uppercase text-slate-900 dark:text-white"
        />
      </label>

      <div className="flex justify-end gap-2 pt-3 border-t border-slate-200 dark:border-white/[0.08]">
        <button
          type="button"
          onClick={onClose}
          className="px-4 py-2 rounded-xl bg-slate-100 dark:bg-white/[0.06] text-xs font-bold text-slate-700 dark:text-slate-300"
        >
          {dict.cancel}
        </button>
        <button
          type="button"
          onClick={handleSubmit}
          className="px-5 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-extrabold"
        >
          {dict.saveChanges}
        </button>
      </div>
    </ModalShell>
  );
}

/* ============================================================================
   4. BULK IMPORT MODAL
============================================================================ */
export function BulkImportModal({
  open,
  state,
  dict,
  onClose,
  onImportCourses,
}: {
  open: boolean;
  state: AppState;
  dict: I18nDict;
  onClose: () => void;
  onImportCourses: (courses: PlanCourse[]) => void;
}) {
  const isAr = state.lang === 'ar';
  const [text, setText] = useState('');

  const handleImport = () => {
    const lines = text
      .split('\n')
      .map((l) => l.trim())
      .filter(Boolean);
    const existing = new Set(state.plan.map((p) => p.code.toUpperCase()));
    const parsed: PlanCourse[] = [];

    for (const line of lines) {
      const delimiter = line.includes('|') ? '|' : line.includes('\t') ? '\t' : ',';
      const parts = line.split(delimiter).map((p) => p.trim());
      if (parts.length >= 2) {
        const code = parts[0].toUpperCase();
        const name = parts[1];
        const ch = Math.max(1, Number(parts[2]) || 3);
        const prereqRaw = parts.slice(3).join(', ').toUpperCase();
        const prereqs =
          !prereqRaw || prereqRaw === 'لا يوجد' || prereqRaw === 'NONE' || prereqRaw === '-'
            ? []
            : prereqRaw
                .split(/[,،+]+/)
                .map((s) => s.trim())
                .filter(Boolean);

        if (code && name && !existing.has(code)) {
          existing.add(code);
          parsed.push({
            code,
            nameAr: name,
            nameEn: name,
            ch,
            cat: 'major',
            prereqs,
            status: 'remaining',
            term: '',
          });
        }
      }
    }

    onImportCourses(parsed);
    setText('');
    onClose();
  };

  return (
    <ModalShell
      open={open}
      title={isAr ? 'الاستيراد الذكي للمواد' : 'Smart Bulk Course Import'}
      subtitle={
        isAr
          ? 'الصق قائمة المواد بصيغة: رمز المادة, اسم المادة, الساعات, المتطلب السابق (سطر لكل مادة)'
          : 'Paste lines formatted as: Code, Title, Credits, Prerequisite (one per line)'
      }
      onClose={onClose}
    >
      <textarea
        rows={6}
        value={text}
        onChange={(e) => setText(e.target.value)}
        placeholder={'SCMT 404, الخدمات اللوجستية الرقمية, 3, SCMT 201\nLAWC 415, قانون الأعمال, 3, لا يوجد'}
        className="w-full bg-slate-50 dark:bg-[#0B0E14] border border-slate-200 dark:border-white/10 rounded-xl p-3.5 text-xs text-slate-900 dark:text-white focus:border-amber-500 focus:outline-none"
      />
      <div className="flex justify-end gap-2">
        <button
          type="button"
          onClick={onClose}
          className="px-4 py-2 rounded-xl bg-slate-100 dark:bg-white/[0.06] text-xs font-bold text-slate-700 dark:text-slate-300"
        >
          {dict.cancel}
        </button>
        <button
          type="button"
          onClick={handleImport}
          className="px-5 py-2 rounded-xl bg-sky-600 hover:bg-sky-500 text-white text-xs font-extrabold"
        >
          {isAr ? 'استيراد الآن' : 'Import Now'}
        </button>
      </div>
    </ModalShell>
  );
}

/* ============================================================================
   5. SETTINGS MODAL
============================================================================ */
export function SettingsModal({
  open,
  state,
  dict,
  onClose,
  onSaveConfig,
  onToggleTheme,
  onRequestClearData,
  onLoadLusailPlan,
  onStartBlankPlan,
  onOpenCurriculum,
  onOpenAcademicRecord,
}: {
  open: boolean;
  state: AppState;
  dict: I18nDict;
  onClose: () => void;
  onSaveConfig: (config: UniversityConfig, privacyMode: boolean) => void;
  onToggleTheme: () => void;
  onRequestClearData: () => void;
  onLoadLusailPlan: () => void;
  onStartBlankPlan: () => void;
  onOpenCurriculum: () => void;
  onOpenAcademicRecord: () => void;
}) {
  const isAr = state.lang === 'ar';
  const [cfg, setCfg] = useState<UniversityConfig>(state.config);
  const [privacyMode, setPrivacyMode] = useState(state.privacyMode);

  const applyPreset = (key: 'lusail' | 'qu' | 'intl') => {
    setCfg(structuredClone(UNIVERSITY_PRESETS[key]));
  };

  return (
    <ModalShell
      open={open}
      title={isAr ? 'إعدادات الجامعة ونظام التقدير' : 'University & Grading Settings'}
      onClose={onClose}
    >
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
        <button
          type="button"
          onClick={() => {
            onClose();
            onOpenCurriculum();
          }}
          className="p-3 rounded-xl bg-sky-500/10 hover:bg-sky-500/15 border border-sky-500/20 text-sky-700 dark:text-sky-300 text-xs font-extrabold flex items-center justify-center gap-2 transition-colors"
        >
          <BookOpen className="w-4 h-4" />
          <span>{dict.curriculumLibrary}</span>
        </button>
        <button
          type="button"
          onClick={() => {
            onClose();
            onOpenAcademicRecord();
          }}
          className="p-3 rounded-xl bg-amber-500/10 hover:bg-amber-500/15 border border-amber-500/20 text-amber-700 dark:text-amber-300 text-xs font-extrabold flex items-center justify-center gap-2 transition-colors"
        >
          <FolderOpen className="w-4 h-4" />
          <span>{dict.academicRecord}</span>
        </button>
      </div>

      {/* Presets */}
      <div className="space-y-2">
        <p className="text-xs font-bold text-slate-600 dark:text-slate-400">
          {isAr ? 'قوالب الجامعات الجاهزة' : 'University Presets'}
        </p>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
          <button
            type="button"
            onClick={() => applyPreset('lusail')}
            className="p-3 rounded-xl bg-slate-50 dark:bg-[#0B0E14] border border-amber-500/30 text-start hover:border-amber-500 transition-colors"
          >
            <p className="text-xs font-extrabold text-amber-600 dark:text-amber-400">جامعة لوسيل</p>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">سلاسل الإمداد · 120</p>
          </button>
          <button
            type="button"
            onClick={() => applyPreset('qu')}
            className="p-3 rounded-xl bg-slate-50 dark:bg-[#0B0E14] border border-slate-200 dark:border-white/10 text-start hover:border-sky-500 transition-colors"
          >
            <p className="text-xs font-extrabold text-sky-600 dark:text-sky-400">جامعة قطر (QU)</p>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">نظام 4.00 القياسي</p>
          </button>
          <button
            type="button"
            onClick={() => applyPreset('intl')}
            className="p-3 rounded-xl bg-slate-50 dark:bg-[#0B0E14] border border-slate-200 dark:border-white/10 text-start hover:border-emerald-500 transition-colors"
          >
            <p className="text-xs font-extrabold text-emerald-600 dark:text-emerald-400">جامعات دولية</p>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">نظام A- / B+</p>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <label className="block space-y-1">
          <span className="text-xs text-slate-500 dark:text-slate-400">
            {isAr ? 'الجامعة (عربي)' : 'University (AR)'}
          </span>
          <input
            type="text"
            value={cfg.uniNameAr}
            onChange={(e) => setCfg({ ...cfg, uniNameAr: e.target.value })}
            className="w-full bg-slate-50 dark:bg-[#0B0E14] border border-slate-200 dark:border-white/10 rounded-xl px-3 py-2 text-xs font-bold text-slate-900 dark:text-white"
          />
        </label>
        <label className="block space-y-1">
          <span className="text-xs text-slate-500 dark:text-slate-400">
            {isAr ? 'الجامعة (English)' : 'University (EN)'}
          </span>
          <input
            type="text"
            value={cfg.uniNameEn}
            onChange={(e) => setCfg({ ...cfg, uniNameEn: e.target.value })}
            className="w-full bg-slate-50 dark:bg-[#0B0E14] border border-slate-200 dark:border-white/10 rounded-xl px-3 py-2 text-xs font-bold text-slate-900 dark:text-white"
          />
        </label>
        <label className="block space-y-1">
          <span className="text-xs text-slate-500 dark:text-slate-400">
            {isAr ? 'التخصص (عربي)' : 'Major (AR)'}
          </span>
          <input
            type="text"
            value={cfg.majorNameAr}
            onChange={(e) => setCfg({ ...cfg, majorNameAr: e.target.value })}
            className="w-full bg-slate-50 dark:bg-[#0B0E14] border border-slate-200 dark:border-white/10 rounded-xl px-3 py-2 text-xs font-bold text-slate-900 dark:text-white"
          />
        </label>
        <label className="block space-y-1">
          <span className="text-xs text-slate-500 dark:text-slate-400">
            {isAr ? 'التخصص (English)' : 'Major (EN)'}
          </span>
          <input
            type="text"
            value={cfg.majorNameEn}
            onChange={(e) => setCfg({ ...cfg, majorNameEn: e.target.value })}
            className="w-full bg-slate-50 dark:bg-[#0B0E14] border border-slate-200 dark:border-white/10 rounded-xl px-3 py-2 text-xs font-bold text-slate-900 dark:text-white"
          />
        </label>
        <label className="block space-y-1">
          <span className="text-xs text-slate-500 dark:text-slate-400">
            {isAr ? 'إجمالي ساعات التخرج' : 'Total Credits'}
          </span>
          <input
            type="number"
            min={1}
            max={300}
            value={cfg.totalCh}
            onChange={(e) => setCfg({ ...cfg, totalCh: Number(e.target.value) || 120 })}
            className="w-full bg-slate-50 dark:bg-[#0B0E14] border border-slate-200 dark:border-white/10 rounded-xl px-3 py-2 text-xs font-bold font-num text-slate-900 dark:text-white"
          />
        </label>
        <label className="block space-y-1">
          <span className="text-xs text-slate-500 dark:text-slate-400">
            {isAr ? 'سلم التقديرات' : 'Grading Scale'}
          </span>
          <select
            value={cfg.scale}
            onChange={(e) => setCfg({ ...cfg, scale: e.target.value as GradingScale })}
            className="w-full bg-slate-50 dark:bg-[#0B0E14] border border-slate-200 dark:border-white/10 rounded-xl px-3 py-2 text-xs font-bold text-slate-900 dark:text-white"
          >
            <option value="standard">4.00 القياسي (A, B+, B...)</option>
            <option value="minus">4.00 بالـ Minus (A, A-, B+...)</option>
          </select>
        </label>
        <label className="block space-y-1">
          <span className="text-xs text-slate-500 dark:text-slate-400">
            {isAr ? 'ساعات التدريب الميداني' : 'Internship Milestone (CH)'}
          </span>
          <input
            type="number"
            min={0}
            max={300}
            value={cfg.internshipCh}
            onChange={(e) => setCfg({ ...cfg, internshipCh: Number(e.target.value) || 0 })}
            className="w-full bg-slate-50 dark:bg-[#0B0E14] border border-slate-200 dark:border-white/10 rounded-xl px-3 py-2 text-xs font-bold font-num text-slate-900 dark:text-white"
          />
        </label>
        <label className="block space-y-1">
          <span className="text-xs text-slate-500 dark:text-slate-400">
            {isAr ? 'حد الغياب المسموح (%)' : 'Max Absence Limit (%)'}
          </span>
          <input
            type="number"
            min={0}
            max={100}
            value={cfg.absenceLimit}
            onChange={(e) => setCfg({ ...cfg, absenceLimit: Number(e.target.value) || 25 })}
            className="w-full bg-slate-50 dark:bg-[#0B0E14] border border-slate-200 dark:border-white/10 rounded-xl px-3 py-2 text-xs font-bold font-num text-slate-900 dark:text-white"
          />
        </label>
      </div>

      {/* Privacy & Quick Actions */}
      <div className="pt-4 border-t border-slate-200 dark:border-white/[0.08] space-y-3">
        <div className="flex items-start gap-2.5 text-xs text-slate-600 dark:text-slate-300">
          <ShieldCheck className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
          <p className="leading-relaxed">
            {isAr
              ? 'جميع بياناتك الأكاديمية ودرجاتك محفوظة محلياً على جهازك فقط بنسبة 100% ولا تُرسل لأي خادم خارجي.'
              : 'All your academic records and grades are stored 100% locally on this device.'}
          </p>
        </div>

        <label className="flex items-center justify-between text-xs font-semibold text-slate-700 dark:text-slate-200 cursor-pointer">
          <span>{isAr ? 'تفعيل وضع الخصوصية المحلي' : 'Local-first privacy mode'}</span>
          <input
            type="checkbox"
            checked={privacyMode}
            onChange={(e) => setPrivacyMode(e.target.checked)}
            className="accent-amber-500 w-4 h-4"
          />
        </label>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          <button
            type="button"
            onClick={onToggleTheme}
            className="py-2 px-3 rounded-xl bg-slate-100 dark:bg-white/[0.06] text-xs font-bold text-slate-800 dark:text-slate-200 flex items-center justify-center gap-2"
          >
            {state.theme === 'dark' ? <Sun className="w-3.5 h-3.5" /> : <Moon className="w-3.5 h-3.5" />}
            <span>{state.theme === 'dark' ? dict.lightMode : dict.darkMode}</span>
          </button>
          <button
            type="button"
            onClick={() => {
              onLoadLusailPlan();
              onClose();
            }}
            className="py-2 px-3 rounded-xl bg-amber-500/12 text-amber-700 dark:text-amber-400 text-xs font-bold"
          >
            {isAr ? 'تحميل خطة لوسيل (120 س)' : 'Load Lusail Plan (120 CH)'}
          </button>
          <button
            type="button"
            onClick={() => {
              onStartBlankPlan();
              onClose();
            }}
            className="py-2 px-3 rounded-xl bg-slate-100 dark:bg-white/[0.06] text-slate-700 dark:text-slate-300 text-xs font-bold"
          >
            {isAr ? 'البدء بخطة فارغة مخصصة' : 'Start Blank Custom Plan'}
          </button>
          <button
            type="button"
            onClick={() => {
              onClose();
              onRequestClearData();
            }}
            className="py-2 px-3 rounded-xl bg-rose-500/12 text-rose-600 dark:text-rose-400 text-xs font-bold flex items-center justify-center gap-1.5"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>{isAr ? 'مسح كل البيانات المحلية' : 'Clear Local Data'}</span>
          </button>
        </div>
      </div>

      <div className="flex justify-end gap-2 pt-3 border-t border-slate-200 dark:border-white/[0.08]">
        <button
          type="button"
          onClick={onClose}
          className="px-4 py-2 rounded-xl bg-slate-100 dark:bg-white/[0.06] text-xs font-bold text-slate-700 dark:text-slate-300"
        >
          {dict.cancel}
        </button>
        <button
          type="button"
          onClick={() => {
            onSaveConfig(cfg, privacyMode);
            onClose();
          }}
          className="px-5 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-extrabold flex items-center gap-1.5"
        >
          <Settings className="w-3.5 h-3.5" />
          <span>{dict.saveChanges}</span>
        </button>
      </div>
    </ModalShell>
  );
}

/* ============================================================================
   6. CURRICULUM LIBRARY MODAL (PDF / CSV / TXT PARSER)
============================================================================ */
export function CurriculumModal({
  open,
  state,
  onClose,
  onSaveCurriculum,
  onActivateProfile,
  onToast,
}: {
  open: boolean;
  state: AppState;
  onClose: () => void;
  onSaveCurriculum: (info: {
    university: string;
    college: string;
    major: string;
    fileName: string;
    courses: PlanCourse[];
  }) => void;
  onActivateProfile: (id: string) => void;
  onToast: (msg: string, type?: 'success' | 'error' | 'info') => void;
}) {
  const isAr = state.lang === 'ar';
  const [statusMsg, setStatusMsg] = useState('');
  const [statusErr, setStatusErr] = useState(false);
  const [university, setUniversity] = useState('');
  const [college, setCollege] = useState('');
  const [major, setMajor] = useState('');
  const [pendingFile, setPendingFile] = useState<{ fileName: string; courses: PlanCourse[] } | null>(
    null
  );

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setStatusErr(false);
    setStatusMsg(isAr ? 'جاري قراءة الملف واستخراج المقررات...' : 'Parsing curriculum file...');
    try {
      if (file.size > 20 * 1024 * 1024) {
        throw new Error(isAr ? 'الملف أكبر من 20 ميجابايت' : 'File exceeds 20 MB limit');
      }
      const raw = await extractCurriculumFileText(file);
      const courses = parseCurriculumText(raw);
      setPendingFile({ fileName: file.name, courses });
      if (!university) setUniversity(isAr ? 'جامعة جديدة' : 'New University');
      setStatusMsg(
        isAr
          ? `تم استخراج ${courses.length} مقررًا. راجع البيانات ثم اعتمدها.`
          : `Extracted ${courses.length} courses. Review and confirm below.`
      );
    } catch (err) {
      setStatusErr(true);
      setStatusMsg(
        isAr
          ? `تعذر قراءة الملف: ${err instanceof Error ? err.message : 'خطأ غير معروف'}`
          : `Failed to parse file: ${err instanceof Error ? err.message : 'Unknown error'}`
      );
    }
    e.target.value = '';
  };

  const handleConfirmCurriculum = () => {
    if (!pendingFile || pendingFile.courses.length === 0) {
      onToast(
        isAr ? 'لا توجد مواد صالحة للاعتماد؛ جرّب PDF نصياً أو ملف CSV' : 'No courses detected',
        'error'
      );
      return;
    }
    onSaveCurriculum({
      university: university.trim() || (isAr ? 'جامعة جديدة' : 'New University'),
      college: college.trim() || (isAr ? 'كلية عامة' : 'General College'),
      major: major.trim() || (isAr ? 'تخصص مستورد' : 'Imported Major'),
      fileName: pendingFile.fileName,
      courses: pendingFile.courses,
    });
    setPendingFile(null);
    setUniversity('');
    setCollege('');
    setMajor('');
    setStatusMsg('');
    onClose();
  };

  return (
    <ModalShell
      open={open}
      title={isAr ? 'مكتبة الخطط والتخصصات' : 'Curriculum Library'}
      subtitle={
        isAr
          ? 'ارفع ملف توصيف جامعي (PDF نصي أو CSV أو TXT) لبناء خطتك التفاعلية تلقائياً'
          : 'Upload a syllabus or degree plan (text PDF, CSV, or TXT) to build your interactive roadmap'
      }
      onClose={onClose}
      maxWidth="max-w-2xl"
    >
      <div className="p-4 rounded-xl bg-slate-50 dark:bg-[#0B0E14] border border-slate-200 dark:border-white/10 space-y-3">
        <label className="block text-xs font-bold text-sky-600 dark:text-sky-400">
          {isAr ? 'رفع ملف التوصيف الجامعي' : 'Upload Curriculum File'}
        </label>
        <input
          type="file"
          accept="application/pdf,.pdf,.txt,.csv,text/plain,text/csv"
          onChange={handleFileChange}
          className="w-full text-xs text-slate-600 dark:text-slate-300 file:me-3 file:px-3.5 file:py-2 file:rounded-xl file:border-0 file:bg-sky-600 file:text-white file:font-bold file:cursor-pointer"
        />
        {statusMsg && (
          <p
            className={`text-xs font-medium ${
              statusErr ? 'text-rose-600 dark:text-rose-400' : 'text-slate-600 dark:text-slate-300'
            }`}
          >
            {statusMsg}
          </p>
        )}
      </div>

      {pendingFile && (
        <div className="space-y-3 pt-2">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            <input
              type="text"
              value={university}
              onChange={(e) => setUniversity(e.target.value)}
              placeholder={isAr ? 'اسم الجامعة' : 'University'}
              className="bg-slate-50 dark:bg-[#0B0E14] border border-slate-200 dark:border-white/10 rounded-xl px-3 py-2 text-xs text-slate-900 dark:text-white"
            />
            <input
              type="text"
              value={college}
              onChange={(e) => setCollege(e.target.value)}
              placeholder={isAr ? 'اسم الكلية' : 'College'}
              className="bg-slate-50 dark:bg-[#0B0E14] border border-slate-200 dark:border-white/10 rounded-xl px-3 py-2 text-xs text-slate-900 dark:text-white"
            />
            <input
              type="text"
              value={major}
              onChange={(e) => setMajor(e.target.value)}
              placeholder={isAr ? 'اسم التخصص' : 'Major'}
              className="bg-slate-50 dark:bg-[#0B0E14] border border-slate-200 dark:border-white/10 rounded-xl px-3 py-2 text-xs text-slate-900 dark:text-white"
            />
          </div>

          <div className="max-h-52 overflow-y-auto divide-y divide-slate-200/70 dark:divide-white/[0.06] border border-slate-200 dark:border-white/[0.08] rounded-xl px-3">
            {pendingFile.courses.slice(0, 60).map((c) => (
              <div key={c.code} className="py-2 flex items-center justify-between gap-2 text-xs">
                <span className="truncate">
                  <strong className="text-amber-600 dark:text-amber-400 font-num me-1.5">
                    {c.code}
                  </strong>
                  <span className="text-slate-700 dark:text-slate-200">{c.nameAr}</span>
                </span>
                <span className="text-slate-500 font-num shrink-0">{c.ch} CH</span>
              </div>
            ))}
          </div>

          <button
            type="button"
            onClick={handleConfirmCurriculum}
            className="w-full py-2.5 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-extrabold"
          >
            {isAr ? 'اعتماد الخطة وتفعيلها الآن' : 'Confirm & Activate Curriculum'}
          </button>
        </div>
      )}

      {/* Existing Profiles */}
      <div className="space-y-2.5 pt-2">
        <h4 className="text-xs font-extrabold text-slate-700 dark:text-slate-300">
          {isAr ? 'الخطط المتوفرة في مكتبتك' : 'Available Curricula'}
        </h4>
        <div className="divide-y divide-slate-200/80 dark:divide-white/[0.07] border border-slate-200 dark:border-white/[0.08] rounded-xl px-4">
          {(state.curriculumProfiles.length > 0
            ? state.curriculumProfiles
            : [BUILTIN_LUSAIL_PROFILE]
          ).map((p) => {
            const active = p.id === state.activeCurriculumId;
            return (
              <div key={p.id} className="py-3 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-sm font-bold text-slate-900 dark:text-white truncate">
                    {isAr ? p.major : p.majorEn || p.major}
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                    {isAr ? p.university : p.universityEn || p.university} · {p.courses.length}{' '}
                    {isAr ? 'مقرر' : 'courses'}
                    {p.sharedCourseCodes?.length
                      ? ` · ${p.sharedCourseCodes.length} ${isAr ? 'مشتركة' : 'shared'}`
                      : ''}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    onActivateProfile(p.id);
                    onClose();
                  }}
                  className={`px-3.5 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap shrink-0 transition-colors ${
                    active
                      ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-400'
                      : 'bg-slate-100 dark:bg-white/[0.07] hover:bg-amber-500 hover:text-slate-950 text-slate-700 dark:text-slate-200'
                  }`}
                >
                  {active ? (isAr ? 'مفعلة' : 'Active') : isAr ? 'استخدام' : 'Activate'}
                </button>
              </div>
            );
          })}
        </div>
      </div>
    </ModalShell>
  );
}

/* ============================================================================
   7. ACADEMIC RECORD & PROGRAMS MODAL
============================================================================ */
export function AcademicRecordModal({
  open,
  state,
  onClose,
  onAddRecord,
  onAddProgram,
  onApplyMatches,
  onToast,
}: {
  open: boolean;
  state: AppState;
  onClose: () => void;
  onAddRecord: (entry: {
    code: string;
    name: string;
    credits: number;
    grade: string;
    term: string;
    sourceProgram: string;
  }) => void;
  onAddProgram: (entry: { name: string; type: string; requiredCredits: number }) => void;
  onApplyMatches: (programId: string) => void;
  onToast: (msg: string, type?: 'success' | 'error' | 'info') => void;
}) {
  const isAr = state.lang === 'ar';
  const [recCode, setRecCode] = useState('');
  const [recName, setRecName] = useState('');
  const [recCredits, setRecCredits] = useState(3);
  const [recGrade, setRecGrade] = useState('A');
  const [recTerm, setRecTerm] = useState('');
  const [recSource, setRecSource] = useState('');

  const [progName, setProgName] = useState('');
  const [progType, setProgType] = useState('بكالوريوس');
  const [progCredits, setProgCredits] = useState(30);

  const handleAddRec = () => {
    const code = recCode.trim().toUpperCase();
    const name = recName.trim();
    if (!code || !name) {
      onToast(isAr ? 'أدخل رمز المادة واسمها' : 'Enter course code and title', 'error');
      return;
    }
    if (state.academicRecord.some((r) => r.code === code)) {
      onToast(isAr ? 'المادة موجودة في السجل مسبقاً' : 'Course already in record', 'error');
      return;
    }
    onAddRecord({
      code,
      name,
      credits: Math.min(30, Math.max(1, Number(recCredits) || 3)),
      grade: recGrade.trim().toUpperCase(),
      term: recTerm.trim(),
      sourceProgram: recSource.trim(),
    });
    setRecCode('');
    setRecName('');
    setRecTerm('');
    setRecSource('');
  };

  const handleAddProg = () => {
    const name = progName.trim();
    if (!name) {
      onToast(isAr ? 'أدخل اسم البرنامج' : 'Enter program name', 'error');
      return;
    }
    onAddProgram({
      name,
      type: progType,
      requiredCredits: Math.min(500, Math.max(1, Number(progCredits) || 30)),
    });
    setProgName('');
  };

  return (
    <ModalShell
      open={open}
      title={isAr ? 'السجل الأكاديمي والبرامج الإضافية' : 'Academic Record & Programs'}
      subtitle={
        isAr
          ? 'وثّق المقررات التي درستها سابقاً وطابقها تلقائياً مع أي برنامج أو شهادة جديدة'
          : 'Log previously completed courses and match transfer credits across programs'
      }
      onClose={onClose}
      maxWidth="max-w-2xl"
    >
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="p-4 rounded-xl bg-slate-50 dark:bg-[#0B0E14] border border-slate-200 dark:border-white/10 space-y-2.5">
          <h4 className="text-xs font-extrabold text-slate-900 dark:text-white">
            {isAr ? 'إضافة مادة منجزة للسجل' : 'Add Completed Course'}
          </h4>
          <input
            value={recCode}
            onChange={(e) => setRecCode(e.target.value)}
            placeholder={isAr ? 'الرمز (مثال: MATH 110)' : 'Code (e.g., MATH 110)'}
            className="w-full bg-white dark:bg-[#12161F] border border-slate-200 dark:border-white/10 rounded-lg px-3 py-2 text-xs uppercase text-slate-900 dark:text-white"
          />
          <input
            value={recName}
            onChange={(e) => setRecName(e.target.value)}
            placeholder={isAr ? 'اسم المادة' : 'Course Title'}
            className="w-full bg-white dark:bg-[#12161F] border border-slate-200 dark:border-white/10 rounded-lg px-3 py-2 text-xs text-slate-900 dark:text-white"
          />
          <div className="grid grid-cols-2 gap-2">
            <input
              type="number"
              min={1}
              max={30}
              value={recCredits}
              onChange={(e) => setRecCredits(Number(e.target.value) || 3)}
              className="bg-white dark:bg-[#12161F] border border-slate-200 dark:border-white/10 rounded-lg px-3 py-2 text-xs font-num text-slate-900 dark:text-white"
            />
            <input
              value={recGrade}
              onChange={(e) => setRecGrade(e.target.value)}
              placeholder="A"
              className="bg-white dark:bg-[#12161F] border border-slate-200 dark:border-white/10 rounded-lg px-3 py-2 text-xs uppercase text-slate-900 dark:text-white"
            />
          </div>
          <div className="grid grid-cols-2 gap-2">
            <input
              value={recTerm}
              onChange={(e) => setRecTerm(e.target.value)}
              placeholder={isAr ? 'الفصل' : 'Term'}
              className="bg-white dark:bg-[#12161F] border border-slate-200 dark:border-white/10 rounded-lg px-3 py-2 text-xs text-slate-900 dark:text-white"
            />
            <input
              value={recSource}
              onChange={(e) => setRecSource(e.target.value)}
              placeholder={isAr ? 'البرنامج السابق' : 'Prior Program'}
              className="bg-white dark:bg-[#12161F] border border-slate-200 dark:border-white/10 rounded-lg px-3 py-2 text-xs text-slate-900 dark:text-white"
            />
          </div>
          <button
            type="button"
            onClick={handleAddRec}
            className="w-full py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-extrabold flex items-center justify-center gap-1"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>{isAr ? 'إضافة للسجل' : 'Add to Record'}</span>
          </button>
        </div>

        <div className="p-4 rounded-xl bg-slate-50 dark:bg-[#0B0E14] border border-slate-200 dark:border-white/10 space-y-2.5">
          <h4 className="text-xs font-extrabold text-slate-900 dark:text-white">
            {isAr ? 'إضافة برنامج أو شهادة' : 'Add Program / Certificate'}
          </h4>
          <input
            value={progName}
            onChange={(e) => setProgName(e.target.value)}
            placeholder={isAr ? 'مثال: شهادة إدارة المخاطر' : 'e.g., Risk Management Certificate'}
            className="w-full bg-white dark:bg-[#12161F] border border-slate-200 dark:border-white/10 rounded-lg px-3 py-2 text-xs text-slate-900 dark:text-white"
          />
          <select
            value={progType}
            onChange={(e) => setProgType(e.target.value)}
            className="w-full bg-white dark:bg-[#12161F] border border-slate-200 dark:border-white/10 rounded-lg px-3 py-2 text-xs text-slate-900 dark:text-white"
          >
            <option value="بكالوريوس">{isAr ? 'بكالوريوس' : 'Bachelor'}</option>
            <option value="ماجستير">{isAr ? 'ماجستير' : 'Master'}</option>
            <option value="دبلوم">{isAr ? 'دبلوم' : 'Diploma'}</option>
            <option value="شهادة">{isAr ? 'شهادة مهنية' : 'Certificate'}</option>
          </select>
          <input
            type="number"
            min={1}
            max={500}
            value={progCredits}
            onChange={(e) => setProgCredits(Number(e.target.value) || 30)}
            className="w-full bg-white dark:bg-[#12161F] border border-slate-200 dark:border-white/10 rounded-lg px-3 py-2 text-xs font-num text-slate-900 dark:text-white"
          />
          <button
            type="button"
            onClick={handleAddProg}
            className="w-full py-2 rounded-xl bg-sky-600 hover:bg-sky-500 text-white text-xs font-extrabold"
          >
            {isAr ? 'حفظ البرنامج' : 'Save Program'}
          </button>
        </div>
      </div>

      {state.programs.length > 0 && (
        <div className="space-y-2">
          <h4 className="text-xs font-extrabold text-slate-700 dark:text-slate-300">
            {isAr ? 'البرامج المسجلة' : 'Programs'}
          </h4>
          <div className="space-y-2">
            {state.programs.map((p) => (
              <div
                key={p.id}
                className="p-3 rounded-xl bg-slate-50 dark:bg-[#0B0E14] border border-slate-200 dark:border-white/[0.08] flex items-center justify-between gap-3"
              >
                <div className="text-xs">
                  <p className="font-bold text-slate-900 dark:text-white">{p.name}</p>
                  <p className="text-slate-500 dark:text-slate-400">
                    {p.type} · {p.requiredCredits} CH · {p.matchedCodes.length}{' '}
                    {isAr ? 'مواد مطابقة' : 'matched'}
                  </p>
                </div>
                {p.matchedCodes.length > 0 && (
                  <button
                    type="button"
                    onClick={() => onApplyMatches(p.id)}
                    className="px-3 py-1.5 rounded-lg bg-emerald-600 text-white text-xs font-bold whitespace-nowrap"
                  >
                    {isAr ? 'احتساب في الخطة' : 'Apply Credits'}
                  </button>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="space-y-2">
        <h4 className="text-xs font-extrabold text-slate-700 dark:text-slate-300">
          {isAr
            ? `المواد الموثقة (${state.academicRecord.length})`
            : `Recorded Courses (${state.academicRecord.length})`}
        </h4>
        {state.academicRecord.length === 0 ? (
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {isAr ? 'لا توجد مواد في السجل بعد.' : 'No recorded courses yet.'}
          </p>
        ) : (
          <div className="max-h-44 overflow-y-auto divide-y divide-slate-200/70 dark:divide-white/[0.07] border border-slate-200 dark:border-white/[0.08] rounded-xl px-3">
            {state.academicRecord.map((c) => (
              <div key={c.id} className="py-2 flex items-center justify-between text-xs">
                <span>
                  <strong className="text-amber-600 dark:text-amber-400 font-num me-1.5">
                    {c.code}
                  </strong>
                  <span className="text-slate-800 dark:text-slate-200">{c.name}</span>
                </span>
                <span className="text-slate-500 font-num">
                  {c.credits} CH · {c.grade || '—'}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </ModalShell>
  );
}

/* ============================================================================
   8. BACKUP & EXPORT MODAL
============================================================================ */
export function BackupModal({
  open,
  state,
  onClose,
  onExportJson,
  onImportJson,
  onExportCsv,
}: {
  open: boolean;
  state: AppState;
  onClose: () => void;
  onExportJson: () => void;
  onImportJson: (file: File) => void;
  onExportCsv: () => void;
}) {
  const isAr = state.lang === 'ar';
  const lastBackupText = state.lastBackupAt
    ? new Date(state.lastBackupAt).toLocaleString(isAr ? 'ar-SA' : 'en-US')
    : isAr
      ? 'لم يتم إنشاء نسخة خارجية بعد'
      : 'No external backup exported yet';

  return (
    <ModalShell
      open={open}
      title={isAr ? 'النسخ الاحتياطي وتصدير البيانات' : 'Backup & Data Export'}
      onClose={onClose}
      maxWidth="max-w-md"
    >
      <p className="text-xs text-slate-600 dark:text-slate-300 bg-slate-50 dark:bg-[#0B0E14] border border-slate-200 dark:border-white/[0.08] rounded-xl p-3">
        {isAr ? `آخر نسخة خارجية: ${lastBackupText}` : `Last external backup: ${lastBackupText}`}
      </p>

      <div className="space-y-2.5">
        <button
          type="button"
          onClick={onExportJson}
          className="w-full p-3.5 rounded-xl bg-slate-50 dark:bg-[#0B0E14] hover:border-amber-500/50 border border-slate-200 dark:border-white/[0.08] flex items-center justify-between transition-colors"
        >
          <span className="flex items-center gap-3 text-xs font-bold text-slate-900 dark:text-white">
            <FileCode2 className="w-4 h-4 text-amber-500" />
            <span>{isAr ? 'تصدير نسخة احتياطية كاملة (JSON)' : 'Export Full Backup (JSON)'}</span>
          </span>
          <Download className="w-4 h-4 text-slate-400" />
        </button>

        <label className="w-full p-3.5 rounded-xl bg-slate-50 dark:bg-[#0B0E14] hover:border-sky-500/50 border border-slate-200 dark:border-white/[0.08] flex items-center justify-between cursor-pointer transition-colors">
          <span className="flex items-center gap-3 text-xs font-bold text-slate-900 dark:text-white">
            <Upload className="w-4 h-4 text-sky-500" />
            <span>{isAr ? 'استعادة من ملف نسخة احتياطية (JSON)' : 'Restore from Backup (JSON)'}</span>
          </span>
          <input
            type="file"
            accept=".json,application/json"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) onImportJson(file);
              e.target.value = '';
            }}
            className="hidden"
          />
          <FolderOpen className="w-4 h-4 text-slate-400" />
        </label>

        <button
          type="button"
          onClick={onExportCsv}
          className="w-full p-3.5 rounded-xl bg-slate-50 dark:bg-[#0B0E14] hover:border-emerald-500/50 border border-slate-200 dark:border-white/[0.08] flex items-center justify-between transition-colors"
        >
          <span className="flex items-center gap-3 text-xs font-bold text-slate-900 dark:text-white">
            <FileSpreadsheet className="w-4 h-4 text-emerald-500" />
            <span>{isAr ? 'تصدير الخطة الدراسية إلى Excel (CSV)' : 'Export Degree Plan to CSV'}</span>
          </span>
          <Download className="w-4 h-4 text-slate-400" />
        </button>
      </div>
    </ModalShell>
  );
}

/* ============================================================================
   9. IN-APP CONFIRM DIALOG (Replaces window.confirm cleanly)
============================================================================ */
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
    <ModalShell open={Boolean(dialog)} title={dialog.title} onClose={onClose} maxWidth="max-w-sm">
      <div className="flex items-start gap-3">
        <AlertTriangle
          className={`w-5 h-5 shrink-0 mt-0.5 ${
            dialog.destructive ? 'text-rose-500' : 'text-amber-500'
          }`}
        />
        <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
          {dialog.message}
        </p>
      </div>
      <div className="flex justify-end gap-2 pt-2">
        <button
          type="button"
          onClick={onClose}
          className="px-4 py-2 rounded-xl bg-slate-100 dark:bg-white/[0.06] text-xs font-bold text-slate-700 dark:text-slate-300"
        >
          {cancelLabel}
        </button>
        <button
          type="button"
          onClick={() => {
            dialog.onConfirm();
            onClose();
          }}
          className={`px-5 py-2 rounded-xl text-xs font-extrabold text-white ${
            dialog.destructive
              ? 'bg-rose-600 hover:bg-rose-500'
              : 'bg-amber-500 hover:bg-amber-400 text-slate-950'
          }`}
        >
          {dialog.confirmLabel}
        </button>
      </div>
    </ModalShell>
  );
}
