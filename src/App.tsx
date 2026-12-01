import { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Cloud,
  Info,
  Mail,
  Moon,
  RefreshCw,
  Settings,
  Sun,
} from 'lucide-react';
import { onAuthStateChanged, reload, type User } from 'firebase/auth';
import { AuthModal } from './components/AuthModal';
import { LanguageMenu, UniversityLogoBadge, UserAvatar } from './components/BrandElements';
import { CompletedCoursesView } from './components/CompletedCoursesView';
import { DashboardView } from './components/DashboardView';
import { DegreePlanView } from './components/DegreePlanView';
import {
  AddActiveCourseModal,
  BulkImportModal,
  ConfirmDialog,
  CurriculumModal,
  EditCompletedModal,
  PlanCourseModal,
  SettingsModal,
  UniversityIdentityModal,
  type CompletedGradeSavePayload,
  type SettingsTab,
} from './components/Modals';
import { OfflineBanner, PWAInstallButton } from './components/PWAInstallButton';
import { SemesterPlannerView } from './components/SemesterPlannerView';
import { Sidebar } from './components/Sidebar';
import { SimulatorView } from './components/SimulatorView';
import {
  createAssessmentPreset,
  createInitialState,
  DEFAULT_CONFIG,
  getDefaultTermLabel,
  LEGACY_STORAGE_KEYS,
  SAFETY_BACKUP_KEY,
  STORAGE_KEY,
} from './data/defaultPlan';
import {
  auth,
  linkGoogleAccount,
  loadUserWorkspace,
  loginWithEmail,
  loginWithGoogle,
  logoutUser,
  registerWithEmail,
  resendVerificationEmail,
  resetEmailPassword,
  resolveUserPhotoUrl,
  saveUserWorkspace,
} from './firebase';
import { getLocale, isRtlLanguage } from './locales';
import type {
  ActiveCourse,
  AppState,
  CompletedArchiveItem,
  ConfirmModalState,
  CourseStatus,
  CurriculumProfile,
  Language,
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
  formatGpaValue,
  isValidGradingScale,
  normalizeCodeKey,
  recalculateGatewayUnlocks,
  syncArchiveWithPlan,
} from './utils/academicEngine';
import {
  findKnownUniversityDomain,
  getFaviconLogoUrl,
  resolveUniversityLogo,
  upgradeLegacyLogoUrl,
} from './utils/universityLogo';

function hydrateState(raw: unknown): AppState {
  const base = createInitialState();
  if (!raw || typeof raw !== 'object') return base;

  const data = raw as Record<string, unknown>;
  const rawConfig = (data.config || {}) as Record<string, unknown>;

  const lang: Language =
    data.lang === 'en' || data.lang === 'fr' || data.lang === 'ar' ? data.lang : 'ar';

  // Graceful migration from older uniNameAr/majorNameAr format
  const migratedUniName =
    typeof rawConfig.universityName === 'string'
      ? rawConfig.universityName
      : typeof rawConfig.uniNameAr === 'string'
        ? rawConfig.uniNameAr
        : '';
  const migratedMajorName =
    typeof rawConfig.majorName === 'string'
      ? rawConfig.majorName
      : typeof rawConfig.majorNameAr === 'string'
        ? rawConfig.majorNameAr
        : '';

  const hydratedInternshipCh =
    typeof rawConfig.internshipCh === 'number'
      ? rawConfig.internshipCh
      : DEFAULT_CONFIG.internshipCh;

  const autoDomain =
    typeof rawConfig.universityDomain === 'string' && rawConfig.universityDomain
      ? rawConfig.universityDomain
      : findKnownUniversityDomain(migratedUniName);

  const hydratedLogo = upgradeLegacyLogoUrl(
    typeof rawConfig.universityLogo === 'string' ? rawConfig.universityLogo : '',
    autoDomain,
    migratedUniName
  );

  const config: UniversityConfig = {
    universityName: migratedUniName,
    collegeName: typeof rawConfig.collegeName === 'string' ? rawConfig.collegeName : '',
    majorName: migratedMajorName,
    degreeLevel:
      rawConfig.degreeLevel === 'master' || rawConfig.degreeLevel === 'diploma'
        ? rawConfig.degreeLevel
        : 'bachelor',
    totalCh: Number(rawConfig.totalCh) > 0 ? Number(rawConfig.totalCh) : DEFAULT_CONFIG.totalCh,
    scale: isValidGradingScale(rawConfig.scale) ? rawConfig.scale : 'standard',
    internshipEnabled:
      typeof rawConfig.internshipEnabled === 'boolean'
        ? rawConfig.internshipEnabled
        : hydratedInternshipCh > 0,
    internshipCh: hydratedInternshipCh,
    absenceLimit:
      typeof rawConfig.absenceLimit === 'number'
        ? rawConfig.absenceLimit
        : DEFAULT_CONFIG.absenceLimit,
    universityDomain: autoDomain,
    universityLogo: hydratedLogo,
  };

  const rawPlan = Array.isArray(data.plan) ? (data.plan as PlanCourse[]) : base.plan;
  const plan = recalculateGatewayUnlocks(rawPlan);

  const activeCourses = Array.isArray(data.activeCourses)
    ? (data.activeCourses as ActiveCourse[])
    : base.activeCourses;

  const archive = syncArchiveWithPlan(
    plan,
    Array.isArray(data.completedArchive) ? (data.completedArchive as CompletedArchiveItem[]) : []
  );

  return {
    ...base,
    lang,
    theme: data.theme === 'light' ? 'light' : 'dark',
    activeTab:
      data.activeTab === 'dashboard' ||
      data.activeTab === 'simulator' ||
      data.activeTab === 'plan' ||
      data.activeTab === 'planner' ||
      data.activeTab === 'completed'
        ? data.activeTab
        : 'dashboard',
    planFilter:
      data.planFilter === 'all' ||
      data.planFilter === 'available' ||
      data.planFilter === 'current' ||
      data.planFilter === 'completed' ||
      data.planFilter === 'gateway'
        ? data.planFilter
        : 'all',
    planViewMode: data.planViewMode === 'table' ? 'table' : 'cards',
    selectedSimCode: typeof data.selectedSimCode === 'string' ? data.selectedSimCode : '',
    curriculumProfiles: Array.isArray(data.curriculumProfiles)
      ? (data.curriculumProfiles as CurriculumProfile[])
      : [],
    activeCurriculumId: typeof data.activeCurriculumId === 'string' ? data.activeCurriculumId : '',
    academicRecord: Array.isArray(data.academicRecord) ? (data.academicRecord as AppState['academicRecord']) : [],
    programs: Array.isArray(data.programs) ? (data.programs as AppState['programs']) : [],
    activeProgramId: typeof data.activeProgramId === 'string' ? data.activeProgramId : null,
    config,
    prevCh: Number(data.prevCh) || 0,
    prevGpa: Number(data.prevGpa) || 0,
    plannerStartTerm:
      typeof data.plannerStartTerm === 'string' && data.plannerStartTerm
        ? data.plannerStartTerm
        : base.plannerStartTerm,
    plannerRegCh: Number(data.plannerRegCh) || 12,
    plannerSumCh: typeof data.plannerSumCh === 'number' ? data.plannerSumCh : 6,
    lastBackupAt: typeof data.lastBackupAt === 'string' ? data.lastBackupAt : null,
    activeCourses,
    completedArchive: archive,
    plan,
  };
}

