import type {
  ActiveCourse,
  AppState,
  AssessmentItem,
  CurriculumProfile,
  PlanCourse,
  UniversityConfig,
} from '../types/academic';

export const STORAGE_KEY = 'uni_tracker_v5_state';
export const LEGACY_STORAGE_KEY = 'uni_tracker_v3';
export const SAFETY_BACKUP_KEY = 'uni_tracker_last_safety_backup';

export function getDefaultTermLabel(lang: 'ar' | 'en' = 'ar'): string {
  const now = new Date();
  const year = now.getFullYear();
  const month = now.getMonth();
  if (month >= 8) return lang === 'ar' ? `خريف ${year}` : `Fall ${year}`;
  if (month >= 5) return lang === 'ar' ? `صيف ${year}` : `Summer ${year}`;
  return lang === 'ar' ? `ربيع ${year}` : `Spring ${year}`;
}

export function getDefaultStartTermKey(): string {
  const now = new Date();
  const year = now.getFullYear();
  const month = now.getMonth();
  const season = month >= 8 ? 'fall' : month >= 5 ? 'summer' : 'spring';
  return `${year}-${season}`;
}

export const LUSAIL_SCM_PLAN: PlanCourse[] = [
  // University Requirements (30 CH - 10 Courses)
  { code: 'UNIV 101', nameAr: 'النجاح في التعليم الجامعي', nameEn: 'University Success', ch: 3, cat: 'university', prereqs: [], status: 'current', term: 'خريف 2026' },
  { code: 'UNIV 201', nameAr: 'القيادة والريادة والابتكار', nameEn: 'Leadership, Entrepreneurship & Innovation', ch: 3, cat: 'university', prereqs: [], status: 'remaining', term: '' },
  { code: 'SOCI 102', nameAr: 'الثقافة الإسلامية والعالمية', nameEn: 'Islamic & Global Culture', ch: 3, cat: 'university', prereqs: [], status: 'remaining', term: '' },
  { code: 'COMM 103', nameAr: 'اللغة والتواصل', nameEn: 'Language & Communication', ch: 3, cat: 'university', prereqs: [], status: 'remaining', term: '' },
  { code: 'HIST 103', nameAr: 'تاريخ قطر', nameEn: 'History of Qatar', ch: 3, cat: 'university', prereqs: [], status: 'remaining', term: '' },
  { code: 'LAWC 305', nameAr: 'الحوكمة', nameEn: 'Governance', ch: 3, cat: 'university', prereqs: [], status: 'remaining', term: '' },
  { code: 'ARAB 101', nameAr: 'اللغة العربية 1', nameEn: 'Arabic Language I', ch: 3, cat: 'university', prereqs: [], status: 'remaining', term: '' },
  { code: 'ARAB 102', nameAr: 'اللغة العربية 2', nameEn: 'Arabic Language II', ch: 3, cat: 'university', prereqs: ['ARAB 101'], status: 'remaining', term: '' },
  { code: 'STDE 201', nameAr: 'التنمية المستدامة', nameEn: 'Sustainable Development', ch: 3, cat: 'university', prereqs: [], status: 'remaining', term: '' },
  { code: 'ENGL 101', nameAr: 'إنجليزي 1', nameEn: 'English I', ch: 3, cat: 'university', prereqs: [], status: 'remaining', term: '' },

  // College Requirements (45 CH - 15 Courses)
  { code: 'COMM 101', nameAr: 'اتصالات الأعمال', nameEn: 'Business Communications', ch: 3, cat: 'college', prereqs: [], status: 'remaining', term: '' },
  { code: 'MATH 110', nameAr: 'الرياضيات للأعمال', nameEn: 'Mathematics for Business', ch: 3, cat: 'college', prereqs: [], status: 'remaining', term: '' },
  { code: 'MGMT 101', nameAr: 'مبادئ الإدارة', nameEn: 'Principles of Management', ch: 3, cat: 'college', prereqs: [], status: 'remaining', term: '' },
  { code: 'STAT 101', nameAr: 'الإحصاء للأعمال', nameEn: 'Statistics for Business', ch: 3, cat: 'college', prereqs: [], status: 'remaining', term: '' },
  { code: 'ACCT 210', nameAr: 'المحاسبة المالية', nameEn: 'Financial Accounting', ch: 3, cat: 'college', prereqs: ['MATH 110'], status: 'remaining', term: '' },
  { code: 'ECON 201', nameAr: 'مبادئ الاقتصاد الجزئي', nameEn: 'Principles of Microeconomics', ch: 3, cat: 'college', prereqs: ['MATH 110'], status: 'remaining', term: '' },
  { code: 'MIST 201', nameAr: 'مبادئ نظم معلومات إدارية', nameEn: 'Management Information Systems', ch: 3, cat: 'college', prereqs: [], status: 'remaining', term: '' },
  { code: 'ACCT 211', nameAr: 'المحاسبة الإدارية', nameEn: 'Managerial Accounting', ch: 3, cat: 'college', prereqs: ['ACCT 210'], status: 'remaining', term: '' },
  { code: 'MRKT 207', nameAr: 'مبادئ التسويق', nameEn: 'Principles of Marketing', ch: 3, cat: 'college', prereqs: [], status: 'remaining', term: '' },
  { code: 'ECON 202', nameAr: 'مبادئ الاقتصاد الكلي', nameEn: 'Principles of Macroeconomics', ch: 3, cat: 'college', prereqs: ['MATH 110'], status: 'remaining', term: '' },
  { code: 'FINA 301', nameAr: 'مبادئ المالية', nameEn: 'Principles of Finance', ch: 3, cat: 'college', prereqs: ['MATH 110'], status: 'remaining', term: '' },
  { code: 'MGMT 212', nameAr: 'السلوك التنظيمي', nameEn: 'Organizational Behavior', ch: 3, cat: 'college', prereqs: ['MGMT 101'], status: 'remaining', term: '' },
  { code: 'MGMT 312', nameAr: 'إدارة العمليات والإنتاج', nameEn: 'Operations & Production Management', ch: 3, cat: 'college', prereqs: ['MGMT 101'], status: 'remaining', term: '' },
  { code: 'MGMT 401', nameAr: 'منهجية البحث العلمي في الأعمال', nameEn: 'Business Research Methodology', ch: 3, cat: 'college', prereqs: ['STAT 101'], status: 'remaining', term: '' },
  { code: 'MGMT 411', nameAr: 'الإدارة الاستراتيجية', nameEn: 'Strategic Management', ch: 3, cat: 'college', prereqs: ['MGMT 312', 'FINA 301', 'ACCT 211'], status: 'remaining', term: '' },

  // Major Requirements (30 CH - 10 Courses)
  { code: 'LAWC 315', nameAr: 'القانون البحري والجوي للأعمال', nameEn: 'Maritime & Air Business Law', ch: 3, cat: 'major', prereqs: [], status: 'remaining', term: '' },
  { code: 'MGMT 210', nameAr: 'إدارة الموارد البشرية', nameEn: 'Human Resource Management', ch: 3, cat: 'major', prereqs: ['MGMT 101'], status: 'remaining', term: '' },
  { code: 'SCMT 201', nameAr: 'مبادئ إدارة سلاسل الإمداد', nameEn: 'Principles of Supply Chain Management', ch: 3, cat: 'major', prereqs: [], status: 'remaining', term: '' },
  { code: 'SCMT 301', nameAr: 'عمليات سلاسل الإمداد', nameEn: 'Supply Chain Operations', ch: 3, cat: 'major', prereqs: ['SCMT 201'], status: 'remaining', term: '' },
  { code: 'SCMT 302', nameAr: 'استراتيجية إدارة المشتريات', nameEn: 'Procurement Management Strategy', ch: 3, cat: 'major', prereqs: ['SCMT 201'], status: 'remaining', term: '' },
  { code: 'SCMT 303', nameAr: 'إدارة التوزيع والنقل', nameEn: 'Distribution & Transportation Management', ch: 3, cat: 'major', prereqs: ['SCMT 201'], status: 'remaining', term: '' },
  { code: 'SCMT 304', nameAr: 'إدارة المخزون والمخازن', nameEn: 'Inventory & Warehouse Management', ch: 3, cat: 'major', prereqs: ['SCMT 201'], status: 'remaining', term: '' },
  { code: 'SCMT 401', nameAr: 'جمع البيانات لإدارة سلاسل الإمداد', nameEn: 'Data Collection for Supply Chain', ch: 3, cat: 'major', prereqs: ['SCMT 201'], status: 'remaining', term: '' },
  { code: 'SCMT 402', nameAr: 'الأنظمة اللوجستية العالمية', nameEn: 'Global Logistics Systems', ch: 3, cat: 'major', prereqs: ['SCMT 201'], status: 'remaining', term: '' },
  { code: 'SCMT 403', nameAr: 'نظم سلاسل الإمداد المتكاملة', nameEn: 'Integrated Supply Chain Systems', ch: 3, cat: 'major', prereqs: ['SCMT 201'], status: 'remaining', term: '' },

  // Major Electives, Internship & Free Electives (15 CH - 5 Courses)
  { code: 'ELEC-M1', nameAr: 'متطلب تخصص اختياري 1', nameEn: 'Major Elective I', ch: 3, cat: 'elective', prereqs: [], status: 'remaining', term: '' },
  { code: 'ELEC-M2', nameAr: 'متطلب تخصص اختياري 2', nameEn: 'Major Elective II', ch: 3, cat: 'elective', prereqs: [], status: 'remaining', term: '' },
  { code: 'MGMT 413', nameAr: 'التدريب الميداني', nameEn: 'Field Internship', ch: 3, cat: 'elective', prereqs: ['75_CH'], status: 'remaining', term: '' },
  { code: 'FREE 101', nameAr: 'مقرر اختياري حر 1', nameEn: 'Free Elective I', ch: 3, cat: 'elective', prereqs: [], status: 'remaining', term: '' },
  { code: 'FREE 102', nameAr: 'مقرر اختياري حر 2', nameEn: 'Free Elective II', ch: 3, cat: 'elective', prereqs: [], status: 'remaining', term: '' },
];

