import type {
  ActiveCourse,
  AppState,
  AssessmentItem,
  CurriculumProfile,
  Language,
  PlanCourse,
  UniversityConfig,
} from '../types/academic';

export const STORAGE_KEY = 'uni_tracker_v6_state';
export const LEGACY_STORAGE_KEYS = ['uni_tracker_v5_state', 'uni_tracker_v3'];
export const SAFETY_BACKUP_KEY = 'uni_tracker_last_safety_backup';

export function getDefaultTermLabel(lang: Language = 'ar'): string {
  const now = new Date();
  const year = now.getFullYear();
  const month = now.getMonth();
  if (month >= 8) {
    return lang === 'ar' ? `خريف ${year}` : lang === 'fr' ? `Automne ${year}` : `Fall ${year}`;
  }
  if (month >= 5) {
    return lang === 'ar' ? `صيف ${year}` : lang === 'fr' ? `Été ${year}` : `Summer ${year}`;
  }
  return lang === 'ar' ? `ربيع ${year}` : lang === 'fr' ? `Printemps ${year}` : `Spring ${year}`;
}

export function getDefaultStartTermKey(): string {
  const now = new Date();
  const year = now.getFullYear();
  const month = now.getMonth();
  const season = month >= 8 ? 'fall' : month >= 5 ? 'summer' : 'spring';
  return `${year}-${season}`;
}

// Optional Starter Template 1: Computer Science (Universal 120 CH sample)
export const CS_STARTER_PLAN: PlanCourse[] = [
  { code: 'CS 101', name: 'مقدمة في علوم الحاسوب · Intro to CS', ch: 3, cat: 'college', prereqs: [], status: 'current', term: '' },
  { code: 'MATH 101', name: 'التفاضل والتكامل 1 · Calculus I', ch: 3, cat: 'college', prereqs: [], status: 'remaining', term: '' },
  { code: 'ENGL 101', name: 'الكتابة الأكاديمية · Academic Writing', ch: 3, cat: 'university', prereqs: [], status: 'remaining', term: '' },
  { code: 'CS 102', name: 'البرمجة كائنية التوجه · OOP', ch: 3, cat: 'major', prereqs: ['CS 101'], status: 'remaining', term: '' },
  { code: 'MATH 201', name: 'الرياضيات المتقطعة · Discrete Math', ch: 3, cat: 'college', prereqs: ['MATH 101'], status: 'remaining', term: '' },
  { code: 'CS 201', name: 'هياكل البيانات والخوارزميات · Data Structures', ch: 3, cat: 'major', prereqs: ['CS 102'], status: 'remaining', term: '' },
  { code: 'CS 220', name: 'قواعد البيانات · Database Systems', ch: 3, cat: 'major', prereqs: ['CS 102'], status: 'remaining', term: '' },
  { code: 'CS 301', name: 'أنظمة التشغيل · Operating Systems', ch: 3, cat: 'major', prereqs: ['CS 201'], status: 'remaining', term: '' },
  { code: 'CS 310', name: 'شبكات الحاسوب · Computer Networks', ch: 3, cat: 'major', prereqs: ['CS 201'], status: 'remaining', term: '' },
  { code: 'CS 320', name: 'هندسة البرمجيات · Software Engineering', ch: 3, cat: 'major', prereqs: ['CS 201', 'CS 220'], status: 'remaining', term: '' },
  { code: 'CS 401', name: 'الذكاء الاصطناعي · Artificial Intelligence', ch: 3, cat: 'major', prereqs: ['CS 201', 'MATH 201'], status: 'remaining', term: '' },
  { code: 'CS 499', name: 'مشروع التخرج · Capstone Project', ch: 6, cat: 'elective', prereqs: ['75_CH'], status: 'remaining', term: '' },
];

// Optional Starter Template 2: General Business Administration
export const BUSINESS_STARTER_PLAN: PlanCourse[] = [
  { code: 'MGMT 101', name: 'مبادئ الإدارة · Principles of Management', ch: 3, cat: 'college', prereqs: [], status: 'current', term: '' },
  { code: 'MATH 110', name: 'الرياضيات للأعمال · Business Math', ch: 3, cat: 'college', prereqs: [], status: 'remaining', term: '' },
  { code: 'ACCT 101', name: 'المحاسبة المالية · Financial Accounting', ch: 3, cat: 'college', prereqs: ['MATH 110'], status: 'remaining', term: '' },
  { code: 'ECON 101', name: 'الاقتصاد الجزئي · Microeconomics', ch: 3, cat: 'college', prereqs: [], status: 'remaining', term: '' },
  { code: 'MRKT 201', name: 'مبادئ التسويق · Principles of Marketing', ch: 3, cat: 'major', prereqs: ['MGMT 101'], status: 'remaining', term: '' },
  { code: 'FINA 201', name: 'مبادئ المالية · Corporate Finance', ch: 3, cat: 'major', prereqs: ['ACCT 101'], status: 'remaining', term: '' },
  { code: 'HRM 210', name: 'إدارة الموارد البشرية · HR Management', ch: 3, cat: 'major', prereqs: ['MGMT 101'], status: 'remaining', term: '' },
  { code: 'OPS 301', name: 'إدارة العمليات · Operations Management', ch: 3, cat: 'major', prereqs: ['MGMT 101'], status: 'remaining', term: '' },
  { code: 'STRAT 401', name: 'الإدارة الاستراتيجية · Strategic Management', ch: 3, cat: 'major', prereqs: ['FINA 201', 'OPS 301'], status: 'remaining', term: '' },
  { code: 'INTERN 410', name: 'التدريب الميداني · Field Internship', ch: 3, cat: 'elective', prereqs: ['75_CH'], status: 'remaining', term: '' },
];

