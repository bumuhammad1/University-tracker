export type Language = 'ar' | 'en' | 'fr';
export type ThemeMode = 'dark' | 'light';
export type GradingScale =
  | 'standard'
  | 'minus'
  | 'five'
  | 'four_three'
  | 'percentage'
  | 'twenty'
  | 'ten'
  | 'uk'
  | 'german';
export type NonGpaStatus = 'P' | 'NP' | 'W';
export type NavTab = 'dashboard' | 'simulator' | 'plan' | 'planner' | 'completed';
export type CourseCategory = 'university' | 'college' | 'major' | 'elective';
export type CourseStatus = 'remaining' | 'current' | 'completed' | 'withdrawn' | 'no_pass' | 'retake';
export type PlanFilter = 'all' | 'available' | 'current' | 'completed' | 'gateway';
export type PlanViewMode = 'cards' | 'table';

export interface AssessmentItem {
  id: string;
  name: string;
  weight: number;
  max: number;
  score: number;
  graded: boolean;
}

export interface ActiveCourse {
  code: string;
  name: string;
  ch: number;
  attendance: number;
  pendingExcuse: boolean;
  excuseNote: string;
  nonGpaStatus?: NonGpaStatus | null;
  bonus?: number;
  items: AssessmentItem[];
}

export interface PlanCourse {
  code: string;
  name: string;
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
  gradeScale?: GradingScale;
  completionSource?: string;
}

export interface CompletedArchiveItem {
  code: string;
  name: string;
  ch: number;
  finalScore: number | null;
  finalLetter: string;
  finalPoints: number | null;
  gradeScale?: GradingScale;
  term: string;
  savedCourseData: ActiveCourse | null;
}

export interface CurriculumProfile {
  id: string;
  university: string;
  college: string;
  major: string;
  sourceFile: string;
  importedAt: string;
  courses: PlanCourse[];
  sharedCourseCodes?: string[];
  isTemplate?: boolean;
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

export type DegreeLevel = 'bachelor' | 'master' | 'diploma';

export interface UniversityConfig {
  universityName: string;
  collegeName: string;
  majorName: string;
  degreeLevel: DegreeLevel;
  totalCh: number;
  scale: GradingScale;
  internshipEnabled: boolean;
  internshipCh: number;
  absenceLimit: number;
  universityDomain: string;
  universityLogo: string;
}

export interface AppState {
  version: string;
  lang: Language;
  theme: ThemeMode;
  activeTab: NavTab;
  planFilter: PlanFilter;
  planViewMode: PlanViewMode;
  selectedSimCode: string;
  curriculumProfiles: CurriculumProfile[];
  activeCurriculumId: string;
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
  maxScale: number;
  colorClass: string;
}

export interface CourseMetrics {
  guaranteedScore: number;
  guaranteedWeight: number;
  projectedTotal: number;
  totalWeight: number;
  lostPoints: number;
  maxPossibleTotal: number;
  bonus: number;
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
  actualCumGpa: number;
  actualGpaCh: number;
  maxGpa: number;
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