export const DEFAULT_ACTIVE_COURSES: ActiveCourse[] = [
  {
    code: 'UNIV 101',
    nameAr: 'النجاح في التعليم الجامعي',
    nameEn: 'University Success',
    ch: 3,
    attendance: 92,
    pendingExcuse: false,
    excuseNoteAr: 'يوجد عذر غياب قيد المراجعة لدى شؤون الطلبة',
    excuseNoteEn: 'Attendance excuse pending review by Student Affairs',
    items: [
      { id: 'q1', nameAr: 'اختبارات قصيرة (Quizzes)', nameEn: 'Short Quizzes', weight: 5, max: 5, score: 4.5, graded: true },
      { id: 'mid', nameAr: 'امتحان المنتصف (Midterm)', nameEn: 'Midterm Exam', weight: 30, max: 30, score: 27, graded: true },
      { id: 'cw', nameAr: 'تمارين ومشاركة صفية', nameEn: 'Class Activities & Participation', weight: 15, max: 15, score: 14, graded: false },
      { id: 'proj', nameAr: 'المشروع الجماعي', nameEn: 'Group Project', weight: 10, max: 10, score: 9, graded: false },
      { id: 'final', nameAr: 'الامتحان النهائي (Final)', nameEn: 'Final Exam', weight: 40, max: 40, score: 36, graded: false },
    ],
  },
];