// Optional Starter Template 3: Lusail University SCM (120 CH — 40 courses)
export const LUSAIL_SCM_PLAN: PlanCourse[] = [
  { code: 'UNIV 101', name: 'النجاح في التعليم الجامعي', ch: 3, cat: 'university', prereqs: [], status: 'remaining', term: '' },
  { code: 'UNIV 201', name: 'القيادة والريادة والابتكار', ch: 3, cat: 'university', prereqs: [], status: 'remaining', term: '' },
  { code: 'SOCI 102', name: 'الثقافة الإسلامية والعالمية', ch: 3, cat: 'university', prereqs: [], status: 'remaining', term: '' },
  { code: 'COMM 103', name: 'اللغة والتواصل', ch: 3, cat: 'university', prereqs: [], status: 'remaining', term: '' },
  { code: 'HIST 103', name: 'تاريخ قطر', ch: 3, cat: 'university', prereqs: [], status: 'remaining', term: '' },
  { code: 'LAWC 305', name: 'الحوكمة', ch: 3, cat: 'university', prereqs: [], status: 'remaining', term: '' },
  { code: 'ARAB 101', name: 'اللغة العربية 1', ch: 3, cat: 'university', prereqs: [], status: 'remaining', term: '' },
  { code: 'ARAB 102', name: 'اللغة العربية 2', ch: 3, cat: 'university', prereqs: ['ARAB 101'], status: 'remaining', term: '' },
  { code: 'STDE 201', name: 'التنمية المستدامة', ch: 3, cat: 'university', prereqs: [], status: 'remaining', term: '' },
  { code: 'ENGL 101', name: 'إنجليزي 1', ch: 3, cat: 'university', prereqs: [], status: 'remaining', term: '' },
  { code: 'COMM 101', name: 'اتصالات الأعمال', ch: 3, cat: 'college', prereqs: [], status: 'remaining', term: '' },
  { code: 'MATH 110', name: 'الرياضيات للأعمال', ch: 3, cat: 'college', prereqs: [], status: 'remaining', term: '' },
  { code: 'MGMT 101', name: 'مبادئ الإدارة', ch: 3, cat: 'college', prereqs: [], status: 'remaining', term: '' },
  { code: 'STAT 101', name: 'الإحصاء للأعمال', ch: 3, cat: 'college', prereqs: [], status: 'remaining', term: '' },
  { code: 'ACCT 210', name: 'المحاسبة المالية', ch: 3, cat: 'college', prereqs: ['MATH 110'], status: 'remaining', term: '' },
  { code: 'ECON 201', name: 'مبادئ الاقتصاد الجزئي', ch: 3, cat: 'college', prereqs: ['MATH 110'], status: 'remaining', term: '' },
  { code: 'MIST 201', name: 'مبادئ نظم معلومات إدارية', ch: 3, cat: 'college', prereqs: [], status: 'remaining', term: '' },
  { code: 'ACCT 211', name: 'المحاسبة الإدارية', ch: 3, cat: 'college', prereqs: ['ACCT 210'], status: 'remaining', term: '' },
  { code: 'MRKT 207', name: 'مبادئ التسويق', ch: 3, cat: 'college', prereqs: [], status: 'remaining', term: '' },
  { code: 'ECON 202', name: 'مبادئ الاقتصاد الكلي', ch: 3, cat: 'college', prereqs: ['MATH 110'], status: 'remaining', term: '' },
  { code: 'FINA 301', name: 'مبادئ المالية', ch: 3, cat: 'college', prereqs: ['MATH 110'], status: 'remaining', term: '' },
  { code: 'MGMT 212', name: 'السلوك التنظيمي', ch: 3, cat: 'college', prereqs: ['MGMT 101'], status: 'remaining', term: '' },
  { code: 'MGMT 312', name: 'إدارة العمليات والإنتاج', ch: 3, cat: 'college', prereqs: ['MGMT 101'], status: 'remaining', term: '' },
  { code: 'MGMT 401', name: 'منهجية البحث العلمي في الأعمال', ch: 3, cat: 'college', prereqs: ['STAT 101'], status: 'remaining', term: '' },
  { code: 'MGMT 411', name: 'الإدارة الاستراتيجية', ch: 3, cat: 'college', prereqs: ['MGMT 312', 'FINA 301', 'ACCT 211'], status: 'remaining', term: '' },
  { code: 'LAWC 315', name: 'القانون البحري والجوي للأعمال', ch: 3, cat: 'major', prereqs: [], status: 'remaining', term: '' },
  { code: 'MGMT 210', name: 'إدارة الموارد البشرية', ch: 3, cat: 'major', prereqs: ['MGMT 101'], status: 'remaining', term: '' },
  { code: 'SCMT 201', name: 'مبادئ إدارة سلاسل الإمداد', ch: 3, cat: 'major', prereqs: [], status: 'remaining', term: '' },
  { code: 'SCMT 301', name: 'عمليات سلاسل الإمداد', ch: 3, cat: 'major', prereqs: ['SCMT 201'], status: 'remaining', term: '' },
  { code: 'SCMT 302', name: 'استراتيجية إدارة المشتريات', ch: 3, cat: 'major', prereqs: ['SCMT 201'], status: 'remaining', term: '' },
  { code: 'SCMT 303', name: 'إدارة التوزيع والنقل', ch: 3, cat: 'major', prereqs: ['SCMT 201'], status: 'remaining', term: '' },
  { code: 'SCMT 304', name: 'إدارة المخزون والمخازن', ch: 3, cat: 'major', prereqs: ['SCMT 201'], status: 'remaining', term: '' },
  { code: 'SCMT 401', name: 'جمع البيانات لإدارة سلاسل الإمداد', ch: 3, cat: 'major', prereqs: ['SCMT 201'], status: 'remaining', term: '' },
  { code: 'SCMT 402', name: 'الأنظمة اللوجستية العالمية', ch: 3, cat: 'major', prereqs: ['SCMT 201'], status: 'remaining', term: '' },
  { code: 'SCMT 403', name: 'نظم سلاسل الإمداد المتكاملة', ch: 3, cat: 'major', prereqs: ['SCMT 201'], status: 'remaining', term: '' },
  { code: 'ELEC-M1', name: 'متطلب تخصص اختياري 1', ch: 3, cat: 'elective', prereqs: [], status: 'remaining', term: '' },
  { code: 'ELEC-M2', name: 'متطلب تخصص اختياري 2', ch: 3, cat: 'elective', prereqs: [], status: 'remaining', term: '' },
  { code: 'MGMT 413', name: 'التدريب الميداني', ch: 3, cat: 'elective', prereqs: ['75_CH'], status: 'remaining', term: '' },
  { code: 'FREE 101', name: 'مقرر اختياري حر 1', ch: 3, cat: 'elective', prereqs: [], status: 'remaining', term: '' },
  { code: 'FREE 102', name: 'مقرر اختياري حر 2', ch: 3, cat: 'elective', prereqs: [], status: 'remaining', term: '' },
];

