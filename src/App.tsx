import { useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  Database,
  GraduationCap,
  Info,
  Languages,
  Moon,
  Settings,
  Share2,
  Sun,
  AlertCircle,
} from 'lucide-react';
import { CourseDrawer } from './components/CourseDrawer';
import { DashboardView } from './components/DashboardView';
import { DegreePlanView } from './components/DegreePlanView';
import {
  AcademicRecordModal,
  AddActiveCourseModal,
  BackupModal,
  BulkImportModal,
  ConfirmDialog,
  CurriculumModal,
  EditCompletedModal,
  PlanCourseModal,
  SettingsModal,
} from './components/Modals';
import { SemesterPlannerView } from './components/SemesterPlannerView';
import { Sidebar } from './components/Sidebar';
import { SimulatorView } from './components/SimulatorView';
import {
  BUILTIN_LUSAIL_PROFILE,
  createAssessmentPreset,
  createInitialState,
  DEFAULT_ACTIVE_COURSES,
  getDefaultTermLabel,
  LEGACY_STORAGE_KEY,
  LUSAIL_SCM_PLAN,
  SAFETY_BACKUP_KEY,
  STORAGE_KEY,
  UNIVERSITY_PRESETS,
} from './data/defaultPlan';
import { I18N } from './data/i18n';
import type {
  ActiveCourse,
  AppState,
  CompletedArchiveItem,
  ConfirmModalState,
  CourseStatus,
  NavTab,
  PlanCourse,
  ToastItem,
  UniversityConfig,
} from './types/academic';
import {
  buildPlanCsv,
  calcCourseMetrics,
  calcOverallStats,
  decodeTemplatePayload,
  encodeTemplatePayload,
  getGradeInfo,
  rebuildSharedCourseLinks,
  recalculateGatewayUnlocks,
  syncArchiveWithPlan,
} from './utils/academicEngine';

function loadInitialState(): { state: AppState; importedTemplate: boolean } {
  const hash = window.location.hash;
  if (hash && hash.startsWith('#template=')) {
    const decoded = decodeTemplatePayload(hash.replace('#template=', ''));
    if (decoded && decoded.plan.length > 0) {
      const fresh = createInitialState();
      const nextPlan = recalculateGatewayUnlocks(
        decoded.plan.map((p) => ({
          ...p,
          status: 'remaining' as const,
          term: '',
          prereqs: Array.isArray(p.prereqs) ? p.prereqs : [],
        }))
      );
      fresh.config = { ...fresh.config, ...(decoded.config || {}) };
      fresh.plan = nextPlan;
      fresh.activeCourses = [];
      fresh.completedArchive = [];
      fresh.selectedSimCode = '';
      const sharedProfileId = `shared_${Date.now()}`;
      fresh.curriculumProfiles = [
        ...fresh.curriculumProfiles,
        {
          id: sharedProfileId,
          university: fresh.config.uniNameAr,
          universityEn: fresh.config.uniNameEn,
          college: fresh.config.majorNameAr,
          major: fresh.config.majorNameAr,
          majorEn: fresh.config.majorNameEn,
          sourceFile: 'Shared Template Link',
          importedAt: new Date().toISOString(),
          courses: nextPlan,
        },
      ];
      fresh.activeCurriculumId = sharedProfileId;
      window.history.replaceState(null, '', window.location.pathname);
      return { state: fresh, importedTemplate: true };
    }
  }

  try {
    const raw = localStorage.getItem(STORAGE_KEY) || localStorage.getItem(LEGACY_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      const base = createInitialState();
      const mergedPlan =
        Array.isArray(parsed.plan) && parsed.plan.length > 0
          ? recalculateGatewayUnlocks(parsed.plan)
          : recalculateGatewayUnlocks(base.plan);
      const mergedArchive = syncArchiveWithPlan(
        mergedPlan,
        Array.isArray(parsed.completedArchive) ? parsed.completedArchive : []
      );
      const mergedProfiles =
        Array.isArray(parsed.curriculumProfiles) && parsed.curriculumProfiles.length > 0
          ? parsed.curriculumProfiles
          : base.curriculumProfiles;

      const merged: AppState = {
        ...base,
        ...parsed,
        version: '5.0',
        theme: parsed.theme === 'light' ? 'light' : 'dark',
        lang: parsed.lang === 'en' ? 'en' : 'ar',
        config: { ...base.config, ...(parsed.config || {}) },
        plan: mergedPlan,
        completedArchive: mergedArchive,
        activeCourses: Array.isArray(parsed.activeCourses)
          ? parsed.activeCourses
          : base.activeCourses,
        curriculumProfiles: mergedProfiles,
        academicRecord: Array.isArray(parsed.academicRecord) ? parsed.academicRecord : [],
        programs: Array.isArray(parsed.programs) ? parsed.programs : [],
      };
      return { state: merged, importedTemplate: false };
    }
  } catch {
    // Fall back to fresh default state
  }

  const fresh = createInitialState();
  fresh.plan = recalculateGatewayUnlocks(fresh.plan);
  return { state: fresh, importedTemplate: false };
}