export const BUILTIN_LUSAIL_PROFILE: CurriculumProfile = {
  id: 'builtin_lusail_scm',
  university: 'جامعة لوسيل',
  universityEn: 'Lusail University',
  college: 'كلية التجارة والأعمال',
  major: 'إدارة سلاسل الإمداد',
  majorEn: 'Supply Chain Management',
  sourceFile: 'Official Lusail SCM 120 CH Plan',
  importedAt: '2026-01-01T00:00:00.000Z',
  courses: LUSAIL_SCM_PLAN,
  sharedCourseCodes: [],
  isBuiltIn: true,
};

export const UNIVERSITY_PRESETS: Record<'lusail' | 'qu' | 'intl', UniversityConfig> = {
  lusail: {
    uniNameAr: 'جامعة لوسيل',
    uniNameEn: 'Lusail University',
    majorNameAr: 'إدارة سلاسل الإمداد',
    majorNameEn: 'Supply Chain Management',
    totalCh: 120,
    scale: 'standard',
    internshipCh: 75,
    absenceLimit: 25,
  },
  qu: {
    uniNameAr: 'جامعة قطر',
    uniNameEn: 'Qatar University',
    majorNameAr: 'إدارة الأعمال',
    majorNameEn: 'Business Administration',
    totalCh: 120,
    scale: 'standard',
    internshipCh: 75,
    absenceLimit: 25,
  },
  intl: {
    uniNameAr: 'جامعة دولية',
    uniNameEn: 'International University',
    majorNameAr: 'برنامج البكالوريوس',
    majorNameEn: 'Bachelor Program',
    totalCh: 120,
    scale: 'minus',
    internshipCh: 60,
    absenceLimit: 20,
  },
};