export const STARTER_TEMPLATES: CurriculumProfile[] = [
  {
    id: 'tpl_business_general',
    university: 'خطة عامة · General',
    college: 'إدارة الأعمال · Business',
    major: 'إدارة الأعمال · Business Administration',
    sourceFile: 'Starter Template',
    importedAt: '2026-01-01T00:00:00.000Z',
    courses: BUSINESS_STARTER_PLAN,
    isTemplate: true,
  },
  {
    id: 'tpl_cs_general',
    university: 'خطة عامة · General',
    college: 'الحاسوب والهندسة · Computing',
    major: 'علوم الحاسوب · Computer Science',
    sourceFile: 'Starter Template',
    importedAt: '2026-01-01T00:00:00.000Z',
    courses: CS_STARTER_PLAN,
    isTemplate: true,
  },
  {
    id: 'tpl_lusail_scm',
    university: 'جامعة لوسيل · Lusail University',
    college: 'كلية التجارة والأعمال',
    major: 'إدارة سلاسل الإمداد (120 ساعة)',
    sourceFile: 'Lusail SCM 120 CH Template',
    importedAt: '2026-01-01T00:00:00.000Z',
    courses: LUSAIL_SCM_PLAN,
    isTemplate: true,
  },
];

export const DEFAULT_CONFIG: UniversityConfig = {
  universityName: '',
  collegeName: '',
  majorName: '',
  degreeLevel: 'bachelor',
  totalCh: 120,
  scale: 'standard',
  internshipEnabled: true,
  internshipCh: 75,
  absenceLimit: 25,
  universityDomain: '',
  universityLogo: '',
};

