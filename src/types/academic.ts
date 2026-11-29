export type Language = 'ar' | 'en';
export type ThemeMode = 'dark' | 'light';
export type GradingScale = 'standard' | 'minus';
export type NavTab = 'dashboard' | 'simulator' | 'plan' | 'planner';
export type CourseCategory = 'university' | 'college' | 'major' | 'elective';
export type CourseStatus = 'remaining' | 'current' | 'completed' | 'withdrawn' | 'retake';
export type PlanFilter = 'all' | 'available' | 'current' | 'completed' | 'gateway';
export type PlanViewMode = 'cards' | 'table';

export interface AssessmentItem {
  id: string;
  nameAr: string;
  nameEn: string;
  weight: number;
  max: number;
  score: number;
  graded: boolean;
}

export interface ActiveCourse {
  code: string;
  nameAr: string;
  nameEn: string;
  ch: number;
  attendance: number;
  pendingExcuse: boolean;
  excuseNoteAr: string;
  excuseNoteEn: string;
  items: AssessmentItem[];
}

export interface PlanCourse {
  code: string;
  nameAr: string;
  nameEn: string;
  ch: number;
  cat: CourseCategory;
  prereqs: string[];
  status: CourseStatus;
  term: string;
  unlocksCount?: number;
  isGateway?: boolean;
  finalScore?: number | null;
  finalLetter?: string;
  finalPoints?: number | null;
  completionSource?: string;
}

export interface CompletedArchiveItem {
  code: string;
  nameAr: string;
  nameEn: string;
  ch: number;
  finalScore: number | null;
  finalLetter: string;
  finalPoints: number | null;
  term: string;
  savedCourseData: ActiveCourse | null;
}

export interface CurriculumProfile {
  id: string;
  university: string;
  universityEn?: string;
  college: string;
  major: string;
  majorEn?: string;
  sourceFile: string;
  importedAt: string;
  courses: PlanCourse[];
  sharedCourseCodes?: string[];
  isBuiltIn?: boolean;
}

export interface AcademicRecordCourse {
  id: string;
  code: string;
  name: string;
  credits: number;
  grade: string;
  term: string;
  sourceProgram: string;
  status: 'completed';
  source: 'manual';
  completedAt: string;
}

export interface AcademicProgram {
  id: string;
  name: string;
  type: string;
  requiredCredits: number;
  curriculumProfileId?: string;
  courseCodes?: string[];
  matchedCodes: string[];
  matchedCredits: number;
  approvedCodes?: string[];
  createdAt: string;
}

export interface UniversityConfig {
  uniNameAr: string;
  uniNameEn: string;
  majorNameAr: string;
  majorNameEn: string;
  totalCh: number;
  scale: GradingScale;
  internshipCh: number;
  absenceLimit: number;
}

export interface AppState {
  version: string;
  lang: Language;
  theme: ThemeMode;
  activeTab: NavTab;
  planFilter: PlanFilter;
  planViewMode: PlanViewMode;
  selectedSimCode: string;
  privacyMode: boolean;
  curriculumProfiles: CurriculumProfile[];
  activeCurriculumId: string | null;
  academicRecord: AcademicRecordCourse[];
  programs: AcademicProgram[];
  activeProgramId: string | null;
  config: UniversityConfig;
  prevCh: number;
  prevGpa: number;
  plannerStartTerm: string;
  plannerRegCh: number;
  plannerSumCh: number;
  lastBackupAt: string | null;
  activeCourses: ActiveCourse[];
  completedArchive: CompletedArchiveItem[];
  plan: PlanCourse[];
}

export interface GradeInfo {
  letter: string;
  points: number;
  colorClass: string;
}

export interface CourseMetrics {
  guaranteedScore: number;
  guaranteedWeight: number;
  projectedTotal: number;
  totalWeight: number;
  grade: GradeInfo;
}

export interface OverallStats {
  completedCh: number;
  currentCh: number;
  remainingCh: number;
  totalTarget: number;
  pct: number;
  semGpa: number;
  semCh: number;
  cumGpa: number;
}

export interface ToastItem {
  id: number;
  message: string;
  type: 'success' | 'error' | 'info';
}

export interface ConfirmModalState {
  title: string;
  message: string;
  confirmLabel: string;
  destructive?: boolean;
  onConfirm: () => void;
}