export function createAssessmentPreset(template: string): AssessmentItem[] {
  if (template === 'two_mids') {
    return [
      { id: 'm1', nameAr: 'المنتصف الأول (Midterm 1)', nameEn: 'Midterm 1', weight: 20, max: 20, score: 0, graded: false },
      { id: 'm2', nameAr: 'المنتصف الثاني (Midterm 2)', nameEn: 'Midterm 2', weight: 20, max: 20, score: 0, graded: false },
      { id: 'cw', nameAr: 'أعمال السنة والمشاركة', nameEn: 'Coursework & Participation', weight: 20, max: 20, score: 0, graded: false },
      { id: 'final', nameAr: 'الامتحان النهائي (Final)', nameEn: 'Final Exam', weight: 40, max: 40, score: 0, graded: false },
    ];
  }
  if (template === 'univ') {
    return [
      { id: 'q1', nameAr: 'اختبارات قصيرة (Quizzes)', nameEn: 'Short Quizzes', weight: 5, max: 5, score: 0, graded: false },
      { id: 'mid', nameAr: 'امتحان المنتصف (Midterm)', nameEn: 'Midterm Exam', weight: 30, max: 30, score: 0, graded: false },
      { id: 'cw', nameAr: 'تمارين ومشاركة صفية', nameEn: 'Class Activities & Participation', weight: 15, max: 15, score: 0, graded: false },
      { id: 'proj', nameAr: 'المشروع الجماعي', nameEn: 'Group Project', weight: 10, max: 10, score: 0, graded: false },
      { id: 'final', nameAr: 'الامتحان النهائي (Final)', nameEn: 'Final Exam', weight: 40, max: 40, score: 0, graded: false },
    ];
  }
  if (template === 'custom') {
    return [
      { id: 'c1', nameAr: 'التقييم الأول', nameEn: 'Assessment 1', weight: 30, max: 30, score: 0, graded: false },
      { id: 'c2', nameAr: 'التقييم الثاني', nameEn: 'Assessment 2', weight: 30, max: 30, score: 0, graded: false },
      { id: 'final', nameAr: 'الامتحان النهائي (Final)', nameEn: 'Final Exam', weight: 40, max: 40, score: 0, graded: false },
    ];
  }
  return [
    { id: 'mid', nameAr: 'امتحان المنتصف (Midterm)', nameEn: 'Midterm Exam', weight: 30, max: 30, score: 0, graded: false },
    { id: 'cw', nameAr: 'أعمال السنة والكويزات', nameEn: 'Coursework & Quizzes', weight: 20, max: 20, score: 0, graded: false },
    { id: 'proj', nameAr: 'المشروع / الواجبات', nameEn: 'Project / Assignments', weight: 10, max: 10, score: 0, graded: false },
    { id: 'final', nameAr: 'الامتحان النهائي (Final)', nameEn: 'Final Exam', weight: 40, max: 40, score: 0, graded: false },
  ];
}

export function createInitialState(): AppState {
  return {
    version: '5.0',
    lang: 'ar',
    theme: 'dark',
    activeTab: 'dashboard',
    planFilter: 'all',
    planViewMode: 'cards',
    selectedSimCode: 'UNIV 101',
    privacyMode: true,
    curriculumProfiles: [structuredClone(BUILTIN_LUSAIL_PROFILE)],
    activeCurriculumId: BUILTIN_LUSAIL_PROFILE.id,
    academicRecord: [],
    programs: [],
    activeProgramId: null,
    config: structuredClone(UNIVERSITY_PRESETS.lusail),
    prevCh: 0,
    prevGpa: 0,
    plannerStartTerm: getDefaultStartTermKey(),
    plannerRegCh: 12,
    plannerSumCh: 6,
    lastBackupAt: null,
    activeCourses: structuredClone(DEFAULT_ACTIVE_COURSES),
    completedArchive: [],
    plan: structuredClone(LUSAIL_SCM_PLAN),
  };
}