export function createAssessmentPreset(template: string, lang: Language = 'ar'): AssessmentItem[] {
  const labels = {
    ar: {
      m1: 'المنتصف الأول (Midterm 1)',
      m2: 'المنتصف الثاني (Midterm 2)',
      mid: 'امتحان المنتصف (Midterm)',
      q: 'اختبارات قصيرة (Quizzes)',
      cw: 'أعمال السنة والمشاركة',
      proj: 'المشروع / الواجبات',
      c1: 'التقييم الأول',
      c2: 'التقييم الثاني',
      final: 'الامتحان النهائي (Final)',
    },
    en: {
      m1: 'Midterm 1',
      m2: 'Midterm 2',
      mid: 'Midterm Exam',
      q: 'Short Quizzes',
      cw: 'Coursework & Participation',
      proj: 'Project / Assignments',
      c1: 'Assessment 1',
      c2: 'Assessment 2',
      final: 'Final Exam',
    },
    fr: {
      m1: 'Partiel 1',
      m2: 'Partiel 2',
      mid: 'Examen partiel',
      q: 'Quiz / Interrogations',
      cw: 'Contrôle continu',
      proj: 'Projet / Travaux',
      c1: 'Évaluation 1',
      c2: 'Évaluation 2',
      final: 'Examen final',
    },
  }[lang];

  if (template === 'two_mids') {
    return [
      { id: 'm1', name: labels.m1, weight: 20, max: 20, score: 0, graded: false },
      { id: 'm2', name: labels.m2, weight: 20, max: 20, score: 0, graded: false },
      { id: 'cw', name: labels.cw, weight: 20, max: 20, score: 0, graded: false },
      { id: 'final', name: labels.final, weight: 40, max: 40, score: 0, graded: false },
    ];
  }
  if (template === 'univ') {
    return [
      { id: 'q1', name: labels.q, weight: 5, max: 5, score: 0, graded: false },
      { id: 'mid', name: labels.mid, weight: 30, max: 30, score: 0, graded: false },
      { id: 'cw', name: labels.cw, weight: 15, max: 15, score: 0, graded: false },
      { id: 'proj', name: labels.proj, weight: 10, max: 10, score: 0, graded: false },
      { id: 'final', name: labels.final, weight: 40, max: 40, score: 0, graded: false },
    ];
  }
  if (template === 'custom') {
    return [
      { id: 'c1', name: labels.c1, weight: 30, max: 30, score: 0, graded: false },
      { id: 'c2', name: labels.c2, weight: 30, max: 30, score: 0, graded: false },
      { id: 'final', name: labels.final, weight: 40, max: 40, score: 0, graded: false },
    ];
  }
  return [
    { id: 'mid', name: labels.mid, weight: 30, max: 30, score: 0, graded: false },
    { id: 'cw', name: labels.cw, weight: 20, max: 20, score: 0, graded: false },
    { id: 'proj', name: labels.proj, weight: 10, max: 10, score: 0, graded: false },
    { id: 'final', name: labels.final, weight: 40, max: 40, score: 0, graded: false },
  ];
}

export function createStarterActiveCourse(lang: Language = 'ar'): ActiveCourse {
  return {
    code: 'UNIV 101',
    name:
      lang === 'fr'
        ? 'Méthodologie universitaire'
        : lang === 'en'
          ? 'University Foundations'
          : 'مقرر فصلي تجريبي',
    ch: 3,
    attendance: 95,
    pendingExcuse: false,
    excuseNote: '',
    items: createAssessmentPreset('standard', lang).map((it, i) => ({
      ...it,
      score: i === 0 ? 27 : i === 1 ? 18 : i === 2 ? 9 : 36,
      graded: i === 0,
    })),
  };
}

export function createInitialState(): AppState {
  const starterCourse = createStarterActiveCourse('ar');
  return {
    version: '6.0',
    lang: 'ar',
    theme: 'dark',
    activeTab: 'dashboard',
    planFilter: 'all',
    planViewMode: 'cards',
    selectedSimCode: starterCourse.code,
    curriculumProfiles: [],
    activeCurriculumId: '',
    academicRecord: [],
    programs: [],
    activeProgramId: null,
    config: structuredClone(DEFAULT_CONFIG),
    prevCh: 0,
    prevGpa: 0,
    plannerStartTerm: getDefaultStartTermKey(),
    plannerRegCh: 12,
    plannerSumCh: 6,
    lastBackupAt: null,
    activeCourses: [starterCourse],
    completedArchive: [],
    plan: [
      {
        code: starterCourse.code,
        name: starterCourse.name,
        ch: 3,
        cat: 'university',
        prereqs: [],
        status: 'current',
        term: getDefaultTermLabel('ar'),
      },
    ],
  };
}