function loadInitialState(): AppState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) return hydrateState(JSON.parse(raw));
    for (const legacyKey of LEGACY_STORAGE_KEYS) {
      const legacy = localStorage.getItem(legacyKey);
      if (legacy) return hydrateState(JSON.parse(legacy));
    }
  } catch {
    // Fallback cleanly to initial universal state
  }
  return createInitialState();
}

export default function App() {
  const [state, setState] = useState<AppState>(() => loadInitialState());
  const [user, setUser] = useState<User | null>(null);
  const [userPhotoUrl, setUserPhotoUrl] = useState<string>('');
  const [authReady, setAuthReady] = useState(false);
  const [cloudLoaded, setCloudLoaded] = useState(false);
  const [syncing, setSyncing] = useState(false);

  // Modals state
  const [addActiveOpen, setAddActiveOpen] = useState(false);
  const [planCourseModalOpen, setPlanCourseModalOpen] = useState(false);
  const [editingPlanCourse, setEditingPlanCourse] = useState<PlanCourse | null>(null);
  const [editingCompleted, setEditingCompleted] = useState<CompletedArchiveItem | null>(null);
  const [bulkImportOpen, setBulkImportOpen] = useState(false);
  const [universityModalOpen, setUniversityModalOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [settingsTab, setSettingsTab] = useState<SettingsTab>('identity');
  const [curriculumOpen, setCurriculumOpen] = useState(false);
  const [authOpen, setAuthOpen] = useState(false);
  const [confirmDialog, setConfirmDialog] = useState<ConfirmModalState | null>(null);
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  const openSettingsModal = (tab: SettingsTab = 'identity') => {
    setSettingsTab(tab);
    setSettingsOpen(true);
  };

  const skipNextCloudSave = useRef(false);
  const dict = useMemo(() => getLocale(state.lang), [state.lang]);
  const stats = useMemo(() => calcOverallStats(state), [state]);

  const showToast = (message: string, type: ToastItem['type'] = 'success') => {
    const id = Date.now() + Math.random();
    setToasts((prev) => [...prev.slice(-2), { id, message, type }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3200);
  };

  // Sync HTML lang, dir, and dark class
  useEffect(() => {
    const html = document.documentElement;
    html.lang = state.lang;
    html.dir = isRtlLanguage(state.lang) ? 'rtl' : 'ltr';
    if (state.theme === 'dark') {
      html.classList.add('dark');
    } else {
      html.classList.remove('dark');
    }
  }, [state.lang, state.theme]);

  // Follow device/OS auto-rotate setting natively (clear any previous lock or legacy key)
  useEffect(() => {
    try {
      localStorage.removeItem('ut_layout_mode');
      window.screen?.orientation?.unlock?.();
    } catch {
      // Orientation unlock is optional and silently ignored where unsupported
    }
  }, []);

  // Persist to localStorage automatically
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore storage quota errors gracefully
    }
  }, [state]);

  // Automatically resolve university logo if universityName is set without a logo yet
  useEffect(() => {
    const uniName = state.config.universityName.trim();
    if (!uniName || uniName.length < 3 || state.config.universityLogo) return;
    let cancelled = false;
    void resolveUniversityLogo(uniName, state.config.universityDomain).then((resolved) => {
      if (!cancelled && resolved) {
        setState((prev) => {
          if (prev.config.universityName.trim() !== uniName || prev.config.universityLogo) {
            return prev;
          }
          return {
            ...prev,
            config: {
              ...prev.config,
              universityDomain: resolved.domain || prev.config.universityDomain,
              universityLogo: resolved.logoUrl,
            },
          };
        });
      }
    });
    return () => {
      cancelled = true;
    };
  }, [state.config.universityName, state.config.universityDomain, state.config.universityLogo]);

  // Firebase Auth listener + load cloud workspace for verified users
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (nextUser) => {
      setUser(nextUser);
      setUserPhotoUrl(resolveUserPhotoUrl(nextUser));
      setAuthReady(true);
      if (nextUser && nextUser.emailVerified) {
        setSyncing(true);
        try {
          const remote = await loadUserWorkspace(nextUser);
          if (remote) {
            skipNextCloudSave.current = true;
            setState((prev) => hydrateState({ ...prev, ...remote }));
          }
          setCloudLoaded(true);
        } catch {
          // Non-fatal: continue with local data until network/auth recovers
        } finally {
          setSyncing(false);
        }
      } else {
        setCloudLoaded(false);
      }
    });
    return () => unsub();
  }, []);

  // Debounced auto-save to Firestore whenever verified user updates state
  useEffect(() => {
    if (!authReady || !user || !user.emailVerified || !cloudLoaded) return;
    if (skipNextCloudSave.current) {
      skipNextCloudSave.current = false;
      return;
    }

    const timer = window.setTimeout(async () => {
      setSyncing(true);
      try {
        await saveUserWorkspace(user, state);
      } catch {
        // Handled silently in background; local backup remains intact
      } finally {
        setSyncing(false);
      }
    }, 850);

    return () => window.clearTimeout(timer);
  }, [state, user, authReady, cloudLoaded]);

  // URL #template= safe importer
  useEffect(() => {
    const hash = window.location.hash || '';
    if (!hash.startsWith('#template=')) return;
    const decoded = decodeTemplatePayload(hash.slice('#template='.length));
    if (!decoded || decoded.plan.length === 0) return;

    window.history.replaceState(null, '', window.location.pathname + window.location.search);
    setConfirmDialog({
      title:
        state.lang === 'ar'
          ? 'استيراد خطة دراسية مشتركة'
          : state.lang === 'fr'
            ? 'Importer un plan partagé'
            : 'Import Shared Degree Plan',
      message:
        state.lang === 'ar'
          ? `تم استلام خطة تحتوي على ${decoded.plan.length} مقرر. هل تريد استبدال خطتك الحالية بها؟`
          : state.lang === 'fr'
            ? `Un plan contenant ${decoded.plan.length} cours a été détecté. Voulez-vous remplacer votre plan actuel ?`
            : `A shared plan with ${decoded.plan.length} courses was detected. Replace your current plan?`,
      confirmLabel: dict.saveChanges,
      onConfirm: () => {
        setState((prev) => ({
          ...prev,
          config: { ...prev.config, ...decoded.config },
          plan: recalculateGatewayUnlocks(
            decoded.plan.map((p) => ({ ...p, status: 'remaining', term: '' }))
          ),
          activeCourses: [],
          completedArchive: [],
        }));
        showToast(
          state.lang === 'ar'
            ? 'تم استيراد الخطة بنجاح'
            : state.lang === 'fr'
              ? 'Plan importé avec succès'
              : 'Plan imported successfully'
        );
      },
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // State updaters
  const handleAddActiveCourse = (course: ActiveCourse) => {
    setState((prev) => {
      const existsInActive = prev.activeCourses.some(
        (c) => normalizeCodeKey(c.code) === normalizeCodeKey(course.code)
      );
      const nextActive = existsInActive
        ? prev.activeCourses.map((c) =>
            normalizeCodeKey(c.code) === normalizeCodeKey(course.code) ? course : c
          )
        : [...prev.activeCourses, course];

      const inPlan = prev.plan.some(
        (p) => normalizeCodeKey(p.code) === normalizeCodeKey(course.code)
      );
      const nextPlan = inPlan
        ? prev.plan.map((p) =>
            normalizeCodeKey(p.code) === normalizeCodeKey(course.code)
              ? { ...p, status: 'current' as CourseStatus, term: p.term || getDefaultTermLabel(prev.lang) }
              : p
          )
        : recalculateGatewayUnlocks([
            ...prev.plan,
            {
              code: course.code,
              name: course.name,
              ch: course.ch,
              cat: 'major',
              prereqs: [],
              status: 'current',
              term: getDefaultTermLabel(prev.lang),
            },
          ]);

      return {
        ...prev,
        activeCourses: nextActive,
        selectedSimCode: prev.activeTab === 'simulator' ? course.code : '',
        plan: nextPlan,
      };
    });
    showToast(
      state.lang === 'ar'
        ? `تمت إضافة ${course.code} إلى الفصل الحالي`
        : state.lang === 'fr'
          ? `${course.code} ajouté au semestre`
          : `Added ${course.code} to current semester`
    );
  };

  const handleRegisterPlanCourse = (code: string) => {
    const planCourse = state.plan.find((p) => normalizeCodeKey(p.code) === normalizeCodeKey(code));
    if (!planCourse) return;
    handleAddActiveCourse({
      code: planCourse.code,
      name: planCourse.name,
      ch: planCourse.ch || 3,
      attendance: 100,
      pendingExcuse: false,
      excuseNote: '',
      items: createAssessmentPreset('standard', state.lang),
    });
  };

  const handleRemoveActiveCourse = (code: string) => {
    setConfirmDialog({
      title: dict.deleteLabel,
      message:
        state.lang === 'ar'
          ? `هل تريد إزالة المقرر ${code} من الفصل الحالي؟`
          : state.lang === 'fr'
            ? `Retirer le cours ${code} du semestre en cours ?`
            : `Remove ${code} from current semester?`,
      confirmLabel: dict.deleteLabel,
      destructive: true,
      onConfirm: () => {
        setState((prev) => {
          const nextActive = prev.activeCourses.filter(
            (c) => normalizeCodeKey(c.code) !== normalizeCodeKey(code)
          );
          const nextPlan = prev.plan.map((p) =>
            normalizeCodeKey(p.code) === normalizeCodeKey(code) && p.status === 'current'
              ? { ...p, status: 'remaining' as CourseStatus }
              : p
          );
          return {
            ...prev,
            activeCourses: nextActive,
            selectedSimCode:
              prev.selectedSimCode === code ? '' : prev.selectedSimCode,
            plan: nextPlan,
          };
        });
      },
    });
  };

  const handleUpdateItem = (
    code: string,
    itemIndex: number,
    patch: Partial<ActiveCourse['items'][number]>
  ) => {
    setState((prev) => ({
      ...prev,
      activeCourses: prev.activeCourses.map((c) => {
        if (normalizeCodeKey(c.code) !== normalizeCodeKey(code)) return c;
        return {
          ...c,
          items: c.items.map((it, idx) => (idx === itemIndex ? { ...it, ...patch } : it)),
        };
      }),
    }));
  };

  const handleAddItem = (code: string) => {
    setState((prev) => ({
      ...prev,
      activeCourses: prev.activeCourses.map((c) => {
        if (normalizeCodeKey(c.code) !== normalizeCodeKey(code)) return c;
        return {
          ...c,
          items: [
            ...c.items,
            {
              id: `item_${Date.now()}`,
              name: `${dict.addItem} ${c.items.length + 1}`,
              weight: 10,
              max: 10,
              score: 0,
              graded: false,
            },
          ],
        };
      }),
    }));
  };

  const handleDeleteItem = (code: string, itemIndex: number) => {
    setState((prev) => ({
      ...prev,
      activeCourses: prev.activeCourses.map((c) => {
        if (normalizeCodeKey(c.code) !== normalizeCodeKey(code)) return c;
        if (c.items.length <= 1) return c;
        return {
          ...c,
          items: c.items.filter((_, idx) => idx !== itemIndex),
        };
      }),
    }));
  };

  const handleMoveItem = (code: string, itemIndex: number, direction: 'up' | 'down') => {
    setState((prev) => ({
      ...prev,
      activeCourses: prev.activeCourses.map((c) => {
        if (normalizeCodeKey(c.code) !== normalizeCodeKey(code)) return c;
        const targetIndex = direction === 'up' ? itemIndex - 1 : itemIndex + 1;
        if (targetIndex < 0 || targetIndex >= c.items.length) return c;
        const nextItems = [...c.items];
        const [moved] = nextItems.splice(itemIndex, 1);
        nextItems.splice(targetIndex, 0, moved);
        return { ...c, items: nextItems };
      }),
    }));
  };

  const handleSaveCourseDraft = (updatedCourse: ActiveCourse) => {
    setState((prev) => ({
      ...prev,
      activeCourses: prev.activeCourses.map((c) =>
        normalizeCodeKey(c.code) === normalizeCodeKey(updatedCourse.code) ? updatedCourse : c
      ),
    }));
    showToast(dict.changesSavedToast);
  };

  const handleUpdateAttendance = (code: string, value: number) => {
    const safe = Math.min(100, Math.max(0, value));
    setState((prev) => ({
      ...prev,
      activeCourses: prev.activeCourses.map((c) =>
        normalizeCodeKey(c.code) === normalizeCodeKey(code) ? { ...c, attendance: safe } : c
      ),
    }));
  };

  const handleToggleExcuse = (code: string, checked: boolean) => {
    setState((prev) => ({
      ...prev,
      activeCourses: prev.activeCourses.map((c) =>
        normalizeCodeKey(c.code) === normalizeCodeKey(code)
          ? {
              ...c,
              pendingExcuse: checked,
              excuseNote: checked ? c.excuseNote || dict.excuseDefaultNote : '',
            }
          : c
      ),
    }));
  };

  const handleUpdateExcuseNote = (code: string, note: string) => {
    setState((prev) => ({
      ...prev,
      activeCourses: prev.activeCourses.map((c) =>
        normalizeCodeKey(c.code) === normalizeCodeKey(code) ? { ...c, excuseNote: note } : c
      ),
    }));
  };

  const handleApproveCourse = (code: string, courseOverride?: ActiveCourse) => {
    const course =
      courseOverride ||
      state.activeCourses.find((c) => normalizeCodeKey(c.code) === normalizeCodeKey(code));
    if (!course) return;

    const scale = state.config.scale;
    const metrics = calcCourseMetrics(course, scale);
    const termLabel = getDefaultTermLabel(state.lang);
    const nonGpa = course.nonGpaStatus || null;

    const nextPlanStatus: CourseStatus =
      nonGpa === 'NP' ? 'no_pass' : nonGpa === 'W' ? 'withdrawn' : 'completed';
    const nextLetter = nonGpa || metrics.grade.letter;
    const nextPoints = nonGpa ? null : metrics.grade.points;
    const nextScore = nonGpa ? null : metrics.projectedTotal;
    const shouldArchive = nextPlanStatus === 'completed';

    setState((prev) => {
      const nextActive = prev.activeCourses.filter(
        (c) => normalizeCodeKey(c.code) !== normalizeCodeKey(code)
      );
      const inPlan = prev.plan.some((p) => normalizeCodeKey(p.code) === normalizeCodeKey(code));
      const nextPlan = inPlan
        ? prev.plan.map((p) =>
            normalizeCodeKey(p.code) === normalizeCodeKey(code)
              ? {
                  ...p,
                  status: nextPlanStatus,
                  term: p.term || termLabel,
                  finalScore: nextScore,
                  finalLetter: nextLetter,
                  finalPoints: nextPoints,
                  gradeScale: scale,
                }
              : p
          )
        : recalculateGatewayUnlocks([
            ...prev.plan,
            {
              code: course.code,
              name: course.name,
              ch: course.ch,
              cat: 'major',
              prereqs: [],
              status: nextPlanStatus,
              term: termLabel,
              finalScore: nextScore,
              finalLetter: nextLetter,
              finalPoints: nextPoints,
              gradeScale: scale,
            },
          ]);

      const filteredArchive = prev.completedArchive.filter(
        (a) => normalizeCodeKey(a.code) !== normalizeCodeKey(code)
      );

      const nextArchive = shouldArchive
        ? [
            {
              code: course.code,
              name: course.name,
              ch: course.ch,
              finalScore: nextScore,
              finalLetter: nextLetter,
              finalPoints: nextPoints,
              gradeScale: scale,
              term: termLabel,
              savedCourseData: course,
            } as CompletedArchiveItem,
            ...filteredArchive,
          ]
        : filteredArchive;

      return {
        ...prev,
        activeCourses: nextActive,
        selectedSimCode: '',
        plan: nextPlan,
        completedArchive: nextArchive,
      };
    });

    showToast(
      nonGpa
        ? `${course.code} → ${nonGpa}`
        : `${course.code} → ${nextLetter} (${formatGpaValue(metrics.grade.points, scale)})`
    );
  };

  const handleEditCompletedSave = (code: string, payload: CompletedGradeSavePayload) => {
    const scale = state.config.scale;
    const isNonEarning = payload.mode === 'NP' || payload.mode === 'W';
    const nextPlanStatus: CourseStatus =
      payload.mode === 'NP' ? 'no_pass' : payload.mode === 'W' ? 'withdrawn' : 'completed';

    setState((prev) => ({
      ...prev,
      plan: prev.plan.map((p) =>
        normalizeCodeKey(p.code) === normalizeCodeKey(code)
          ? {
              ...p,
              status: nextPlanStatus,
              finalScore: payload.finalScore,
              finalLetter: payload.finalLetter,
              finalPoints: payload.finalPoints,
              gradeScale: scale,
              term: payload.term,
            }
          : p
      ),
      completedArchive: isNonEarning
        ? prev.completedArchive.filter((a) => normalizeCodeKey(a.code) !== normalizeCodeKey(code))
        : prev.completedArchive.map((a) =>
            normalizeCodeKey(a.code) === normalizeCodeKey(code)
              ? {
                  ...a,
                  finalScore: payload.finalScore,
                  finalLetter: payload.finalLetter,
                  finalPoints: payload.finalPoints,
                  gradeScale: scale,
                  term: payload.term,
                }
              : a
          ),
    }));
  };

  const handleUndoCompleted = (code: string) => {
    const arch = state.completedArchive.find(
      (a) => normalizeCodeKey(a.code) === normalizeCodeKey(code)
    );
    if (!arch) return;
    const restored: ActiveCourse = arch.savedCourseData || {
      code: arch.code,
      name: arch.name,
      ch: arch.ch || 3,
      attendance: 100,
      pendingExcuse: false,
      excuseNote: '',
      items: createAssessmentPreset('standard', state.lang),
    };

    setState((prev) => ({
      ...prev,
      activeCourses: [
        ...prev.activeCourses.filter((c) => normalizeCodeKey(c.code) !== normalizeCodeKey(code)),
        restored,
      ],
      selectedSimCode: '',
      completedArchive: prev.completedArchive.filter(
        (a) => normalizeCodeKey(a.code) !== normalizeCodeKey(code)
      ),
      plan: prev.plan.map((p) =>
        normalizeCodeKey(p.code) === normalizeCodeKey(code)
          ? {
              ...p,
              status: 'current',
              finalScore: null,
              finalLetter: '',
              finalPoints: null,
            }
          : p
      ),
    }));

    showToast(
      state.lang === 'ar'
        ? `تمت إعادة ${arch.code} إلى الفصل الحالي`
        : state.lang === 'fr'
          ? `${arch.code} remis dans le semestre en cours`
          : `Moved ${arch.code} back to current semester for retake`
    );
  };

  const handleRetakeLater = (code: string) => {
    const arch = state.completedArchive.find(
      (a) => normalizeCodeKey(a.code) === normalizeCodeKey(code)
    );
    if (!arch) return;

    setState((prev) => ({
      ...prev,
      completedArchive: prev.completedArchive.filter(
        (a) => normalizeCodeKey(a.code) !== normalizeCodeKey(code)
      ),
      plan: prev.plan.map((p) =>
        normalizeCodeKey(p.code) === normalizeCodeKey(code)
          ? {
              ...p,
              status: 'retake',
              finalScore: null,
              finalLetter: '',
              finalPoints: null,
            }
          : p
      ),
    }));

    showToast(
      state.lang === 'ar'
        ? `تمت جدولة ${arch.code} للإعادة في الخطة والمخطط`
        : state.lang === 'fr'
          ? `${arch.code} marqué à reprendre dans le planificateur`
          : `Scheduled ${arch.code} for retake in Plan & Planner`,
      'info'
    );
  };

  const handleSavePlanCourse = (course: PlanCourse, originalCode?: string) => {
    setState((prev) => {
      let nextPlan: PlanCourse[];
      if (originalCode) {
        nextPlan = prev.plan.map((p) =>
          normalizeCodeKey(p.code) === normalizeCodeKey(originalCode) ? course : p
        );
      } else {
        const exists = prev.plan.some(
          (p) => normalizeCodeKey(p.code) === normalizeCodeKey(course.code)
        );
        nextPlan = exists
          ? prev.plan.map((p) =>
              normalizeCodeKey(p.code) === normalizeCodeKey(course.code) ? course : p
            )
          : [...prev.plan, course];
      }
      return {
        ...prev,
        plan: recalculateGatewayUnlocks(nextPlan),
      };
    });
  };

  const handleDeletePlanCourse = (code: string) => {
    setConfirmDialog({
      title: dict.deleteLabel,
      message:
        state.lang === 'ar'
          ? `هل تريد حذف المقرر ${code} من خطة التخصص؟`
          : state.lang === 'fr'
            ? `Supprimer le cours ${code} du plan d’études ?`
            : `Delete course ${code} from your degree plan?`,
      confirmLabel: dict.deleteLabel,
      destructive: true,
      onConfirm: () => {
        setState((prev) => {
          const nextPlan = recalculateGatewayUnlocks(
            prev.plan.filter((p) => normalizeCodeKey(p.code) !== normalizeCodeKey(code))
          );
          const nextActive = prev.activeCourses.filter(
            (c) => normalizeCodeKey(c.code) !== normalizeCodeKey(code)
          );
          const nextArchive = prev.completedArchive.filter(
            (a) => normalizeCodeKey(a.code) !== normalizeCodeKey(code)
          );
          return {
            ...prev,
            plan: nextPlan,
            activeCourses: nextActive,
            completedArchive: nextArchive,
          };
        });
      },
    });
  };

  const handleChangePlanStatus = (code: string, status: CourseStatus) => {
    setState((prev) => {
      const target = prev.plan.find((p) => normalizeCodeKey(p.code) === normalizeCodeKey(code));
      if (!target) return prev;

      const nextPlan = prev.plan.map((p) =>
        normalizeCodeKey(p.code) === normalizeCodeKey(code) ? { ...p, status } : p
      );

      let nextActive = prev.activeCourses;
      if (
        status === 'current' &&
        !prev.activeCourses.some((ac) => normalizeCodeKey(ac.code) === normalizeCodeKey(code))
      ) {
        nextActive = [
          ...prev.activeCourses,
          {
            code: target.code,
            name: target.name,
            ch: target.ch || 3,
            attendance: 100,
            pendingExcuse: false,
            excuseNote: '',
            items: createAssessmentPreset('standard', prev.lang),
          },
        ];
      } else if (status !== 'current') {
        nextActive = prev.activeCourses.filter(
          (ac) => normalizeCodeKey(ac.code) !== normalizeCodeKey(code)
        );
      }

      const nextArchive = syncArchiveWithPlan(nextPlan, prev.completedArchive);
      return {
        ...prev,
        plan: nextPlan,
        activeCourses: nextActive,
        completedArchive: nextArchive,
      };
    });
  };

  const handleBulkImport = (courses: PlanCourse[]) => {
    setState((prev) => {
      const existingKeys = new Set(prev.plan.map((p) => normalizeCodeKey(p.code)));
      const merged = [...prev.plan];
      for (const c of courses) {
        if (!existingKeys.has(normalizeCodeKey(c.code))) {
          merged.push(c);
          existingKeys.add(normalizeCodeKey(c.code));
        }
      }
      return { ...prev, plan: recalculateGatewayUnlocks(merged) };
    });
    showToast(`+${courses.length} ${dict.coursesWord}`);
  };

  const handleActivateCurriculum = (profile: CurriculumProfile) => {
    const nextUniName =
      profile.isTemplate && !findKnownUniversityDomain(profile.university)
        ? state.config.universityName
        : profile.university;
    const detectedDomain = findKnownUniversityDomain(nextUniName);
    const detectedLogo = detectedDomain ? getFaviconLogoUrl(detectedDomain) : '';

    setState((prev) => {
      const cloned = recalculateGatewayUnlocks(
        profile.courses.map((c) => ({ ...c, status: 'remaining' as CourseStatus, term: '' }))
      );
      const sumCh = cloned.reduce((s, c) => s + (Number(c.ch) || 3), 0);
      const isStarterSample = Boolean(profile.isTemplate) && sumCh < 75;
      const totalCh = isStarterSample ? 120 : sumCh || prev.config.totalCh;
      const isShortDegree = !isStarterSample && totalCh < 75;
      return {
        ...prev,
        activeCurriculumId: profile.id,
        config: {
          ...prev.config,
          universityName: nextUniName,
          collegeName: profile.college || prev.config.collegeName,
          majorName: profile.major,
          degreeLevel: isStarterSample
            ? 'bachelor'
            : isShortDegree
              ? 'master'
              : prev.config.degreeLevel,
          totalCh,
          internshipEnabled: isStarterSample
            ? true
            : isShortDegree
              ? false
              : prev.config.internshipEnabled,
          internshipCh: isStarterSample
            ? prev.config.internshipCh || 75
            : isShortDegree
              ? 0
              : prev.config.internshipCh || 75,
          universityDomain: detectedDomain || prev.config.universityDomain,
          universityLogo: detectedLogo || prev.config.universityLogo,
        },
        plan: cloned,
        activeCourses: [],
        completedArchive: [],
        selectedSimCode: '',
      };
    });

    if (!detectedLogo && nextUniName.trim().length >= 3) {
      void resolveUniversityLogo(nextUniName).then((resolved) => {
        if (resolved) {
          setState((prev) => ({
            ...prev,
            config: {
              ...prev.config,
              universityDomain: resolved.domain || prev.config.universityDomain,
              universityLogo: prev.config.universityLogo || resolved.logoUrl,
            },
          }));
        }
      });
    }
    showToast(profile.major);
  };

  const handleStartBlankPlan = () => {
    setState((prev) => ({
      ...prev,
      activeCurriculumId: '',
      plan: [],
      activeCourses: [],
      completedArchive: [],
      selectedSimCode: '',
    }));
    showToast(dict.startBlankPlan, 'info');
  };

  const handleClearEntirePlan = () => {
    setConfirmDialog({
      title: dict.clearCurrentPlan,
      message:
        state.lang === 'ar'
          ? 'سيتم مسح جميع المقررات في الخطة الحالية والمقررات المسجلة والأرشيف، وحذف الملف المرفوع المرتبط بها نهائياً. هل أنت متأكد؟'
          : state.lang === 'fr'
            ? 'Tous les cours du plan actuel, du semestre en cours et le fichier associé seront supprimés. Continuer ?'
            : 'This will remove all courses in your current plan, active semester courses, archive, and its linked uploaded file. Continue?',
      confirmLabel: dict.clearCurrentPlan,
      destructive: true,
      onConfirm: () => {
        setState((prev) => ({
          ...prev,
          curriculumProfiles: prev.activeCurriculumId
            ? prev.curriculumProfiles.filter((p) => p.id !== prev.activeCurriculumId)
            : prev.curriculumProfiles,
          activeCurriculumId: '',
          plan: [],
          activeCourses: [],
          completedArchive: [],
          selectedSimCode: '',
        }));
        showToast(dict.clearCurrentPlan, 'info');
      },
    });
  };

  const handleDeleteCurriculumProfile = (id: string) => {
    const target = state.curriculumProfiles.find((p) => p.id === id);
    const isActive = state.activeCurriculumId === id;
    setConfirmDialog({
      title: dict.deleteFileAndCourses,
      message: isActive
        ? state.lang === 'ar'
          ? `سيتم حذف الملف "${target?.sourceFile || target?.university || ''}" ومسح جميع مواده من الموقع بالكامل. هل أنت متأكد؟`
          : state.lang === 'fr'
            ? `Le fichier « ${target?.sourceFile || ''} » et tous ses cours chargés seront supprimés. Continuer ?`
            : `This will delete "${target?.sourceFile || ''}" and wipe all of its imported courses from the app. Continue?`
        : state.lang === 'ar'
          ? `هل تريد حذف الملف "${target?.sourceFile || target?.university || ''}" من المكتبة؟`
          : state.lang === 'fr'
            ? `Supprimer le fichier « ${target?.sourceFile || ''} » de la bibliothèque ?`
            : `Delete "${target?.sourceFile || ''}" from your curriculum library?`,
      confirmLabel: dict.deleteLabel,
      destructive: true,
      onConfirm: () => {
        setState((prev) => {
          const nextProfiles = prev.curriculumProfiles.filter((p) => p.id !== id);
          if (prev.activeCurriculumId === id) {
            return {
              ...prev,
              curriculumProfiles: nextProfiles,
              activeCurriculumId: '',
              plan: [],
              activeCourses: [],
              completedArchive: [],
              selectedSimCode: '',
            };
          }
          return {
            ...prev,
            curriculumProfiles: nextProfiles,
          };
        });
        showToast(dict.deleteFileAndCourses, 'info');
      },
    });
  };

  const handleSaveUploadedProfile = (profile: CurriculumProfile) => {
    setState((prev) => ({
      ...prev,
      curriculumProfiles: [profile, ...prev.curriculumProfiles],
    }));
    handleActivateCurriculum(profile);
  };

  const handleSharePlan = async () => {
    if (state.plan.length === 0) return;
    const encoded = encodeTemplatePayload(state.config, state.plan);
    const url = `${window.location.origin}${window.location.pathname}#template=${encoded}`;
    try {
      await navigator.clipboard.writeText(url);
      showToast(
        state.lang === 'ar'
          ? 'تم نسخ رابط مشاركة الخطة!'
          : state.lang === 'fr'
            ? 'Lien de partage copié !'
            : 'Shareable plan link copied!'
      );
    } catch {
      showToast(url, 'info');
    }
  };

  const handleExportCsv = () => {
    const csv = buildPlanCsv(state.plan);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `degree-plan-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleExportJson = () => {
    const now = new Date().toISOString();
    const payload = { ...state, lastBackupAt: now };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `university-tracker-backup-${now.slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    setState((prev) => ({ ...prev, lastBackupAt: now }));
    showToast(dict.exportJson);
  };

  const handleImportJson = async (file: File) => {
    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
      localStorage.setItem(SAFETY_BACKUP_KEY, JSON.stringify(state));
      setState(hydrateState(parsed));
      showToast(
        state.lang === 'ar'
          ? 'تمت استعادة النسخة الاحتياطية بنجاح'
          : state.lang === 'fr'
            ? 'Sauvegarde restaurée avec succès'
            : 'Backup restored successfully'
      );
    } catch {
      showToast(
        state.lang === 'ar'
          ? 'ملف النسخة الاحتياطية غير صالح'
          : state.lang === 'fr'
            ? 'Fichier de sauvegarde invalide'
            : 'Invalid backup JSON file',
        'error'
      );
    }
  };

  const syncImmediatelyIfSignedIn = async (nextState: AppState) => {
    if (user && user.emailVerified && cloudLoaded) {
      skipNextCloudSave.current = true;
      setSyncing(true);
      try {
        await saveUserWorkspace(user, nextState);
      } catch {
        // Handled cleanly; local state updated
      } finally {
        setSyncing(false);
      }
    }
  };

  const handleDeleteAllFilesAndPlan = () => {
    setConfirmDialog({
      title: dict.deleteAllFilesPlanBtn,
      message:
        state.lang === 'ar'
          ? 'سيتم حذف جميع الملفات المرفوعة (PDF/CSV) وجميع المقررات في الخطة والفصل الحالي والأرشيف من جهازك ومن السحابة نهائياً، مع الإبقاء على إعدادات الجامعة واللغة. هل أنت متأكد؟'
          : state.lang === 'fr'
            ? 'Tous les fichiers importés et tous les cours (plan, semestre en cours, archive) seront supprimés localement et dans le cloud. Continuer ?'
            : 'All uploaded curriculum files and all courses (plan, current semester, archive) will be wiped locally and in the cloud, while keeping your university settings. Continue?',
      confirmLabel: dict.deleteLabel,
      destructive: true,
      onConfirm: () => {
        const nextState: AppState = {
          ...state,
          curriculumProfiles: [],
          activeCurriculumId: '',
          plan: [],
          activeCourses: [],
          completedArchive: [],
          selectedSimCode: '',
        };
        setState(nextState);
        void syncImmediatelyIfSignedIn(nextState);
        showToast(dict.deleteAllFilesPlanBtn, 'info');
      },
    });
  };

  const handleClearData = () => {
    setConfirmDialog({
      title: dict.fullResetBtn,
      message:
        state.lang === 'ar'
          ? 'سيتم حذف كل شيء بالكامل (الملفات المرفوعة، المقررات، المعدل السابق، وإعدادات الجامعة) من جهازك ومن حسابك السحابي للبدء من الصفر. هل أنت متأكد؟'
          : state.lang === 'fr'
            ? 'Toutes vos données (fichiers, cours, moyenne précédente et paramètres) seront effacées localement et dans le cloud. Continuer ?'
            : 'Everything (uploaded files, courses, previous GPA, and university settings) will be wiped locally and in the cloud for a completely fresh start. Continue?',
      confirmLabel: dict.fullResetBtn,
      destructive: true,
      onConfirm: () => {
        localStorage.removeItem(STORAGE_KEY);
        const fresh: AppState = {
          ...createInitialState(),
          lang: state.lang,
          theme: state.theme,
          activeCourses: [],
          plan: [],
          completedArchive: [],
          curriculumProfiles: [],
          activeCurriculumId: '',
          selectedSimCode: '',
        };
        setState(fresh);
        void syncImmediatelyIfSignedIn(fresh);
        showToast(dict.fullResetBtn, 'info');
      },
    });
  };

  const pageMeta: Record<NavTab, { title: string; sub: string }> = {
    dashboard: { title: dict.navDashboard, sub: dict.dashboardSub },
    simulator: { title: dict.navSimulator, sub: dict.simulatorSub },
    plan: { title: dict.navPlan, sub: dict.planSub },
    planner: { title: dict.navPlanner, sub: dict.plannerSub },
    completed: { title: dict.navCompleted, sub: dict.completedSub },
  };

  const uniCollegeLine = [
    state.config.universityName.trim(),
    state.config.collegeName.trim(),
  ]
    .filter(Boolean)
    .join(' • ');

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-[#0B1120] text-slate-900 dark:text-slate-100">
      {/* Sidebar & Mobile Bottom Nav */}
      <Sidebar
        activeTab={state.activeTab}
        lang={state.lang}
        theme={state.theme}
        config={state.config}
        dict={dict}
        user={user}
        userPhotoUrl={userPhotoUrl}
        syncing={syncing}
        onSelectTab={(tab) => setState((prev) => ({ ...prev, activeTab: tab }))}
        onChangeLanguage={(lang) => setState((prev) => ({ ...prev, lang }))}
        onToggleTheme={() =>
          setState((prev) => ({ ...prev, theme: prev.theme === 'dark' ? 'light' : 'dark' }))
        }
        onOpenUniversityIdentity={() => setUniversityModalOpen(true)}
        onOpenSettings={() => openSettingsModal('identity')}
        onOpenAuth={() => setAuthOpen(true)}
      />

      {/* Main Content Shell */}
      <div className="lg:ps-64 pb-24 lg:pb-12 min-h-screen flex flex-col">
        {/* Mobile Top Utility Bar */}
        <header className="lg:hidden sticky top-0 z-30 bg-white/95 dark:bg-[#111827]/95 backdrop-blur-md border-b border-slate-200 dark:border-slate-800 px-3.5 py-2 safe-top-bar flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => setUniversityModalOpen(true)}
            title={dict.universityIdentityTitle}
            className="flex items-center gap-2.5 min-w-0 text-start rounded-md py-0.5 pe-1 hover:bg-slate-100/80 dark:hover:bg-slate-800/70 transition-colors"
          >
            <UniversityLogoBadge config={state.config} size="sm" />
            <div className="min-w-0 leading-tight">
              <div className="text-xs sm:text-sm font-extrabold text-slate-900 dark:text-slate-100 truncate">
                {dict.appName}
              </div>
              <div className="text-[10px] font-semibold text-slate-500 dark:text-slate-400 truncate mt-0.5">
                {uniCollegeLine || dict.tapToSetUniversity}
              </div>
              {state.config.majorName.trim() && (
                <div className="text-[9px] font-medium text-slate-400 dark:text-slate-500 truncate">
                  {state.config.majorName.trim()}
                </div>
              )}
            </div>
          </button>

          <div className="flex items-center gap-1.5">
            <PWAInstallButton lang={state.lang} compact />

            {/* Single Clean Language Icon Dropdown */}
            <LanguageMenu
              lang={state.lang}
              ariaLabel={dict.changeLanguageLbl}
              placement="down"
              onChangeLanguage={(lang) => setState((prev) => ({ ...prev, lang }))}
              buttonClassName="p-2 rounded-md bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 flex items-center justify-center"
            />

            <button
              type="button"
              onClick={() =>
                setState((prev) => ({ ...prev, theme: prev.theme === 'dark' ? 'light' : 'dark' }))
              }
              className="p-2 rounded-md bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200"
              aria-label="Toggle theme"
            >
              {state.theme === 'dark' ? (
                <Sun className="w-4 h-4 text-amber-400" />
              ) : (
                <Moon className="w-4 h-4 text-[#1B365D]" />
              )}
            </button>

            <button
              type="button"
              onClick={() => setAuthOpen(true)}
              className="p-1 rounded-md bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700"
              aria-label={dict.account}
            >
              <UserAvatar user={user} photoUrlOverride={userPhotoUrl} size="sm" />
            </button>

            <button
              type="button"
              onClick={() => openSettingsModal('identity')}
              className="p-2 rounded-md bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200"
              aria-label={dict.settings}
            >
              <Settings className="w-4 h-4" />
            </button>
          </div>
        </header>

        {/* Unverified Email Banner */}
        {user && !user.emailVerified && (
          <div className="bg-amber-50 dark:bg-amber-950/30 border-b border-amber-200 dark:border-amber-900/50 px-4 sm:px-8 py-2.5">
            <div className="max-w-6xl mx-auto flex flex-wrap items-center justify-between gap-2 text-xs">
              <div className="flex items-center gap-2 text-slate-800 dark:text-slate-200">
                <Mail className="w-4 h-4 text-amber-700 dark:text-amber-400 shrink-0" />
                <span>{dict.verifyEmailBanner}</span>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={async () => {
                    await resendVerificationEmail(user);
                    showToast(dict.resendVerification, 'info');
                  }}
                  className="px-2.5 py-1 rounded-md bg-white dark:bg-[#111827] border border-slate-300 dark:border-slate-700 font-semibold"
                >
                  {dict.resendVerification}
                </button>
                <button
                  type="button"
                  onClick={async () => {
                    await reload(user);
                    if (auth.currentUser?.emailVerified) {
                      setUser(auth.currentUser);
                      setUserPhotoUrl(resolveUserPhotoUrl(auth.currentUser));
                      const remote = await loadUserWorkspace(auth.currentUser);
                      if (remote) {
                        skipNextCloudSave.current = true;
                        setState((prev) => hydrateState({ ...prev, ...remote }));
                      }
                      setCloudLoaded(true);
                      showToast(dict.cloudSynced);
                    }
                  }}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-[#1B365D] dark:bg-[#2563EB] text-white font-semibold"
                >
                  <RefreshCw className="w-3 h-3" />
                  <span>{dict.refreshStatus}</span>
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Main Workspace Container */}
        <main className="flex-1 w-full max-w-6xl mx-auto px-4 sm:px-8 py-6 sm:py-7 space-y-6">
          {/* Formal Page Header */}
          <div className="pb-4 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-end justify-between gap-4">
            <div className="min-w-0 space-y-1">
              <h2 className="text-xl sm:text-2xl font-extrabold tracking-tight text-slate-900 dark:text-slate-100">
                {pageMeta[state.activeTab].title}
              </h2>
              <p className="text-xs sm:text-[13px] text-slate-500 dark:text-slate-400">
                {pageMeta[state.activeTab].sub}
              </p>
            </div>

            {/* Formal Desktop Account/Sync Control */}
            <button
              type="button"
              onClick={() => setAuthOpen(true)}
              className="hidden lg:inline-flex items-center gap-2.5 px-3 py-1.5 rounded-md bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700 text-xs font-semibold text-slate-800 dark:text-slate-200 transition-colors"
            >
              <UserAvatar user={user} photoUrlOverride={userPhotoUrl} size="sm" />
              <span className="max-w-[160px] truncate">
                {user ? (syncing ? dict.syncingNow : user.displayName || user.email) : dict.signIn}
              </span>
              {user?.emailVerified && (
                <Cloud className="w-3.5 h-3.5 text-emerald-700 dark:text-emerald-400 shrink-0" />
              )}
            </button>
          </div>

          {/* Active View */}
          {state.activeTab === 'dashboard' && (
            <DashboardView
              state={state}
              stats={stats}
              dict={dict}
              onUpdatePrevCh={(val) => setState((prev) => ({ ...prev, prevCh: val }))}
              onUpdatePrevGpa={(val) => setState((prev) => ({ ...prev, prevGpa: val }))}
              onOpenAddActiveCourse={() => setAddActiveOpen(true)}
              onOpenAddPlanCourse={() => {
                setEditingPlanCourse(null);
                setPlanCourseModalOpen(true);
              }}
              onOpenSimulator={() => setState((prev) => ({ ...prev, activeTab: 'simulator' }))}
              onOpenPlanAvailable={() =>
                setState((prev) => ({ ...prev, activeTab: 'plan', planFilter: 'available' }))
              }
              onOpenCurriculum={() => setCurriculumOpen(true)}
              onRegisterPlanCourse={handleRegisterPlanCourse}
              onUpdateItem={handleUpdateItem}
              onMoveItem={handleMoveItem}
              onAddItem={handleAddItem}
              onDeleteItem={handleDeleteItem}
              onApproveCourse={handleApproveCourse}
              onRemoveActiveCourse={handleRemoveActiveCourse}
              onUpdateAttendance={handleUpdateAttendance}
              onToggleExcuse={handleToggleExcuse}
              onUpdateExcuseNote={handleUpdateExcuseNote}
            />
          )}

          {state.activeTab === 'simulator' && (
            <SimulatorView
              state={state}
              stats={stats}
              dict={dict}
              onSelectCourse={(code) => setState((prev) => ({ ...prev, selectedSimCode: code }))}
              onOpenAddCourse={() => setAddActiveOpen(true)}
              onRemoveActiveCourse={handleRemoveActiveCourse}
              onSaveCourseDraft={handleSaveCourseDraft}
              onApproveCourse={handleApproveCourse}
            />
          )}

          {state.activeTab === 'plan' && (
            <DegreePlanView
              state={state}
              dict={dict}
              onChangeFilter={(planFilter) => setState((prev) => ({ ...prev, planFilter }))}
              onChangeViewMode={(planViewMode) => setState((prev) => ({ ...prev, planViewMode }))}
              onOpenNewCourse={() => {
                setEditingPlanCourse(null);
                setPlanCourseModalOpen(true);
              }}
              onOpenBulkImport={() => setBulkImportOpen(true)}
              onOpenCurriculum={() => setCurriculumOpen(true)}
              onSharePlan={() => void handleSharePlan()}
              onExportCsv={handleExportCsv}
              onClearPlan={handleClearEntirePlan}
              onEditCourse={(course) => {
                setEditingPlanCourse(course);
                setPlanCourseModalOpen(true);
              }}
              onDeleteCourse={handleDeletePlanCourse}
              onChangeCourseStatus={handleChangePlanStatus}
            />
          )}

          {state.activeTab === 'planner' && (
            <SemesterPlannerView
              state={state}
              dict={dict}
              onChangeStartTerm={(plannerStartTerm) =>
                setState((prev) => ({ ...prev, plannerStartTerm }))
              }
              onChangeRegCh={(plannerRegCh) => setState((prev) => ({ ...prev, plannerRegCh }))}
              onChangeSumCh={(plannerSumCh) => setState((prev) => ({ ...prev, plannerSumCh }))}
              onOpenCurriculum={() => setCurriculumOpen(true)}
              onOpenAddPlanCourse={() => {
                setEditingPlanCourse(null);
                setPlanCourseModalOpen(true);
              }}
            />
          )}

          {state.activeTab === 'completed' && (
            <CompletedCoursesView
              state={state}
              dict={dict}
              onEditCompleted={(item) => setEditingCompleted(item)}
              onRetakeNow={handleUndoCompleted}
              onRetakeLater={handleRetakeLater}
            />
          )}

          {/* Subtle Legal / Privacy Footer */}
          <footer className="pt-4 border-t border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500 dark:text-slate-400">
            <span>{state.config.universityName.trim() || dict.appName}</span>
            <a
              href="./privacy.html"
              target="_blank"
              rel="noopener noreferrer"
              className="font-semibold text-slate-600 dark:text-slate-300 hover:text-[#1B365D] dark:hover:text-[#60A5FA] transition-colors"
            >
              {state.lang === 'ar'
                ? 'سياسة الخصوصية · Privacy Policy'
                : state.lang === 'fr'
                  ? 'Politique de confidentialité · Privacy Policy'
                  : 'Privacy Policy · سياسة الخصوصية'}
            </a>
          </footer>
        </main>
      </div>

      <OfflineBanner lang={state.lang} />

      {/* Modals */}
      <AddActiveCourseModal
        open={addActiveOpen}
        state={state}
        dict={dict}
        onClose={() => setAddActiveOpen(false)}
        onSave={handleAddActiveCourse}
      />

      <PlanCourseModal
        key={editingPlanCourse ? `edit-${editingPlanCourse.code}` : planCourseModalOpen ? 'new-open' : 'new-closed'}
        open={planCourseModalOpen}
        editingCourse={editingPlanCourse}
        dict={dict}
        onClose={() => {
          setPlanCourseModalOpen(false);
          setEditingPlanCourse(null);
        }}
        onSave={handleSavePlanCourse}
      />

      <EditCompletedModal
        key={editingCompleted ? `${editingCompleted.code}-${state.config.scale}` : 'none'}
        item={editingCompleted}
        scale={state.config.scale}
        lang={state.lang}
        dict={dict}
        onClose={() => setEditingCompleted(null)}
        onSave={handleEditCompletedSave}
      />

      <BulkImportModal
        open={bulkImportOpen}
        dict={dict}
        onClose={() => setBulkImportOpen(false)}
        onImport={handleBulkImport}
      />

      <UniversityIdentityModal
        key={universityModalOpen ? 'uni-identity-open' : 'uni-identity-closed'}
        open={universityModalOpen}
        config={state.config}
        dict={dict}
        onClose={() => setUniversityModalOpen(false)}
        onSave={(patch) => {
          setState((prev) => ({ ...prev, config: { ...prev.config, ...patch } }));
          showToast(dict.saveChanges);
        }}
      />

      <SettingsModal
        key={settingsOpen ? `settings-open-${settingsTab}` : 'settings-closed'}
        open={settingsOpen}
        initialTab={settingsTab}
        config={state.config}
        uploadedCount={state.curriculumProfiles.length}
        planCount={state.plan.length}
        lastBackupAt={state.lastBackupAt}
        dict={dict}
        onClose={() => setSettingsOpen(false)}
        onSave={(nextConfig) => {
          setState((prev) => ({ ...prev, config: nextConfig }));
          showToast(dict.saveChanges);
        }}
        onExportJson={handleExportJson}
        onImportJson={(f) => void handleImportJson(f)}
        onExportCsv={handleExportCsv}
        onDeleteAllFilesAndPlan={handleDeleteAllFilesAndPlan}
        onFullReset={handleClearData}
      />

      <CurriculumModal
        open={curriculumOpen}
        profiles={state.curriculumProfiles}
        activeId={state.activeCurriculumId}
        dict={dict}
        onClose={() => setCurriculumOpen(false)}
        onActivateProfile={handleActivateCurriculum}
        onStartBlank={handleStartBlankPlan}
        onSaveUploadedProfile={handleSaveUploadedProfile}
        onDeleteProfile={handleDeleteCurriculumProfile}
      />

      <AuthModal
        open={authOpen}
        user={user}
        userPhotoUrl={userPhotoUrl}
        lang={state.lang}
        dict={dict}
        syncing={syncing}
        onClose={() => setAuthOpen(false)}
        onEmailSignIn={async (email, pass) => {
          const signedIn = await loginWithEmail(email, pass);
          setUserPhotoUrl(resolveUserPhotoUrl(signedIn));
          showToast(dict.signIn);
        }}
        onEmailSignUp={async (email, pass, name) => {
          const signedUp = await registerWithEmail(email, pass, name);
          setUserPhotoUrl(resolveUserPhotoUrl(signedUp));
          showToast(dict.signUp);
        }}
        onGoogleSignIn={async () => {
          const res = await loginWithGoogle();
          setUser(res.user);
          setUserPhotoUrl(res.photoURL || resolveUserPhotoUrl(res.user));
          showToast(dict.cloudSynced);
        }}
        onLinkGoogle={async () => {
          const res = await linkGoogleAccount();
          setUser(res.user);
          setUserPhotoUrl(res.photoURL || resolveUserPhotoUrl(res.user));
          showToast(dict.cloudSynced);
        }}
        onResetPassword={async (email) => {
          await resetEmailPassword(email);
        }}
        onResendVerification={async () => {
          if (user) await resendVerificationEmail(user);
        }}
        onRefreshUser={async () => {
          if (!auth.currentUser) return;
          await reload(auth.currentUser);
          if (auth.currentUser?.emailVerified) {
            setUser(auth.currentUser);
            setUserPhotoUrl(resolveUserPhotoUrl(auth.currentUser));
            const remote = await loadUserWorkspace(auth.currentUser);
            if (remote) {
              skipNextCloudSave.current = true;
              setState((prev) => hydrateState({ ...prev, ...remote }));
            }
            setCloudLoaded(true);
            showToast(dict.cloudSynced);
          }
        }}
        onSignOut={async () => {
          await logoutUser();
          setUserPhotoUrl('');
          setCloudLoaded(false);
          showToast(dict.signOut, 'info');
        }}
      />

      <ConfirmDialog
        dialog={confirmDialog}
        cancelLabel={dict.cancel}
        onClose={() => setConfirmDialog(null)}
      />

      {/* Executive Floating Toasts */}
      <div className="fixed bottom-20 lg:bottom-6 end-4 sm:end-6 z-50 flex flex-col gap-2 pointer-events-none">
        {toasts.map((t) => (
          <div
            key={t.id}
            className="pointer-events-auto flex items-center gap-2.5 px-4 py-2.5 rounded-md bg-slate-900 dark:bg-slate-800 text-white text-xs font-semibold shadow-lg border border-slate-700"
          >
            {t.type === 'success' && <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />}
            {t.type === 'error' && <AlertCircle className="w-4 h-4 text-red-400 shrink-0" />}
            {t.type === 'info' && <Info className="w-4 h-4 text-blue-400 shrink-0" />}
            <span>{t.message}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