export default function App() {
  const [initResult] = useState(loadInitialState);
  const [state, setState] = useState<AppState>(initResult.state);
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  // Active modals & drawers
  const [drawerCode, setDrawerCode] = useState<string | null>(null);
  const [addCourseOpen, setAddCourseOpen] = useState(false);
  const [editingCompleted, setEditingCompleted] = useState<CompletedArchiveItem | null>(null);
  const [planCourseModal, setPlanCourseModal] = useState<{
    open: boolean;
    editing: PlanCourse | null;
  }>({ open: false, editing: null });
  const [bulkImportOpen, setBulkImportOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [curriculumOpen, setCurriculumOpen] = useState(false);
  const [academicRecordOpen, setAcademicRecordOpen] = useState(false);
  const [backupOpen, setBackupOpen] = useState(false);
  const [confirmDialog, setConfirmDialog] = useState<ConfirmModalState | null>(null);

  const dict = I18N[state.lang];
  const isAr = state.lang === 'ar';
  const stats = useMemo(() => calcOverallStats(state), [state]);

  const showToast = (message: string, type: ToastItem['type'] = 'info') => {
    const id = Date.now() + Math.floor(Math.random() * 1000);
    setToasts((prev) => [...prev, { id, message, type }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3200);
  };

  useEffect(() => {
    if (initResult.importedTemplate) {
      showToast(
        isAr ? 'تم استيراد قالب التخصص المشترك بنجاح!' : 'Shared curriculum template imported!',
        'success'
      );
    }
    // Run once on mount
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Persist to localStorage + sync <html> lang/dir/dark class
  useEffect(() => {
    const root = document.documentElement;
    root.lang = state.lang;
    root.dir = state.lang === 'ar' ? 'rtl' : 'ltr';
    root.classList.toggle('dark', state.theme === 'dark');

    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore storage quota errors
    }
  }, [state]);

  const activeDrawerCourse = useMemo(
    () => (drawerCode ? state.activeCourses.find((c) => c.code === drawerCode) || null : null),
    [drawerCode, state.activeCourses]
  );

  // =========================================================================
  // STATE HANDLERS
  // =========================================================================
  const updatePrevStats = (prevCh: number, prevGpa: number) => {
    setState((prev) => ({ ...prev, prevCh, prevGpa }));
  };

  const setCourseAttendance = (code: string, value: number) => {
    const clamped = Math.min(100, Math.max(0, Number(value) || 0));
    setState((prev) => ({
      ...prev,
      activeCourses: prev.activeCourses.map((c) =>
        c.code === code ? { ...c, attendance: clamped } : c
      ),
    }));
  };

  const toggleCourseExcuse = (code: string) => {
    setState((prev) => ({
      ...prev,
      activeCourses: prev.activeCourses.map((c) =>
        c.code === code ? { ...c, pendingExcuse: !c.pendingExcuse } : c
      ),
    }));
  };

  const handleAddActiveCourse = (course: ActiveCourse) => {
    setState((prev) => {
      const nextPlan = prev.plan.map((p) =>
        p.code.toUpperCase() === course.code.toUpperCase() && p.status === 'remaining'
          ? { ...p, status: 'current' as const, term: p.term || getDefaultTermLabel(prev.lang) }
          : p
      );
      return {
        ...prev,
        plan: nextPlan,
        activeCourses: [...prev.activeCourses, course],
        selectedSimCode: course.code,
      };
    });
    showToast(
      isAr ? `تمت إضافة مقرر ${course.code} للفصل الحالي` : `Added ${course.code} to semester`,
      'success'
    );
  };

  const handleUpdateItemScore = (code: string, idx: number, score: number) => {
    setState((prev) => ({
      ...prev,
      activeCourses: prev.activeCourses.map((c) => {
        if (c.code !== code) return c;
        const items = c.items.map((it, i) => {
          if (i !== idx) return it;
          const clamped = Math.min(Math.max(Number(score) || 0, 0), Number(it.max) || 100);
          return { ...it, score: clamped };
        });
        return { ...c, items };
      }),
    }));
  };

  const handleToggleItemGraded = (code: string, idx: number) => {
    setState((prev) => ({
      ...prev,
      activeCourses: prev.activeCourses.map((c) => {
        if (c.code !== code) return c;
        return {
          ...c,
          items: c.items.map((it, i) => (i === idx ? { ...it, graded: !it.graded } : it)),
        };
      }),
    }));
  };

  const handleAddAssessmentItem = (code: string) => {
    setState((prev) => ({
      ...prev,
      activeCourses: prev.activeCourses.map((c) => {
        if (c.code !== code) return c;
        const newItem = {
          id: `item_${Date.now()}`,
          nameAr: 'واجب / نشاط إضافي',
          nameEn: 'Extra Assignment / Activity',
          weight: 5,
          max: 5,
          score: 0,
          graded: false,
        };
        const items = [...c.items];
        items.splice(Math.max(0, items.length - 1), 0, newItem);
        return { ...c, items };
      }),
    }));
  };

  const handleDeleteAssessmentItem = (code: string, idx: number) => {
    setState((prev) => ({
      ...prev,
      activeCourses: prev.activeCourses.map((c) => {
        if (c.code !== code || c.items.length <= 1) return c;
        return { ...c, items: c.items.filter((_, i) => i !== idx) };
      }),
    }));
  };

  const handleDeleteActiveCourse = (code: string) => {
    setState((prev) => ({
      ...prev,
      activeCourses: prev.activeCourses.filter((c) => c.code !== code),
    }));
    showToast(
      isAr ? `تمت إزالة ${code} من الفصل الحالي` : `Removed ${code} from current semester`,
      'info'
    );
  };

  const handleApproveCourse = (code: string) => {
    const course = state.activeCourses.find((c) => c.code === code);
    if (!course) return;
    const m = calcCourseMetrics(course, state.config.scale);
    const codeUpper = code.toUpperCase();
    const defaultTerm = getDefaultTermLabel(state.lang);

    setState((prev) => {
      const existsInPlan = prev.plan.some((p) => p.code.toUpperCase() === codeUpper);
      let nextPlan: PlanCourse[];

      if (existsInPlan) {
        nextPlan = prev.plan.map((p) =>
          p.code.toUpperCase() === codeUpper
            ? {
                ...p,
                status: 'completed',
                finalScore: m.projectedTotal,
                finalLetter: m.grade.letter,
                finalPoints: m.grade.points,
                term: p.term || defaultTerm,
              }
            : p
        );
      } else {
        nextPlan = [
          ...prev.plan,
          {
            code: course.code,
            nameAr: course.nameAr,
            nameEn: course.nameEn || course.nameAr,
            ch: course.ch,
            cat: 'major',
            prereqs: [],
            status: 'completed',
            term: defaultTerm,
            finalScore: m.projectedTotal,
            finalLetter: m.grade.letter,
            finalPoints: m.grade.points,
          },
        ];
      }

      const planEntry = nextPlan.find((p) => p.code.toUpperCase() === codeUpper);
      const nextArchive: CompletedArchiveItem[] = [
        {
          code: course.code,
          nameAr: course.nameAr,
          nameEn: course.nameEn || course.nameAr,
          ch: course.ch,
          finalScore: m.projectedTotal,
          finalLetter: m.grade.letter,
          finalPoints: m.grade.points,
          term: planEntry?.term || defaultTerm,
          savedCourseData: structuredClone(course),
        },
        ...prev.completedArchive.filter((a) => a.code.toUpperCase() !== codeUpper),
      ];

      return {
        ...prev,
        plan: recalculateGatewayUnlocks(nextPlan),
        completedArchive: nextArchive,
        activeCourses: prev.activeCourses.filter((c) => c.code !== code),
      };
    });

    showToast(
      isAr
        ? `تم اعتماد ${code} بتقدير (${m.grade.letter}) وترحيله إلى المواد المكتملة`
        : `Approved ${code} (${m.grade.letter}) and transferred to Completed Archive`,
      'success'
    );
  };

  const handleSaveEditedCompleted = (code: string, score: number, term: string) => {
    const g = getGradeInfo(score, state.config.scale);
    const codeUpper = code.toUpperCase();
    setState((prev) => ({
      ...prev,
      completedArchive: prev.completedArchive.map((a) =>
        a.code.toUpperCase() === codeUpper
          ? { ...a, finalScore: score, finalLetter: g.letter, finalPoints: g.points, term }
          : a
      ),
      plan: prev.plan.map((p) =>
        p.code.toUpperCase() === codeUpper
          ? {
              ...p,
              status: 'completed',
              finalScore: score,
              finalLetter: g.letter,
              finalPoints: g.points,
              term,
            }
          : p
      ),
    }));
    showToast(
      isAr
        ? `تم تحديث درجة ${code} إلى ${score}% (${g.letter})`
        : `Updated ${code} to ${score}% (${g.letter})`,
      'success'
    );
  };

  const handleUndoCompleted = (code: string, restoreToActive: boolean) => {
    const codeUpper = code.toUpperCase();
    setState((prev) => {
      const archItem = prev.completedArchive.find((a) => a.code.toUpperCase() === codeUpper);
      const planItem = prev.plan.find((p) => p.code.toUpperCase() === codeUpper);
      const nextArchive = prev.completedArchive.filter((a) => a.code.toUpperCase() !== codeUpper);

      let nextActive = prev.activeCourses;
      if (restoreToActive && !prev.activeCourses.some((ac) => ac.code.toUpperCase() === codeUpper)) {
        if (archItem?.savedCourseData) {
          nextActive = [...prev.activeCourses, archItem.savedCourseData];
        } else if (planItem || archItem) {
          const src = planItem || archItem!;
          nextActive = [
            ...prev.activeCourses,
            {
              code: src.code,
              nameAr: src.nameAr,
              nameEn: src.nameEn || src.nameAr,
              ch: src.ch || 3,
              attendance: 100,
              pendingExcuse: false,
              excuseNoteAr: 'يوجد عذر غياب قيد المراجعة',
              excuseNoteEn: 'Attendance excuse pending review',
              items: createAssessmentPreset('standard'),
            },
          ];
        }
      }

      const nextPlan = recalculateGatewayUnlocks(
        prev.plan.map((p) => {
          if (p.code.toUpperCase() !== codeUpper) return p;
          const cleaned = { ...p };
          delete cleaned.finalScore;
          delete cleaned.finalLetter;
          delete cleaned.finalPoints;
          cleaned.status = restoreToActive ? 'current' : 'remaining';
          return cleaned;
        })
      );

      return {
        ...prev,
        plan: nextPlan,
        completedArchive: nextArchive,
        activeCourses: nextActive,
        selectedSimCode: restoreToActive ? code : prev.selectedSimCode,
      };
    });

    showToast(
      isAr ? `تم التراجع عن إكمال ${code} وإعادة حساب الخطة` : `Reverted completion for ${code}`,
      'info'
    );
  };

  const handleChangePlanStatus = (code: string, newStatus: CourseStatus) => {
    const codeUpper = code.toUpperCase();
    setState((prev) => {
      const nextPlan = recalculateGatewayUnlocks(
        prev.plan.map((p) => {
          if (p.code.toUpperCase() !== codeUpper) return p;
          const updated: PlanCourse = { ...p, status: newStatus };
          if (newStatus !== 'completed') {
            delete updated.finalScore;
            delete updated.finalLetter;
            delete updated.finalPoints;
          }
          return updated;
        })
      );
      return {
        ...prev,
        plan: nextPlan,
        completedArchive: syncArchiveWithPlan(nextPlan, prev.completedArchive),
      };
    });
    showToast(
      newStatus === 'completed'
        ? isAr
          ? `تم إكمال ${code} وفتح المقررات المعتمدة عليه`
          : `Completed ${code} and unlocked prerequisites`
        : isAr
          ? `تم تحديث حالة ${code}`
          : `Updated status for ${code}`,
      newStatus === 'completed' ? 'success' : 'info'
    );
  };

  const handleSavePlanCourse = (originalCode: string | null, course: PlanCourse) => {
    setState((prev) => {
      let nextPlan: PlanCourse[];
      if (originalCode) {
        nextPlan = prev.plan.map((p) =>
          p.code.toUpperCase() === originalCode.toUpperCase() ? course : p
        );
      } else {
        nextPlan = [...prev.plan, course];
      }
      const recalculated = recalculateGatewayUnlocks(nextPlan);
      return {
        ...prev,
        plan: recalculated,
        completedArchive: syncArchiveWithPlan(recalculated, prev.completedArchive),
      };
    });
    showToast(
      isAr ? `تم حفظ ${course.code} في الخطة الدراسية` : `Saved ${course.code} to plan`,
      'success'
    );
  };

  const handleDeletePlanCourse = (code: string) => {
    const codeUpper = code.toUpperCase();
    setState((prev) => {
      const nextPlan = recalculateGatewayUnlocks(
        prev.plan.filter((p) => p.code.toUpperCase() !== codeUpper)
      );
      return {
        ...prev,
        plan: nextPlan,
        completedArchive: prev.completedArchive.filter((a) => a.code.toUpperCase() !== codeUpper),
      };
    });
    showToast(
      isAr ? `تم حذف ${code} من الخطة الدراسية` : `Removed ${code} from plan`,
      'info'
    );
  };

  const handleBulkImport = (courses: PlanCourse[]) => {
    if (courses.length === 0) {
      showToast(isAr ? 'لم يتم العثور على مقررات جديدة للاستيراد' : 'No new courses found', 'info');
      return;
    }
    setState((prev) => ({
      ...prev,
      plan: recalculateGatewayUnlocks([...prev.plan, ...courses]),
    }));
    showToast(
      isAr ? `تم استيراد ${courses.length} مقرر بنجاح` : `Imported ${courses.length} courses`,
      'success'
    );
  };

  const handleSaveCurriculum = (info: {
    university: string;
    college: string;
    major: string;
    fileName: string;
    courses: PlanCourse[];
  }) => {
    const profileId = `curr_${Date.now()}`;
    const totalCh = info.courses.reduce((s, c) => s + (Number(c.ch) || 0), 0);

    setState((prev) => {
      const newProfile = {
        id: profileId,
        university: info.university,
        universityEn: info.university,
        college: info.college,
        major: info.major,
        majorEn: info.major,
        sourceFile: info.fileName,
        importedAt: new Date().toISOString(),
        courses: info.courses,
      };
      const updatedProfiles = rebuildSharedCourseLinks([...prev.curriculumProfiles, newProfile]);
      const nextPlan = recalculateGatewayUnlocks(info.courses);
      const linkedProgram = {
        id: `prog_${Date.now()}`,
        name: info.major,
        type: isAr ? 'برنامج مستورد' : 'Imported Program',
        requiredCredits: totalCh || 120,
        curriculumProfileId: profileId,
        courseCodes: info.courses.map((c) => c.code.toUpperCase()),
        matchedCodes: info.courses
          .map((c) => c.code.toUpperCase())
          .filter((code) => prev.academicRecord.some((r) => r.code === code)),
        matchedCredits: 0,
        createdAt: new Date().toISOString(),
      };
      return {
        ...prev,
        curriculumProfiles: updatedProfiles,
        activeCurriculumId: profileId,
        programs: [...prev.programs, linkedProgram],
        activeProgramId: linkedProgram.id,
        plan: nextPlan,
        activeCourses: [],
        completedArchive: [],
        selectedSimCode: '',
        config: {
          ...prev.config,
          uniNameAr: info.university,
          uniNameEn: info.university,
          majorNameAr: info.major,
          majorNameEn: info.major,
          totalCh: totalCh || prev.config.totalCh,
        },
      };
    });
    showToast(
      isAr ? `تم تفعيل خطة ${info.major} (${info.courses.length} مقرر)` : `Activated ${info.major}`,
      'success'
    );
  };

  const handleActivateProfile = (id: string) => {
    const profile =
      state.curriculumProfiles.find((p) => p.id === id) ||
      (id === BUILTIN_LUSAIL_PROFILE.id ? BUILTIN_LUSAIL_PROFILE : null);
    if (!profile) return;

    const nextPlan = recalculateGatewayUnlocks(structuredClone(profile.courses));
    const totalCh = nextPlan.reduce((sum, c) => sum + (Number(c.ch) || 0), 0);

    setState((prev) => ({
      ...prev,
      activeCurriculumId: profile.id,
      plan: nextPlan,
      activeCourses:
        profile.id === BUILTIN_LUSAIL_PROFILE.id ? structuredClone(DEFAULT_ACTIVE_COURSES) : [],
      completedArchive: [],
      selectedSimCode: profile.id === BUILTIN_LUSAIL_PROFILE.id ? 'UNIV 101' : '',
      config: {
        ...prev.config,
        uniNameAr: profile.university,
        uniNameEn: profile.universityEn || profile.university,
        majorNameAr: profile.major,
        majorNameEn: profile.majorEn || profile.major,
        totalCh: totalCh || 120,
      },
    }));
    showToast(
      isAr ? `تم التبديل إلى خطة ${profile.major}` : `Switched to ${profile.majorEn || profile.major}`,
      'success'
    );
  };

  const handleLoadLusailPlan = () => {
    setState((prev) => {
      const hasBuiltIn = prev.curriculumProfiles.some((p) => p.id === BUILTIN_LUSAIL_PROFILE.id);
      const profiles = hasBuiltIn
        ? prev.curriculumProfiles
        : [structuredClone(BUILTIN_LUSAIL_PROFILE), ...prev.curriculumProfiles];
      return {
        ...prev,
        curriculumProfiles: profiles,
        activeCurriculumId: BUILTIN_LUSAIL_PROFILE.id,
        plan: recalculateGatewayUnlocks(structuredClone(LUSAIL_SCM_PLAN)),
        activeCourses: structuredClone(DEFAULT_ACTIVE_COURSES),
        completedArchive: [],
        selectedSimCode: 'UNIV 101',
        config: structuredClone(UNIVERSITY_PRESETS.lusail),
      };
    });
    showToast(
      isAr ? 'تم تحميل خطة جامعة لوسيل (سلاسل الإمداد 120 ساعة)' : 'Loaded Lusail SCM 120 CH Plan',
      'success'
    );
  };

  const handleStartBlankPlan = () => {
    setState((prev) => ({
      ...prev,
      activeCurriculumId: null,
      plan: [],
      activeCourses: [],
      completedArchive: [],
      selectedSimCode: '',
    }));
    showToast(
      isAr ? 'تم تجهيز خطة فارغة — أضف مقرراتك أو استورد ملف توصيف' : 'Blank custom plan ready',
      'info'
    );
  };

  const handleAddAcademicRecord = (entry: {
    code: string;
    name: string;
    credits: number;
    grade: string;
    term: string;
    sourceProgram: string;
  }) => {
    setState((prev) => {
      const nextRecord = [
        ...prev.academicRecord,
        {
          id: `rec_${Date.now()}`,
          ...entry,
          status: 'completed' as const,
          source: 'manual' as const,
          completedAt: new Date().toISOString(),
        },
      ];
      const byCode = new Map(nextRecord.map((r) => [r.code, r]));
      const nextPrograms = prev.programs.map((p) => {
        const codes = Array.isArray(p.courseCodes) ? p.courseCodes : [];
        const matched = codes.filter((c) => byCode.has(c));
        const matchedCredits = matched.reduce(
          (sum, c) => sum + (Number(byCode.get(c)?.credits) || 0),
          0
        );
        return { ...p, matchedCodes: matched, matchedCredits };
      });
      return { ...prev, academicRecord: nextRecord, programs: nextPrograms };
    });
    showToast(isAr ? 'تمت إضافة المادة للسجل الأكاديمي' : 'Added to academic record', 'success');
  };

  const handleAddProgram = (entry: { name: string; type: string; requiredCredits: number }) => {
    setState((prev) => {
      const planCodes = prev.plan.map((c) => c.code.toUpperCase());
      const recMap = new Map(prev.academicRecord.map((r) => [r.code, r]));
      const matched = planCodes.filter((c) => recMap.has(c));
      const matchedCredits = matched.reduce(
        (sum, c) => sum + (Number(recMap.get(c)?.credits) || 0),
        0
      );
      const newProg = {
        id: `prog_${Date.now()}`,
        ...entry,
        courseCodes: planCodes,
        matchedCodes: matched,
        matchedCredits,
        createdAt: new Date().toISOString(),
      };
      return {
        ...prev,
        programs: [...prev.programs, newProg],
        activeProgramId: newProg.id,
      };
    });
    showToast(isAr ? 'تمت إضافة البرنامج الجديد' : 'Program added', 'success');
  };

  const handleApplyProgramMatches = (programId: string) => {
    const program = state.programs.find((p) => p.id === programId);
    if (!program || program.matchedCodes.length === 0) return;

    setConfirmDialog({
      title: isAr ? 'اعتماد المواد المطابقة' : 'Apply Matched Transfer Credits',
      message: isAr
        ? `تمت مطابقة ${program.matchedCodes.length} مادة من سجلك الأكاديمي مع خطة ${program.name}. هل ترغب في احتسابها كمكتملة؟`
        : `${program.matchedCodes.length} courses from your record match ${program.name}. Mark them as completed?`,
      confirmLabel: isAr ? 'اعتماد واحتساب' : 'Apply Credits',
      onConfirm: () => {
        setState((prev) => {
          const recMap = new Map(prev.academicRecord.map((r) => [r.code, r]));
          const matchedSet = new Set(program.matchedCodes);
          const nextPlan = recalculateGatewayUnlocks(
            prev.plan.map((c) => {
              const codeUpper = c.code.toUpperCase();
              const rec = recMap.get(codeUpper);
              if (rec && matchedSet.has(codeUpper)) {
                return {
                  ...c,
                  status: 'completed' as const,
                  completionSource: 'academicRecord',
                  finalLetter: rec.grade || (isAr ? 'محول' : 'Transfer'),
                  finalScore: null,
                };
              }
              return c;
            })
          );
          return {
            ...prev,
            plan: nextPlan,
            completedArchive: syncArchiveWithPlan(nextPlan, prev.completedArchive),
          };
        });
        showToast(
          isAr ? 'تم اعتماد المواد السابقة داخل خطتك' : 'Applied transfer credits to plan',
          'success'
        );
      },
    });
  };

  const handleShareTemplate = async () => {
    const encoded = encodeTemplatePayload(state.config, state.plan);
    const url = `${window.location.origin}${window.location.pathname}#template=${encoded}`;
    try {
      await navigator.clipboard.writeText(url);
      showToast(
        isAr
          ? 'تم نسخ رابط خطة التخصص (بدون درجاتك الشخصية) للمشاركة!'
          : 'Copied clean template link (without personal grades)!',
        'success'
      );
    } catch {
      showToast(
        isAr ? 'تعذر النسخ التلقائي — يرجى التحقق من صلاحيات الحافظة' : 'Could not access clipboard',
        'error'
      );
    }
  };

  const handleExportJson = () => {
    const now = new Date().toISOString();
    const payload = {
      ...state,
      lastBackupAt: now,
      _backupMeta: { createdAt: now, appVersion: '5.0', type: 'full-state' },
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `University_Tracker_Backup_${now.slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    setState((prev) => ({ ...prev, lastBackupAt: now }));
    showToast(isAr ? 'تم تحميل ملف النسخة الاحتياطية بنجاح' : 'Backup file downloaded', 'success');
  };

  const handleImportJson = (file: File) => {
    const reader = new FileReader();
    reader.onload = (ev) => {
      try {
        const parsed = JSON.parse(String(ev.target?.result || ''));
        const validStatuses = new Set(['remaining', 'current', 'completed', 'withdrawn', 'retake']);
        const valid =
          parsed &&
          Array.isArray(parsed.plan) &&
          parsed.plan.length <= 500 &&
          parsed.plan.every(
            (p: PlanCourse) =>
              p &&
              typeof p.code === 'string' &&
              p.code.length <= 40 &&
              typeof p.nameAr === 'string' &&
              p.nameAr.length <= 200 &&
              Number.isFinite(Number(p.ch)) &&
              Number(p.ch) >= 1 &&
              Number(p.ch) <= 30 &&
              validStatuses.has(p.status || 'remaining')
          );

        if (!valid) {
          showToast(
            isAr ? 'ملف النسخة الاحتياطية غير صالح أو تالف' : 'Invalid backup file format',
            'error'
          );
          return;
        }

        // Save safety snapshot before overwriting
        try {
          localStorage.setItem(SAFETY_BACKUP_KEY, JSON.stringify(state));
        } catch {
          // Ignore quota error
        }

        const base = createInitialState();
        const nextPlan = recalculateGatewayUnlocks(parsed.plan);
        const restored: AppState = {
          ...base,
          ...parsed,
          version: '5.0',
          theme: parsed.theme === 'light' ? 'light' : 'dark',
          lang: parsed.lang === 'en' ? 'en' : 'ar',
          config: { ...base.config, ...(parsed.config || {}) },
          plan: nextPlan,
          completedArchive: syncArchiveWithPlan(
            nextPlan,
            Array.isArray(parsed.completedArchive) ? parsed.completedArchive : []
          ),
          activeCourses: Array.isArray(parsed.activeCourses) ? parsed.activeCourses : [],
          curriculumProfiles:
            Array.isArray(parsed.curriculumProfiles) && parsed.curriculumProfiles.length > 0
              ? parsed.curriculumProfiles
              : base.curriculumProfiles,
          academicRecord: Array.isArray(parsed.academicRecord) ? parsed.academicRecord : [],
          programs: Array.isArray(parsed.programs) ? parsed.programs : [],
        };

        setState(restored);
        setBackupOpen(false);
        showToast(
          isAr ? 'تمت استعادة بياناتك بنجاح' : 'Backup restored successfully',
          'success'
        );
      } catch {
        showToast(isAr ? 'تعذر قراءة الملف — تأكد أنه بصيغة JSON' : 'Invalid JSON file', 'error');
      }
    };
    reader.readAsText(file);
  };

  const handleExportCsv = () => {
    const csv = buildPlanCsv(state.plan);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `Degree_Plan_${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    showToast(isAr ? 'تم تصدير جدول الخطة (CSV)' : 'Degree plan exported as CSV', 'success');
  };

  const handleRequestClearData = () => {
    setConfirmDialog({
      title: isAr ? 'مسح البيانات المحلية' : 'Clear Local Data',
      message: isAr
        ? 'سيتم مسح جميع تعديلاتك ودرجاتك من هذا الجهاز وإعادة ضبط التطبيق إلى الإعدادات الافتراضية. هل أنت متأكد؟'
        : 'This will remove your saved grades, attendance, and customizations on this device and reset to defaults. Continue?',
      confirmLabel: isAr ? 'مسح وإعادة ضبط' : 'Clear & Reset',
      destructive: true,
      onConfirm: () => {
        localStorage.removeItem(STORAGE_KEY);
        localStorage.removeItem(LEGACY_STORAGE_KEY);
        const fresh = createInitialState();
        fresh.plan = recalculateGatewayUnlocks(fresh.plan);
        setState(fresh);
        showToast(isAr ? 'تمت إعادة الضبط بنجاح' : 'Local data reset', 'success');
      },
    });
  };

  const pageTitleMap: Record<NavTab, { title: string; subtitle: string }> = {
    dashboard: { title: dict.navDashboard, subtitle: dict.dashboardSub },
    simulator: { title: dict.navSimulator, subtitle: dict.simulatorSub },
    plan: { title: dict.navPlan, subtitle: dict.planSub },
    planner: { title: dict.navPlanner, subtitle: dict.plannerSub },
  };

  const currentHeading = pageTitleMap[state.activeTab];

  return (
    <div className="min-h-screen flex flex-col lg:flex-row pb-20 lg:pb-0">
      {/* Toast Notifications */}
      <div
        className="fixed top-4 left-1/2 -translate-x-1/2 z-[120] flex flex-col gap-2 pointer-events-none w-[92%] max-w-md"
        aria-live="polite"
      >
        {toasts.map((t) => (
          <div
            key={t.id}
            className={`px-4 py-3 rounded-xl shadow-xl text-xs font-bold flex items-center gap-2.5 border ${
              t.type === 'success'
                ? 'bg-emerald-600 text-white border-emerald-500'
                : t.type === 'error'
                  ? 'bg-rose-600 text-white border-rose-500'
                  : 'bg-slate-900 dark:bg-[#181D29] text-white border-white/10'
            }`}
          >
            {t.type === 'success' ? (
              <CheckCircle2 className="w-4 h-4 shrink-0" />
            ) : t.type === 'error' ? (
              <AlertCircle className="w-4 h-4 shrink-0" />
            ) : (
              <Info className="w-4 h-4 shrink-0" />
            )}
            <span>{t.message}</span>
          </div>
        ))}
      </div>

      {/* Navigation Sidebar & Mobile Bottom Bar */}
      <Sidebar
        activeTab={state.activeTab}
        lang={state.lang}
        theme={state.theme}
        config={state.config}
        dict={dict}
        onSelectTab={(tab) => setState((prev) => ({ ...prev, activeTab: tab }))}
        onToggleLanguage={() =>
          setState((prev) => ({ ...prev, lang: prev.lang === 'ar' ? 'en' : 'ar' }))
        }
        onToggleTheme={() =>
          setState((prev) => ({ ...prev, theme: prev.theme === 'dark' ? 'light' : 'dark' }))
        }
        onOpenCurriculum={() => setCurriculumOpen(true)}
        onOpenAcademicRecord={() => setAcademicRecordOpen(true)}
        onOpenSettings={() => setSettingsOpen(true)}
      />

      {/* Mobile Compact Header */}
      <header className="lg:hidden sticky top-0 z-30 h-14 bg-white/95 dark:bg-[#0B0E14]/95 backdrop-blur-md border-b border-slate-200 dark:border-white/[0.08] px-4 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-8 h-8 rounded-lg bg-amber-500 text-slate-950 flex items-center justify-center shrink-0">
            <GraduationCap className="w-4 h-4" />
          </div>
          <span className="font-extrabold text-sm text-slate-900 dark:text-white truncate">
            {dict.appName}
          </span>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={() =>
              setState((prev) => ({ ...prev, theme: prev.theme === 'dark' ? 'light' : 'dark' }))
            }
            aria-label="Toggle theme"
            className="w-9 h-9 rounded-xl bg-slate-100 dark:bg-white/[0.06] text-slate-700 dark:text-slate-200 flex items-center justify-center"
          >
            {state.theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </button>
          <button
            type="button"
            onClick={() =>
              setState((prev) => ({ ...prev, lang: prev.lang === 'ar' ? 'en' : 'ar' }))
            }
            className="h-9 px-2.5 rounded-xl bg-slate-100 dark:bg-white/[0.06] text-xs font-bold text-slate-700 dark:text-slate-200 flex items-center gap-1"
          >
            <Languages className="w-3.5 h-3.5" />
            <span>{dict.switchLang}</span>
          </button>
          <button
            type="button"
            onClick={() => setBackupOpen(true)}
            aria-label={dict.backupExport}
            className="w-9 h-9 rounded-xl bg-slate-100 dark:bg-white/[0.06] text-amber-600 dark:text-amber-400 flex items-center justify-center"
          >
            <Database className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => setSettingsOpen(true)}
            aria-label={dict.settings}
            className="w-9 h-9 rounded-xl bg-slate-100 dark:bg-white/[0.06] text-slate-700 dark:text-slate-200 flex items-center justify-center"
          >
            <Settings className="w-4 h-4" />
          </button>
        </div>
      </header>

      {/* Main Workspace */}
      <main className="flex-1 lg:ps-64 w-full">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 lg:py-8 space-y-6">
          {/* Desktop Top Workspace Bar */}
          <div className="hidden lg:flex items-center justify-between gap-6">
            <div className="min-w-0">
              <h2 className="text-2xl font-extrabold text-slate-900 dark:text-white tracking-tight">
                {currentHeading.title}
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                {currentHeading.subtitle}
              </p>
            </div>
            <div className="flex items-center gap-2.5 shrink-0">
              <button
                type="button"
                onClick={handleShareTemplate}
                className="px-4 py-2 rounded-xl bg-white dark:bg-[#12161F] border border-slate-200 dark:border-white/[0.08] hover:border-sky-500/50 text-xs font-bold text-slate-700 dark:text-slate-200 flex items-center gap-2 transition-colors whitespace-nowrap"
              >
                <Share2 className="w-3.5 h-3.5 text-sky-500" />
                <span>{dict.sharePlan}</span>
              </button>
              <button
                type="button"
                onClick={() => setBackupOpen(true)}
                className="px-4 py-2 rounded-xl bg-white dark:bg-[#12161F] border border-slate-200 dark:border-white/[0.08] hover:border-amber-500/50 text-xs font-bold text-slate-700 dark:text-slate-200 flex items-center gap-2 transition-colors whitespace-nowrap"
              >
                <Database className="w-3.5 h-3.5 text-amber-500" />
                <span>{dict.backupExport}</span>
              </button>
            </div>
          </div>

          {/* Active View */}
          {state.activeTab === 'dashboard' && (
            <DashboardView
              state={state}
              stats={stats}
              dict={dict}
              onOpenAddCourse={() => setAddCourseOpen(true)}
              onOpenDrawer={(code) => setDrawerCode(code)}
              onSwitchToSimulator={() =>
                setState((prev) => ({ ...prev, activeTab: 'simulator' }))
              }
              onSwitchToAvailablePlan={() =>
                setState((prev) => ({ ...prev, activeTab: 'plan', planFilter: 'available' }))
              }
              onUpdatePrevStats={updatePrevStats}
              onSetAttendance={setCourseAttendance}
              onToggleExcuse={toggleCourseExcuse}
            />
          )}

          {state.activeTab === 'simulator' && (
            <SimulatorView
              state={state}
              dict={dict}
              onSelectCourse={(code) =>
                setState((prev) => ({ ...prev, selectedSimCode: code }))
              }
              onOpenAddCourse={() => setAddCourseOpen(true)}
              onUpdateItemScore={handleUpdateItemScore}
              onToggleItemGraded={handleToggleItemGraded}
              onAddAssessmentItem={handleAddAssessmentItem}
              onDeleteAssessmentItem={handleDeleteAssessmentItem}
              onDeleteActiveCourse={handleDeleteActiveCourse}
              onSetAttendance={setCourseAttendance}
              onToggleExcuse={toggleCourseExcuse}
              onApproveCourse={handleApproveCourse}
              onOpenEditCompleted={(item) => setEditingCompleted(item)}
              onUndoCompleted={handleUndoCompleted}
            />
          )}

          {state.activeTab === 'plan' && (
            <DegreePlanView
              state={state}
              dict={dict}
              onSetFilter={(planFilter) => setState((prev) => ({ ...prev, planFilter }))}
              onSetViewMode={(planViewMode) => setState((prev) => ({ ...prev, planViewMode }))}
              onChangeStatus={handleChangePlanStatus}
              onUndoCompleted={(code) => handleUndoCompleted(code, false)}
              onOpenAddPlanCourse={() => setPlanCourseModal({ open: true, editing: null })}
              onOpenEditPlanCourse={(course) => setPlanCourseModal({ open: true, editing: course })}
              onDeletePlanCourse={handleDeletePlanCourse}
              onOpenBulkImport={() => setBulkImportOpen(true)}
            />
          )}

          {state.activeTab === 'planner' && (
            <SemesterPlannerView
              state={state}
              dict={dict}
              onUpdatePlannerConfig={(patch) => setState((prev) => ({ ...prev, ...patch }))}
            />
          )}
        </div>
      </main>

      {/* Slide-Over Quick Course Simulator Drawer */}
      <CourseDrawer
        course={activeDrawerCourse}
        state={state}
        dict={dict}
        onClose={() => setDrawerCode(null)}
        onOpenFullSimulator={(code) =>
          setState((prev) => ({ ...prev, activeTab: 'simulator', selectedSimCode: code }))
        }
        onUpdateItemScore={handleUpdateItemScore}
        onToggleItemGraded={handleToggleItemGraded}
        onSetAttendance={setCourseAttendance}
        onToggleExcuse={toggleCourseExcuse}
        onApproveCourse={handleApproveCourse}
      />

      {/* Modals */}
      <AddActiveCourseModal
        open={addCourseOpen}
        state={state}
        dict={dict}
        onClose={() => setAddCourseOpen(false)}
        onAdd={handleAddActiveCourse}
        onToast={showToast}
      />

      <EditCompletedModal
        key={editingCompleted?.code || 'none'}
        item={editingCompleted}
        state={state}
        dict={dict}
        onClose={() => setEditingCompleted(null)}
        onSave={handleSaveEditedCompleted}
      />

      <PlanCourseModal
        key={planCourseModal.editing?.code || (planCourseModal.open ? 'new' : 'closed')}
        open={planCourseModal.open}
        editingCourse={planCourseModal.editing}
        state={state}
        dict={dict}
        onClose={() => setPlanCourseModal({ open: false, editing: null })}
        onSave={handleSavePlanCourse}
        onToast={showToast}
      />

      <BulkImportModal
        open={bulkImportOpen}
        state={state}
        dict={dict}
        onClose={() => setBulkImportOpen(false)}
        onImportCourses={handleBulkImport}
      />

      <SettingsModal
        key={settingsOpen ? 'open' : 'closed'}
        open={settingsOpen}
        state={state}
        dict={dict}
        onClose={() => setSettingsOpen(false)}
        onSaveConfig={(config: UniversityConfig, privacyMode: boolean) => {
          setState((prev) => ({ ...prev, config, privacyMode }));
          showToast(isAr ? 'تم حفظ الإعدادات بنجاح' : 'Settings saved', 'success');
        }}
        onToggleTheme={() =>
          setState((prev) => ({ ...prev, theme: prev.theme === 'dark' ? 'light' : 'dark' }))
        }
        onRequestClearData={handleRequestClearData}
        onLoadLusailPlan={handleLoadLusailPlan}
        onStartBlankPlan={handleStartBlankPlan}
        onOpenCurriculum={() => setCurriculumOpen(true)}
        onOpenAcademicRecord={() => setAcademicRecordOpen(true)}
      />

      <CurriculumModal
        open={curriculumOpen}
        state={state}
        onClose={() => setCurriculumOpen(false)}
        onSaveCurriculum={handleSaveCurriculum}
        onActivateProfile={handleActivateProfile}
        onToast={showToast}
      />

      <AcademicRecordModal
        open={academicRecordOpen}
        state={state}
        onClose={() => setAcademicRecordOpen(false)}
        onAddRecord={handleAddAcademicRecord}
        onAddProgram={handleAddProgram}
        onApplyMatches={handleApplyProgramMatches}
        onToast={showToast}
      />

      <BackupModal
        open={backupOpen}
        state={state}
        onClose={() => setBackupOpen(false)}
        onExportJson={handleExportJson}
        onImportJson={handleImportJson}
        onExportCsv={handleExportCsv}
      />

      <ConfirmDialog
        dialog={confirmDialog}
        cancelLabel={dict.cancel}
        onClose={() => setConfirmDialog(null)}
      />
    </div>
  );
}
