import type {
  ActiveCourse,
  AppState,
  CompletedArchiveItem,
  CourseMetrics,
  CurriculumProfile,
  GradeInfo,
  GradingScale,
  Language,
  OverallStats,
  PlanCourse,
  UniversityConfig,
} from '../types/academic';

export const ALL_GRADING_SCALES: GradingScale[] = [
  'standard',
  'minus',
  'five',
  'four_three',
  'percentage',
  'twenty',
  'ten',
  'uk',
  'german',
];

export function isValidGradingScale(val: unknown): val is GradingScale {
  return typeof val === 'string' && (ALL_GRADING_SCALES as string[]).includes(val);
}

export function isNumericScale(scale: GradingScale): boolean {
  return (
    scale === 'percentage' ||
    scale === 'twenty' ||
    scale === 'ten' ||
    scale === 'uk' ||
    scale === 'german'
  );
}

export function isReverseScale(scale: GradingScale): boolean {
  return scale === 'german';
}

export interface ScaleBounds {
  min: number;
  max: number;
  best: number;
  worst: number;
  passThreshold: number;
  decimals: number;
  unitSuffix: string;
}

export function getScaleBounds(scale: GradingScale): ScaleBounds {
  switch (scale) {
    case 'five':
      return { min: 0, max: 5, best: 5, worst: 0, passThreshold: 2.0, decimals: 2, unitSuffix: '' };
    case 'four_three':
      return { min: 0, max: 4.33, best: 4.33, worst: 0, passThreshold: 1.0, decimals: 2, unitSuffix: '' };
    case 'percentage':
      return { min: 0, max: 100, best: 100, worst: 0, passThreshold: 60, decimals: 1, unitSuffix: '%' };
    case 'twenty':
      return { min: 0, max: 20, best: 20, worst: 0, passThreshold: 10, decimals: 2, unitSuffix: '' };
    case 'ten':
      return { min: 0, max: 10, best: 10, worst: 0, passThreshold: 5, decimals: 2, unitSuffix: '' };
    case 'uk':
      return { min: 0, max: 100, best: 100, worst: 0, passThreshold: 40, decimals: 1, unitSuffix: '%' };
    case 'german':
      return { min: 1.0, max: 5.0, best: 1.0, worst: 5.0, passThreshold: 4.0, decimals: 2, unitSuffix: '' };
    case 'minus':
    case 'standard':
    default:
      return { min: 0, max: 4.0, best: 4.0, worst: 0, passThreshold: 1.0, decimals: 2, unitSuffix: '' };
  }
}

export function getMaxScale(scale: GradingScale): number {
  return getScaleBounds(scale).max;
}

export function formatGpaValue(value: number, scale: GradingScale): string {
  const b = getScaleBounds(scale);
  const safe = Number.isFinite(value) ? value : 0;
  return `${safe.toFixed(b.decimals)}${b.unitSuffix}`;
}

export function formatScaleDenominator(scale: GradingScale): string {
  switch (scale) {
    case 'german':
      return '1.0 - 5.0';
    case 'percentage':
    case 'uk':
      return '/ 100%';
    case 'twenty':
      return '/ 20.00';
    case 'ten':
      return '/ 10.00';
    case 'four_three':
      return '/ 4.33';
    case 'five':
      return '/ 5.00';
    case 'minus':
    case 'standard':
    default:
      return '/ 4.00';
  }
}

export function getGpaPerformanceTier(
  value: number,
  scale: GradingScale,
  hasData: boolean
): 'none' | 'high' | 'mid' | 'low' {
  if (!hasData || !Number.isFinite(value)) return 'none';
  switch (scale) {
    case 'german':
      if (value <= 2.5) return 'high';
      if (value <= 4.0) return 'mid';
      return 'low';
    case 'uk':
      if (value >= 60) return 'high';
      if (value >= 40) return 'mid';
      return 'low';
    case 'percentage':
      if (value >= 80) return 'high';
      if (value >= 60) return 'mid';
      return 'low';
    case 'twenty':
      if (value >= 14) return 'high';
      if (value >= 10) return 'mid';
      return 'low';
    case 'ten':
      if (value >= 7.5) return 'high';
      if (value >= 5.0) return 'mid';
      return 'low';
    default: {
      const max = getMaxScale(scale);
      if (value >= max * 0.75) return 'high';
      if (value >= max * 0.5) return 'mid';
      return 'low';
    }
  }
}

export function getGpaColorClass(value: number, scale: GradingScale, hasData: boolean): string {
  const tier = getGpaPerformanceTier(value, scale, hasData);
  if (tier === 'none') return 'text-slate-400 dark:text-slate-500';
  if (tier === 'high') return 'text-emerald-700 dark:text-emerald-400';
  if (tier === 'mid') return 'text-slate-600 dark:text-slate-300';
  return 'text-red-700 dark:text-red-400';
}

export function getGpaProgressPct(value: number, scale: GradingScale, hasData: boolean): number {
  if (!hasData || !Number.isFinite(value)) return 0;
  if (scale === 'german') {
    const clamped = Math.min(5.0, Math.max(1.0, value));
    return Math.round(((5.0 - clamped) / 4.0) * 100);
  }
  const max = getMaxScale(scale);
  if (max <= 0) return 0;
  return Math.min(100, Math.max(0, Math.round((value / max) * 100)));
}

export function getScaleClassification(
  value: number,
  scale: GradingScale,
  lang: Language,
  hasData: boolean
): { label: string; colorClass: string } | null {
  if (!hasData || !Number.isFinite(value)) return null;

  if (scale === 'percentage') {
    if (value >= 90)
      return {
        label: lang === 'ar' ? 'ممتاز' : lang === 'fr' ? 'Excellent' : 'Excellent',
        colorClass: 'text-emerald-700 dark:text-emerald-400',
      };
    if (value >= 80)
      return {
        label: lang === 'ar' ? 'جيد جداً' : lang === 'fr' ? 'Très Bien' : 'Very Good',
        colorClass: 'text-emerald-700 dark:text-emerald-400',
      };
    if (value >= 70)
      return {
        label: lang === 'ar' ? 'جيد' : lang === 'fr' ? 'Bien' : 'Good',
        colorClass: 'text-slate-600 dark:text-slate-300',
      };
    if (value >= 60)
      return {
        label: lang === 'ar' ? 'مقبول' : lang === 'fr' ? 'Passable' : 'Pass',
        colorClass: 'text-slate-600 dark:text-slate-300',
      };
    return {
      label: lang === 'ar' ? 'راسب' : lang === 'fr' ? 'Échec' : 'Fail',
      colorClass: 'text-red-700 dark:text-red-400',
    };
  }

  if (scale === 'twenty') {
    if (value >= 16)
      return {
        label: lang === 'ar' ? 'حسن جداً' : lang === 'fr' ? 'Très Bien' : 'Very Good (TB)',
        colorClass: 'text-emerald-700 dark:text-emerald-400',
      };
    if (value >= 14)
      return {
        label: lang === 'ar' ? 'حسن' : lang === 'fr' ? 'Bien' : 'Good (B)',
        colorClass: 'text-emerald-700 dark:text-emerald-400',
      };
    if (value >= 12)
      return {
        label: lang === 'ar' ? 'مستحسن' : lang === 'fr' ? 'Assez Bien' : 'Fairly Good (AB)',
        colorClass: 'text-slate-600 dark:text-slate-300',
      };
    if (value >= 10)
      return {
        label: lang === 'ar' ? 'مقبول' : lang === 'fr' ? 'Passable' : 'Pass',
        colorClass: 'text-slate-600 dark:text-slate-300',
      };
    return {
      label: lang === 'ar' ? 'راسب' : lang === 'fr' ? 'Ajourné' : 'Fail',
      colorClass: 'text-red-700 dark:text-red-400',
    };
  }

  if (scale === 'ten') {
    if (value >= 9)
      return {
        label: lang === 'ar' ? 'امتياز' : lang === 'fr' ? 'Excellent' : 'Outstanding',
        colorClass: 'text-emerald-700 dark:text-emerald-400',
      };
    if (value >= 7.5)
      return {
        label: lang === 'ar' ? 'جيد جداً' : lang === 'fr' ? 'Très Bien' : 'Distinction',
        colorClass: 'text-emerald-700 dark:text-emerald-400',
      };
    if (value >= 6)
      return {
        label: lang === 'ar' ? 'جيد' : lang === 'fr' ? 'Bien' : 'First Class',
        colorClass: 'text-slate-600 dark:text-slate-300',
      };
    if (value >= 5)
      return {
        label: lang === 'ar' ? 'مقبول' : lang === 'fr' ? 'Passable' : 'Pass',
        colorClass: 'text-slate-600 dark:text-slate-300',
      };
    return {
      label: lang === 'ar' ? 'راسب' : lang === 'fr' ? 'Échec' : 'Fail',
      colorClass: 'text-red-700 dark:text-red-400',
    };
  }

  if (scale === 'uk') {
    if (value >= 70)
      return {
        label: lang === 'ar' ? '1st · مرتبة الشرف الأولى' : '1st · First-Class',
        colorClass: 'text-emerald-700 dark:text-emerald-400',
      };
    if (value >= 60)
      return {
        label: lang === 'ar' ? '2:1 · الثانية العليا' : '2:1 · Upper Second',
        colorClass: 'text-emerald-700 dark:text-emerald-400',
      };
    if (value >= 50)
      return {
        label: lang === 'ar' ? '2:2 · الثانية الدنيا' : '2:2 · Lower Second',
        colorClass: 'text-slate-600 dark:text-slate-300',
      };
    if (value >= 40)
      return {
        label: lang === 'ar' ? '3rd · الثالثة' : '3rd · Third-Class',
        colorClass: 'text-slate-600 dark:text-slate-300',
      };
    return {
      label: lang === 'ar' ? 'راسب · Fail' : 'Fail',
      colorClass: 'text-red-700 dark:text-red-400',
    };
  }

  if (scale === 'german') {
    if (value <= 1.5)
      return {
        label: lang === 'ar' ? 'ممتاز · Sehr Gut' : 'Sehr Gut (Very Good)',
        colorClass: 'text-emerald-700 dark:text-emerald-400',
      };
    if (value <= 2.5)
      return {
        label: lang === 'ar' ? 'جيد · Gut' : 'Gut (Good)',
        colorClass: 'text-emerald-700 dark:text-emerald-400',
      };
    if (value <= 3.5)
      return {
        label: lang === 'ar' ? 'مرضٍ · Befriedigend' : 'Befriedigend (Satisfactory)',
        colorClass: 'text-slate-600 dark:text-slate-300',
      };
    if (value <= 4.0)
      return {
        label: lang === 'ar' ? 'مقبول · Ausreichend' : 'Ausreichend (Sufficient)',
        colorClass: 'text-slate-600 dark:text-slate-300',
      };
    return {
      label: lang === 'ar' ? 'راسب · Nicht ausreichend' : 'Nicht ausreichend (Fail)',
      colorClass: 'text-red-700 dark:text-red-400',
    };
  }

  // Letter GPA point scales (standard, minus, five, four_three)
  const max = getMaxScale(scale);
  if (value >= max * 0.875)
    return {
      label: lang === 'ar' ? 'امتياز مع مرتبة الشرف' : lang === 'fr' ? 'Tableau d’honneur' : 'Honors Standing',
      colorClass: 'text-emerald-700 dark:text-emerald-400',
    };
  if (value >= max * 0.75)
    return {
      label: lang === 'ar' ? 'تقدير جيد جداً' : lang === 'fr' ? 'Très bien' : 'Very Good',
      colorClass: 'text-emerald-700 dark:text-emerald-400',
    };
  if (value >= max * 0.5)
    return {
      label: lang === 'ar' ? 'وضع أكاديمي جيد' : lang === 'fr' ? 'Bon niveau' : 'Good Standing',
      colorClass: 'text-slate-600 dark:text-slate-300',
    };
  return {
    label: lang === 'ar' ? 'يحتاج رفع المعدل' : lang === 'fr' ? 'Avertissement' : 'Academic Warning',
    colorClass: 'text-red-700 dark:text-red-400',
  };
}

export interface LetterGradeOption {
  letter: string;
  points: number;
  minPct: number;
}

export function getLetterGradeOptions(scale: GradingScale): LetterGradeOption[] {
  if (scale === 'five') {
    return [
      { letter: 'A+', points: 5.0, minPct: 95 },
      { letter: 'A', points: 4.75, minPct: 90 },
      { letter: 'B+', points: 4.5, minPct: 85 },
      { letter: 'B', points: 4.0, minPct: 80 },
      { letter: 'C+', points: 3.5, minPct: 75 },
      { letter: 'C', points: 3.0, minPct: 70 },
      { letter: 'D+', points: 2.5, minPct: 65 },
      { letter: 'D', points: 2.0, minPct: 60 },
      { letter: 'F', points: 1.0, minPct: 0 },
    ];
  }
  if (scale === 'minus') {
    return [
      { letter: 'A', points: 4.0, minPct: 93 },
      { letter: 'A-', points: 3.67, minPct: 90 },
      { letter: 'B+', points: 3.33, minPct: 87 },
      { letter: 'B', points: 3.0, minPct: 83 },
      { letter: 'B-', points: 2.67, minPct: 80 },
      { letter: 'C+', points: 2.33, minPct: 77 },
      { letter: 'C', points: 2.0, minPct: 73 },
      { letter: 'C-', points: 1.67, minPct: 70 },
      { letter: 'D+', points: 1.33, minPct: 65 },
      { letter: 'D', points: 1.0, minPct: 60 },
      { letter: 'F', points: 0.0, minPct: 0 },
    ];
  }
  if (scale === 'four_three') {
    return [
      { letter: 'A+', points: 4.33, minPct: 95 },
      { letter: 'A', points: 4.0, minPct: 90 },
      { letter: 'A-', points: 3.7, minPct: 85 },
      { letter: 'B+', points: 3.3, minPct: 80 },
      { letter: 'B', points: 3.0, minPct: 77 },
      { letter: 'B-', points: 2.7, minPct: 73 },
      { letter: 'C+', points: 2.3, minPct: 70 },
      { letter: 'C', points: 2.0, minPct: 67 },
      { letter: 'C-', points: 1.7, minPct: 63 },
      { letter: 'D+', points: 1.3, minPct: 61 },
      { letter: 'D', points: 1.0, minPct: 60 },
      { letter: 'F', points: 0.0, minPct: 0 },
    ];
  }
  // Standard 4.0 Plus-Only (Qatar/Gulf)
  return [
    { letter: 'A', points: 4.0, minPct: 90 },
    { letter: 'B+', points: 3.5, minPct: 85 },
    { letter: 'B', points: 3.0, minPct: 80 },
    { letter: 'C+', points: 2.5, minPct: 75 },
    { letter: 'C', points: 2.0, minPct: 70 },
    { letter: 'D+', points: 1.5, minPct: 65 },
    { letter: 'D', points: 1.0, minPct: 60 },
    { letter: 'F', points: 0.0, minPct: 0 },
  ];
}

export function getFinalTargetRows(scale: GradingScale): { letter: string; minPct: number }[] {
  if (!isNumericScale(scale)) {
    return getLetterGradeOptions(scale)
      .filter((o) => o.minPct > 0)
      .map((o) => ({ letter: o.letter, minPct: o.minPct }));
  }
  switch (scale) {
    case 'percentage':
      return [
        { letter: '90%', minPct: 90 },
        { letter: '80%', minPct: 80 },
        { letter: '70%', minPct: 70 },
        { letter: '60%', minPct: 60 },
      ];
    case 'twenty':
      return [
        { letter: '18/20', minPct: 90 },
        { letter: '16/20', minPct: 80 },
        { letter: '14/20', minPct: 70 },
        { letter: '12/20', minPct: 60 },
        { letter: '10/20', minPct: 50 },
      ];
    case 'ten':
      return [
        { letter: '9.0', minPct: 90 },
        { letter: '8.0', minPct: 80 },
        { letter: '7.0', minPct: 70 },
        { letter: '6.0', minPct: 60 },
        { letter: '5.0', minPct: 50 },
      ];
    case 'uk':
      return [
        { letter: '1st', minPct: 70 },
        { letter: '2:1', minPct: 60 },
        { letter: '2:2', minPct: 50 },
        { letter: '3rd', minPct: 40 },
      ];
    case 'german':
      return [
        { letter: '1.0', minPct: 100 },
        { letter: '1.5', minPct: 91.7 },
        { letter: '2.0', minPct: 83.3 },
        { letter: '2.5', minPct: 75 },
        { letter: '3.0', minPct: 66.7 },
        { letter: '4.0', minPct: 50 },
      ];
    default:
      return [];
  }
}

export function getTargetPresets(
  scale: GradingScale,
  lang: Language
): { label: string; value: number }[] {
  switch (scale) {
    case 'five':
      return [
        { label: '5.00', value: 5.0 },
        { label: lang === 'ar' ? 'شرف 4.75' : '4.75', value: 4.75 },
        { label: lang === 'ar' ? 'امتياز 4.50' : '4.50', value: 4.5 },
        { label: lang === 'ar' ? 'جيد جداً 3.75' : '3.75', value: 3.75 },
      ];
    case 'four_three':
      return [
        { label: '4.33 (A+)', value: 4.33 },
        { label: '4.00 (A)', value: 4.0 },
        { label: '3.70 (A-)', value: 3.7 },
        { label: '3.30 (B+)', value: 3.3 },
      ];
    case 'percentage':
      return [
        { label: '100%', value: 100 },
        { label: lang === 'ar' ? 'ممتاز 90%' : '90%', value: 90 },
        { label: lang === 'ar' ? 'جيد جداً 80%' : '80%', value: 80 },
        { label: lang === 'ar' ? 'جيد 70%' : '70%', value: 70 },
      ];
    case 'twenty':
      return [
        { label: '18/20', value: 18 },
        { label: lang === 'ar' ? 'حسن جداً 16' : '16/20', value: 16 },
        { label: lang === 'ar' ? 'حسن 14' : '14/20', value: 14 },
        { label: lang === 'ar' ? 'مستحسن 12' : '12/20', value: 12 },
      ];
    case 'ten':
      return [
        { label: '10.0', value: 10.0 },
        { label: '9.0', value: 9.0 },
        { label: '8.0', value: 8.0 },
        { label: '7.0', value: 7.0 },
      ];
    case 'uk':
      return [
        { label: '1st (70%)', value: 70 },
        { label: '2:1 (60%)', value: 60 },
        { label: '2:2 (50%)', value: 50 },
      ];
    case 'german':
      return [
        { label: '1.0', value: 1.0 },
        { label: '1.3', value: 1.3 },
        { label: '2.0', value: 2.0 },
        { label: '2.5', value: 2.5 },
      ];
    case 'minus':
    case 'standard':
    default:
      return [
        { label: '4.00', value: 4.0 },
        { label: lang === 'ar' ? 'شرف 3.75' : '3.75', value: 3.75 },
        { label: lang === 'ar' ? 'امتياز 3.50' : '3.50', value: 3.5 },
        { label: lang === 'ar' ? 'جيد جداً 3.00' : '3.00', value: 3.0 },
      ];
  }
}

export function getGradeInfoFromNumericValue(value: number, scale: GradingScale): GradeInfo {
  const b = getScaleBounds(scale);
  const clamped = Math.min(b.max, Math.max(b.min, Number(value) || b.min));
  const points = Number(clamped.toFixed(2));
  const colorClass = getGpaColorClass(points, scale, true);

  if (scale === 'uk') {
    const letter =
      points >= 70 ? '1st' : points >= 60 ? '2:1' : points >= 50 ? '2:2' : points >= 40 ? '3rd' : 'Fail';
    return { letter, points, maxScale: 100, colorClass };
  }
  if (scale === 'percentage') {
    return { letter: `${Number(points.toFixed(1))}%`, points, maxScale: 100, colorClass };
  }
  if (scale === 'twenty') {
    return { letter: `${Number(points.toFixed(2))}`, points, maxScale: 20, colorClass };
  }
  if (scale === 'ten') {
    return { letter: `${Number(points.toFixed(2))}`, points, maxScale: 10, colorClass };
  }
  if (scale === 'german') {
    return { letter: points.toFixed(1), points, maxScale: 5.0, colorClass };
  }
  return getGradeInfo((points / Math.max(1, b.max)) * 100, scale);
}

export function numericValueToApproxPct(value: number, scale: GradingScale): number {
  const b = getScaleBounds(scale);
  const clamped = Math.min(b.max, Math.max(b.min, Number(value) || b.min));
  if (scale === 'percentage' || scale === 'uk') return Number(clamped.toFixed(1));
  if (scale === 'twenty') return Number(((clamped / 20) * 100).toFixed(1));
  if (scale === 'ten') return Number(((clamped / 10) * 100).toFixed(1));
  if (scale === 'german') {
    if (clamped > 4.0) return 40;
    const pct = 100 - ((clamped - 1.0) / 3.0) * 50;
    return Number(Math.min(100, Math.max(50, pct)).toFixed(1));
  }
  return Number(((clamped / Math.max(1, b.max)) * 100).toFixed(1));
}

export function getGradeInfo(percentage: number, scale: GradingScale): GradeInfo {
  const pct = Math.min(100, Math.max(0, Number(percentage) || 0));

  if (scale === 'percentage') {
    return getGradeInfoFromNumericValue(pct, 'percentage');
  }
  if (scale === 'uk') {
    return getGradeInfoFromNumericValue(pct, 'uk');
  }
  if (scale === 'twenty') {
    return getGradeInfoFromNumericValue((pct / 100) * 20, 'twenty');
  }
  if (scale === 'ten') {
    return getGradeInfoFromNumericValue((pct / 100) * 10, 'ten');
  }
  if (scale === 'german') {
    const germanVal = pct < 50 ? 5.0 : Number((1 + 3 * ((100 - pct) / 50)).toFixed(2));
    return getGradeInfoFromNumericValue(germanVal, 'german');
  }

  const options = getLetterGradeOptions(scale);
  const maxScale = getMaxScale(scale);
  const match = options.find((o) => pct >= o.minPct) || options[options.length - 1];
  const colorClass = getGpaColorClass(match.points, scale, true);
  return {
    letter: match.letter,
    points: match.points,
    maxScale,
    colorClass,
  };
}

export function isNonGpaLetter(letter: string | undefined | null): boolean {
  const value = String(letter || '').trim().toUpperCase();
  return [
    'P',
    'PASS',
    'ناجح',
    'NP',
    'NO PASS',
    'غير مجتاز',
    'W',
    'WITHDRAWN',
    'منسحب',
    'محول',
    'محولة',
    'TRANSFER',
    'EXEMPT',
    'معفى',
    'معفاة',
    '✓',
  ].includes(value);
}

export function isNonEarningLetter(letter: string | undefined | null): boolean {
  const value = String(letter || '').trim().toUpperCase();
  return ['NP', 'NO PASS', 'غير مجتاز', 'W', 'WITHDRAWN', 'منسحب'].includes(value);
}

export function gradeLetterToPoints(letter: string | undefined | null, scale: GradingScale): number | null {
  const value = String(letter || '').trim().toUpperCase();
  if (!value || isNonGpaLetter(value)) {
    return null;
  }

  // Direct numeric grade string (e.g. "85", "85%", "16.5", "1.7")
  const numericClean = value.replace(/%$/, '').trim();
  if (/^\d+(\.\d+)?$/.test(numericClean)) {
    const parsed = Number(numericClean);
    const b = getScaleBounds(scale);
    if (parsed >= b.min && parsed <= b.max) {
      return parsed;
    }
  }

  if (scale === 'uk') {
    const ukMap: Record<string, number> = { '1ST': 75, '2:1': 65, '2:2': 55, '3RD': 45, FAIL: 30 };
    return Object.prototype.hasOwnProperty.call(ukMap, value) ? ukMap[value] : null;
  }

  if (!isNumericScale(scale)) {
    const opt = getLetterGradeOptions(scale).find((o) => o.letter.toUpperCase() === value);
    if (opt) return opt.points;
  }

  return null;
}

export function calcCourseMetrics(course: ActiveCourse, scale: GradingScale): CourseMetrics {
  let guaranteedScore = 0;
  let guaranteedWeight = 0;
  let projectedTotal = 0;
  let totalWeight = 0;
  let lostWeighted = 0;

  for (const item of course.items || []) {
    const max = Math.max(0.01, Number(item.max) || 1);
    const w = Math.max(0, Number(item.weight) || 0);
    const s = Math.min(Math.max(Number(item.score) || 0, 0), max);
    const weighted = (s / max) * w;

    totalWeight += w;
    projectedTotal += weighted;

    if (item.graded) {
      guaranteedScore += weighted;
      guaranteedWeight += w;
      lostWeighted += Math.max(0, w - weighted);
    }
  }

  const bonus = Math.min(20, Math.max(0, Number(course.bonus) || 0));
  const basePct = totalWeight > 0 ? (projectedTotal / totalWeight) * 100 : 0;
  const lostPct = totalWeight > 0 ? (lostWeighted / totalWeight) * 100 : 0;
  const guaranteedPct = totalWeight > 0 ? (guaranteedScore / totalWeight) * 100 : 0;

  const finalPct = Math.min(100, basePct + bonus);
  const maxPossiblePct = Math.min(100, Math.max(0, 100 - lostPct + bonus));
  const grade = getGradeInfo(finalPct, scale);

  return {
    guaranteedScore: Number(Math.min(100, guaranteedPct).toFixed(1)),
    guaranteedWeight,
    projectedTotal: Number(finalPct.toFixed(1)),
    totalWeight: Number(totalWeight.toFixed(1)),
    lostPoints: Number(lostPct.toFixed(1)),
    maxPossibleTotal: Number(maxPossiblePct.toFixed(1)),
    bonus: Number(bonus.toFixed(1)),
    grade,
  };
}

export interface CourseGpaStepImpact {
  status: 'excluded' | 'maxed' | 'gain';
  nextLabel?: string;
  delta?: number;
}

export function getCourseGpaStepImpact(
  course: ActiveCourse,
  metrics: CourseMetrics,
  scale: GradingScale,
  totalGpaCh: number
): CourseGpaStepImpact {
  const ch = Number(course.ch) || 0;
  if (course.nonGpaStatus || ch <= 0 || totalGpaCh <= 0 || metrics.totalWeight <= 0) {
    return { status: 'excluded' };
  }

  if (!isNumericScale(scale)) {
    const options = getLetterGradeOptions(scale);
    const idx = options.findIndex((o) => o.letter === metrics.grade.letter);
    if (idx <= 0) {
      return { status: 'maxed' };
    }
    const nextOpt = options[idx - 1];
    const pointGain = nextOpt.points - metrics.grade.points;
    const delta = (pointGain * ch) / totalGpaCh;
    return { status: 'gain', nextLabel: nextOpt.letter, delta };
  }

  if (metrics.projectedTotal >= 99.5) {
    return { status: 'maxed' };
  }
  const nextPct = Math.min(100, metrics.projectedTotal + 10);
  const nextGrade = getGradeInfo(nextPct, scale);
  const pointDiff = nextGrade.points - metrics.grade.points;
  const delta = (pointDiff * ch) / totalGpaCh;
  return {
    status: 'gain',
    nextLabel: '+10%',
    delta,
  };
}

export function resolvePlanCoursePoints(course: PlanCourse, scale: GradingScale): number | null {
  if (isNonGpaLetter(course.finalLetter)) return null;

  const b = getScaleBounds(scale);

  // If saved explicitly for this same scale, honor finalPoints verbatim
  if (
    typeof course.finalPoints === 'number' &&
    !Number.isNaN(course.finalPoints) &&
    (!course.gradeScale || course.gradeScale === scale) &&
    course.finalPoints >= b.min &&
    course.finalPoints <= b.max
  ) {
    return course.finalPoints;
  }

  // If scale changed and we have a raw 0-100 score, convert accurately to the active scale
  if (typeof course.finalScore === 'number' && !Number.isNaN(course.finalScore)) {
    return getGradeInfo(course.finalScore, scale).points;
  }

  // Fallback to letter mapping under active scale
  return gradeLetterToPoints(course.finalLetter, scale);
}

export function calcOverallStats(state: AppState): OverallStats {
  const scale = state.config.scale;
  const bounds = getScaleBounds(scale);
  let planCompletedCh = 0;
  let currentCh = 0;
  let completedPoints = 0;
  let gradedCompletedCh = 0;

  for (const c of state.plan) {
    const ch = Number(c.ch) || 0;
    if (c.status === 'completed') {
      // NP and W never earn credits or count toward GPA
      if (isNonEarningLetter(c.finalLetter)) {
        continue;
      }
      // P (Pass) earns credits, but is completely excluded from GPA credit hours
      planCompletedCh += ch;
      if (isNonGpaLetter(c.finalLetter)) {
        continue;
      }
      const derivedPoints = resolvePlanCoursePoints(c, scale);
      if (typeof derivedPoints === 'number' && !Number.isNaN(derivedPoints)) {
        completedPoints += derivedPoints * ch;
        gradedCompletedCh += ch;
      }
    } else if (c.status === 'current') {
      currentCh += ch;
    }
  }

  let semPoints = 0;
  let semCh = 0;
  for (const ac of state.activeCourses) {
    // Non-GPA courses (P, NP, W) are excluded from semester & cumulative GPA calculation
    if (ac.nonGpaStatus === 'P' || ac.nonGpaStatus === 'NP' || ac.nonGpaStatus === 'W') {
      continue;
    }
    const m = calcCourseMetrics(ac, scale);
    const ch = Number(ac.ch) || 0;
    if (m.totalWeight > 0 && ch > 0) {
      semPoints += m.grade.points * ch;
      semCh += ch;
    }
  }

  const semGpa = semCh > 0 ? semPoints / semCh : 0;
  const prevCh = Math.max(0, Number(state.prevCh) || 0);
  const rawPrevGpa = Number(state.prevGpa) || 0;
  const hasValidPrevGpa =
    prevCh > 0 && (scale === 'german' ? rawPrevGpa >= 1.0 && rawPrevGpa <= 5.0 : rawPrevGpa > 0);
  const clampedPrevGpa = hasValidPrevGpa
    ? Math.min(bounds.max, Math.max(bounds.min, rawPrevGpa))
    : 0;
  const effectivePrevCh = hasValidPrevGpa ? prevCh : 0;

  const actualGpaCh = effectivePrevCh + gradedCompletedCh;
  const actualQualityPoints = effectivePrevCh * clampedPrevGpa + completedPoints;
  const actualCumGpa = actualGpaCh > 0 ? actualQualityPoints / actualGpaCh : 0;

  const totalGpaCh = actualGpaCh + semCh;
  const totalQualityPoints = actualQualityPoints + semPoints;
  const cumGpa = totalGpaCh > 0 ? totalQualityPoints / totalGpaCh : 0;

  const completedCh = planCompletedCh + prevCh;
  const totalTarget = Number(state.config.totalCh) || 120;
  const remainingCh = Math.max(0, totalTarget - completedCh);
  const pct = totalTarget > 0 ? Math.min(100, Math.round((completedCh / totalTarget) * 100)) : 0;

  return {
    completedCh,
    currentCh,
    remainingCh,
    totalTarget,
    pct,
    semGpa,
    semCh,
    cumGpa,
    actualCumGpa,
    actualGpaCh,
    maxGpa: bounds.max,
  };
}

export function normalizeCodeKey(code: string): string {
  return String(code || '').trim().toLowerCase();
}

export function recalculateGatewayUnlocks(plan: PlanCourse[]): PlanCourse[] {
  return plan.map((course) => {
    const key = normalizeCodeKey(course.code);
    const dependentCount = plan.filter(
      (other) =>
        Array.isArray(other.prereqs) &&
        other.prereqs.some((pr) => normalizeCodeKey(pr) === key)
    ).length;
    return {
      ...course,
      unlocksCount: dependentCount,
      isGateway: dependentCount >= 2,
    };
  });
}

export function syncArchiveWithPlan(
  plan: PlanCourse[],
  archive: CompletedArchiveItem[]
): CompletedArchiveItem[] {
  const nextArchive = [...archive];
  for (const p of plan) {
    if (p.status === 'completed' && !isNonEarningLetter(p.finalLetter)) {
      const exists = nextArchive.some((a) => normalizeCodeKey(a.code) === normalizeCodeKey(p.code));
      if (!exists) {
        nextArchive.push({
          code: p.code,
          name: p.name,
          ch: p.ch || 3,
          finalScore: typeof p.finalScore === 'number' ? p.finalScore : null,
          finalLetter: p.finalLetter || '✓',
          finalPoints: typeof p.finalPoints === 'number' ? p.finalPoints : null,
          gradeScale: p.gradeScale,
          term: p.term || '',
          savedCourseData: null,
        });
      }
    }
  }
  const completedKeys = new Set(
    plan
      .filter((p) => p.status === 'completed' && !isNonEarningLetter(p.finalLetter))
      .map((p) => normalizeCodeKey(p.code))
  );
  return nextArchive.filter((a) => completedKeys.has(normalizeCodeKey(a.code)));
}

export function isCourseAvailable(
  course: PlanCourse,
  completedKeys: Set<string>,
  completedCh: number,
  internshipCh: number
): boolean {
  if (course.status === 'completed' || course.status === 'current') return true;
  if (!course.prereqs || course.prereqs.length === 0) return true;
  return course.prereqs.every((req) => {
    const chMatch = req.match(/^(\d+)_CH$/i);
    if (chMatch) {
      const threshold = Number(chMatch[1]);
      const effectiveThreshold =
        threshold === 75 && Number(internshipCh) > 0 ? Number(internshipCh) : threshold;
      return completedCh >= effectiveThreshold;
    }
    return completedKeys.has(normalizeCodeKey(req));
  });
}

export interface PlannedSemester {
  name: string;
  isSummer: boolean;
  ch: number;
  courses: PlanCourse[];
}

export function buildSemesterSchedule(
  plan: PlanCourse[],
  startTermKey: string,
  regCap: number,
  sumCap: number,
  internshipCh: number,
  lang: Language,
  prevCh = 0
): PlannedSemester[] {
  const isCompletedOrCurrent = (p: PlanCourse) =>
    (p.status === 'completed' && !isNonEarningLetter(p.finalLetter)) || p.status === 'current';

  const simCompleted = new Set(
    plan.filter(isCompletedOrCurrent).map((p) => normalizeCodeKey(p.code))
  );
  let simCompletedCh =
    Math.max(0, Number(prevCh) || 0) +
    plan.filter(isCompletedOrCurrent).reduce((sum, p) => sum + (Number(p.ch) || 0), 0);

  let remaining = plan
    .filter(
      (p) =>
        p.status === 'remaining' ||
        p.status === 'retake' ||
        p.status === 'withdrawn' ||
        p.status === 'no_pass'
    )
    .map((p) => ({ ...p }))
    .sort((a, b) => (b.unlocksCount || 0) - (a.unlocksCount || 0));

  const m = String(startTermKey || '').match(/^(\d{4})-(spring|summer|fall)$/);
  let year = m ? Number(m[1]) : new Date().getFullYear();
  let cycle = m ? (m[2] === 'spring' ? 0 : m[2] === 'summer' ? 1 : 2) : 2;

  const seasonNames = {
    ar: ['ربيع', 'صيف', 'خريف'],
    en: ['Spring', 'Summer', 'Fall'],
    fr: ['Printemps', 'Été', 'Automne'],
  }[lang];

  const terms: PlannedSemester[] = [];
  let safety = 0;

  while (remaining.length > 0 && safety < 40) {
    safety++;
    const isSummer = cycle === 1;
    const cap = isSummer ? sumCap : regCap;

    if (cap > 0) {
      const termName = `${seasonNames[cycle]} ${year}`;
      let usedCh = 0;
      const picked: PlanCourse[] = [];

      for (const cand of remaining) {
        const ch = Number(cand.ch) || 3;
        if (
          usedCh + ch <= cap &&
          isCourseAvailable(cand, simCompleted, simCompletedCh, internshipCh)
        ) {
          picked.push(cand);
          usedCh += ch;
        }
      }

      if (picked.length > 0) {
        for (const p of picked) {
          simCompleted.add(normalizeCodeKey(p.code));
          simCompletedCh += Number(p.ch) || 0;
        }
        const pickedKeys = new Set(picked.map((p) => normalizeCodeKey(p.code)));
        remaining = remaining.filter((r) => !pickedKeys.has(normalizeCodeKey(r.code)));
        terms.push({ name: termName, isSummer, ch: usedCh, courses: picked });
      } else if (!isSummer && remaining.length > 0) {
        const forced = remaining.shift()!;
        simCompleted.add(normalizeCodeKey(forced.code));
        simCompletedCh += Number(forced.ch) || 0;
        terms.push({ name: termName, isSummer, ch: Number(forced.ch) || 3, courses: [forced] });
      }
    }

    cycle++;
    if (cycle > 2) {
      cycle = 0;
      year++;
    }
  }

  return terms;
}

export function normalizeDigits(value: string): string {
  return String(value || '')
    .replace(/[٠-٩]/g, (d) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(d)))
    .replace(/[۰-۹]/g, (d) => String('۰۱۲۳۴۵۶۷۸۹'.indexOf(d)));
}

export function cleanArabicPdfText(input: string): string {
  let s = String(input || '').normalize('NFKC');
  // Normalize common MS Word Arabic PDF reversed ligatures
  s = s
    .replace(/\u200c|\u200d|\u200e|\u200f|\ufeff/g, '')
    .replace(/اإل/g, 'الإ')
    .replace(/األ/g, 'الأ')
    .replace(/اآل/g, 'الآ')
    .replace(/اال/g, 'الا')
    .replace(/(^|\s)امل(?=[ء-ي])/g, '$1الم')
    .replace(/(^|\s)ال\s*يوجد(?=\s|$)/g, '$1لا يوجد')
    .replace(/العالمة/g, 'العلامة')
    .replace(/اإلعالن|الإعالن|اعالن/g, 'الإعلان')
    .replace(/عالقات/g, 'علاقات')
    .replace(/تحليالت/g, 'تحليلات')
    .replace(/اتصاالت/g, 'اتصالات')
    .replace(/مجاالت/g, 'مجالات')
    .replace(/إعالم/g, 'إعلام')
    .replace(/إسالم/g, 'إسلام')
    .replace(/سالمة/g, 'سلامة')
    .replace(/إدراة/g, 'إدارة')
    .replace(/\s+/g, ' ')
    .trim();
  return s;
}

interface PdfTextToken {
  str: string;
  x: number;
  y: number;
  w: number;
  h: number;
}

export function reconstructPdfRowsFromItems(
  rawItems: ReadonlyArray<{ str?: string; transform?: number[]; width?: number; height?: number }>
): string {
  const tokens: PdfTextToken[] = [];
  for (const item of rawItems) {
    if (!item || typeof item.str !== 'string') continue;
    const str = item.str.replace(/\s+/g, ' ').trim();
    if (!str) continue;
    const tr = item.transform || [1, 0, 0, 1, 0, 0];
    const x = Number(tr[4]) || 0;
    const y = Number(tr[5]) || 0;
    const h = Math.max(6, Math.abs(Number(item.height) || Number(tr[3]) || 10));
    const w = Math.max(0, Math.abs(Number(item.width) || str.length * h * 0.45));
    tokens.push({ str, x, y, w, h });
  }

  if (tokens.length === 0) return '';

  // 1. Cluster tokens into visual horizontal rows by Y coordinate
  tokens.sort((a, b) => b.y - a.y || a.x - b.x);
  const rows: { y: number; h: number; items: PdfTextToken[] }[] = [];

  for (const tok of tokens) {
    let matched = rows.find((r) => Math.abs(r.y - tok.y) <= Math.max(4.5, r.h * 0.48));
    if (!matched) {
      matched = { y: tok.y, h: tok.h, items: [] };
      rows.push(matched);
    }
    matched.items.push(tok);
  }

  const outputLines: string[] = [];

  for (const row of rows) {
    // 2. Group adjacent tokens into visual cells based on horizontal X gap
    const ltrItems = [...row.items].sort((a, b) => a.x - b.x);
    const cells: { minX: number; maxX: number; items: PdfTextToken[] }[] = [];

    for (const tok of ltrItems) {
      const tokEnd = tok.x + tok.w;
      const prevCell = cells[cells.length - 1];
      if (!prevCell) {
        cells.push({ minX: tok.x, maxX: tokEnd, items: [tok] });
      } else {
        const gap = tok.x - prevCell.maxX;
        const cellGapThreshold = Math.max(11, row.h * 1.15);
        if (gap > cellGapThreshold) {
          cells.push({ minX: tok.x, maxX: tokEnd, items: [tok] });
        } else {
          prevCell.items.push(tok);
          prevCell.maxX = Math.max(prevCell.maxX, tokEnd);
        }
      }
    }

    const rowHasArabic = row.items.some((it) => /[\u0600-\u06FF]/.test(it.str));

    // Order cells in visual reading direction (RTL for Arabic pages, LTR for Latin pages)
    const orderedCells = rowHasArabic
      ? [...cells].sort((a, b) => b.maxX - a.maxX)
      : [...cells].sort((a, b) => a.minX - b.minX);

    const cellStrings: string[] = [];

    for (const cell of orderedCells) {
      const cellHasArabic = cell.items.some((it) => /[\u0600-\u06FF]/.test(it.str));
      let joined = '';

      if (cellHasArabic) {
        // Right-to-left within Arabic cell; split glyphs inside a word have gap <= 0.9pt while word spaces are ~2pt+
        const rtl = [...cell.items].sort((a, b) => b.x - a.x);
        for (let i = 0; i < rtl.length; i++) {
          const curr = rtl[i];
          if (i === 0) {
            joined = curr.str;
          } else {
            const prev = rtl[i - 1];
            const gap = prev.x - (curr.x + curr.w);
            joined += gap <= 0.9 ? curr.str : ' ' + curr.str;
          }
        }
        joined = cleanArabicPdfText(joined);
      } else {
        // Left-to-right within Latin/number cell; glue split course codes like "DMRK 60" + "5"
        const ltr = [...cell.items].sort((a, b) => a.x - b.x);
        for (let i = 0; i < ltr.length; i++) {
          const curr = ltr[i];
          if (i === 0) {
            joined = curr.str;
          } else {
            const prev = ltr[i - 1];
            const gap = curr.x - (prev.x + prev.w);
            joined += gap <= 1.2 ? curr.str : ' ' + curr.str;
          }
        }
        joined = joined.replace(/\s+/g, ' ').trim();
      }

      if (joined) cellStrings.push(joined);
    }

    if (cellStrings.length > 0) {
      outputLines.push(cellStrings.join('\t'));
    }
  }

  return outputLines.join('\n');
}

export async function extractCurriculumFileText(file: File): Promise<string> {
  if (!file.name.toLowerCase().endsWith('.pdf')) {
    return await file.text();
  }
  const pdfjsLib = await import('pdfjs-dist');
  pdfjsLib.GlobalWorkerOptions.workerSrc = new URL(
    'pdfjs-dist/build/pdf.worker.min.mjs',
    import.meta.url
  ).toString();

  const buffer = await file.arrayBuffer();
  const pdf = await pdfjsLib.getDocument({ data: buffer }).promise;
  const pageTexts: string[] = [];
  for (let pageNo = 1; pageNo <= pdf.numPages; pageNo++) {
    const page = await pdf.getPage(pageNo);
    const content = await page.getTextContent();
    const reconstructed = reconstructPdfRowsFromItems(
      content.items as ReadonlyArray<{
        str?: string;
        transform?: number[];
        width?: number;
        height?: number;
      }>
    );
    if (reconstructed) pageTexts.push(reconstructed);
  }
  return pageTexts.join('\n');
}

const EXACT_CODE_RE = /^([A-Za-zÀ-ÿ]{2,8})[\s-]?(\d{3,4}[A-Za-z]?)$/;
const INLINE_CODE_RE = /\b([A-Za-zÀ-ÿ]{2,8})[\s-]?(\d{3,4}[A-Za-z]?)\b/g;

function formatCourseCode(raw: string): string | null {
  const m = raw.trim().match(EXACT_CODE_RE);
  if (!m) return null;
  const prefix = m[1].toUpperCase();
  if (/^(PDF|HTTP|HTTPS|PAGE|TABLE|YEAR|TERM|SEM|CH|CR|NA)$/.test(prefix)) return null;
  return `${prefix} ${m[2].toUpperCase()}`;
}

function isNonTitleCell(cell: string): boolean {
  const t = cell.trim();
  if (!t) return true;
  if (/^\d+(\.\d+)?$/.test(t)) return true;
  if (/^(na|n\/a|none|nil|-+|—+|لا\s*يوجد|لايوجد|بدون|aucun|néant)$/i.test(t)) return true;
  if (
    /^(متطلب\s*(اجباري|إجباري|اختياري|إلزامي|جامعة|كلية|تخصص)|اجباري|إجباري|اختياري|إلزامي|mandatory|required|core|elective|compulsory|obligatoire|optionnel|option)$/i.test(
      t
    )
  ) {
    return true;
  }
  if (/^(elective\s*course|مقرر\s*اختياري)$/i.test(t)) return true;
  return false;
}

function detectCategoryFromText(text: string): PlanCourse['cat'] | null {
  const lower = text.toLowerCase();
  if (/اختياري|اختيارية|elective|optionnel|\boption\b/.test(lower)) return 'elective';
  if (/متطلبات?\s*الجامعة|university\s*req|tronc\s*commun|مشترك/.test(lower)) return 'university';
  if (/متطلبات?\s*الكلية|college\s*req|faculty|faculté/.test(lower)) return 'college';
  if (/اجباري|إجباري|إلزامي|تخصص|mandatory|required|compulsory|core|major|obligatoire/.test(lower)) {
    return 'major';
  }
  return null;
}

interface ParsedCourseCandidate extends PlanCourse {
  _richness: number;
}

function parseCellsRow(
  cells: string[],
  sectionCat: PlanCourse['cat']
): ParsedCourseCandidate[] {
  const results: ParsedCourseCandidate[] = [];
  let current: {
    code: string;
    nameParts: string[];
    ch: number | null;
    cat: PlanCourse['cat'] | null;
    prereqs: string[];
    hasExplicitType: boolean;
    sawMetadata: boolean;
  } | null = null;

  const flush = () => {
    if (!current) return;
    const cleanName = cleanArabicPdfText(current.nameParts.join(' '))
      .replace(/[|:؛،-]+$/g, '')
      .trim()
      .slice(0, 120);
    if (!cleanName || cleanName.length < 2) {
      current = null;
      return;
    }
    const richness =
      (current.hasExplicitType ? 4 : 0) +
      (current.prereqs.length > 0 ? 4 : 0) +
      (current.sawMetadata ? 2 : 0) +
      (current.ch !== null ? 1 : 0);

    results.push({
      code: current.code,
      name: cleanName,
      ch: current.ch ?? 3,
      cat: current.cat || sectionCat,
      prereqs: Array.from(new Set(current.prereqs)),
      status: 'remaining',
      term: '',
      _richness: richness,
    });
    current = null;
  };

  for (let i = 0; i < cells.length; i++) {
    const cell = cleanArabicPdfText(cells[i]);
    if (!cell) continue;

    // Check if cell is a standalone course code
    const exactCode = formatCourseCode(cell);
    if (exactCode) {
      const nextCell = i + 1 < cells.length ? cleanArabicPdfText(cells[i + 1]) : '';
      const nextLooksLikeTitle = Boolean(nextCell) && !isNonTitleCell(nextCell) && !formatCourseCode(nextCell);

      // If we already collected name + credits/metadata and next cell isn't a new title, this code is a prerequisite!
      if (
        current &&
        current.nameParts.length > 0 &&
        (current.ch !== null || current.sawMetadata) &&
        !nextLooksLikeTitle
      ) {
        if (normalizeCodeKey(exactCode) !== normalizeCodeKey(current.code)) {
          current.prereqs.push(exactCode);
        }
        continue;
      }

      // Otherwise start a new course entry
      flush();
      current = {
        code: exactCode,
        nameParts: [],
        ch: null,
        cat: null,
        prereqs: [],
        hasExplicitType: false,
        sawMetadata: false,
      };
      continue;
    }

    // Check if cell starts with a course code followed by a title in the same cell (e.g. "CS 101 Intro to CS")
    const leadingMatch = cell.match(/^([A-Za-zÀ-ÿ]{2,8}[\s-]?\d{3,4}[A-Za-z]?)\s+(.+)$/);
    if (leadingMatch) {
      const leadCode = formatCourseCode(leadingMatch[1]);
      if (leadCode) {
        flush();
        const rest = leadingMatch[2].trim();
        current = {
          code: leadCode,
          nameParts: isNonTitleCell(rest) ? [] : [rest],
          ch: null,
          cat: null,
          prereqs: [],
          hasExplicitType: false,
          sawMetadata: false,
        };
        continue;
      }
    }

    if (!current) continue;

    // Classify remaining cells belonging to current course
    if (/^(na|n\/a|none|nil|-+|—+|لا\s*يوجد|لايوجد|بدون|aucun|néant)$/i.test(cell)) {
      current.sawMetadata = true;
      continue;
    }

    // Standalone number -> first small number (1..12) is credit hours, subsequent (e.g. 45 contact hours) are metadata
    if (/^\d+(\.\d+)?$/.test(cell)) {
      const num = Number(cell);
      if (current.ch === null && num >= 1 && num <= 12) {
        current.ch = Math.round(num);
      } else {
        current.sawMetadata = true;
      }
      continue;
    }

    // Side-by-side placeholder slot (e.g. "مقرر اختياري" / "Elective Course" in adjacent semester column)
    if (/^(elective\s*course|مقرر\s*اختياري)$/i.test(cell)) {
      if (current.nameParts.length > 0 && current.ch !== null) {
        flush();
      }
      continue;
    }

    // Check if cell is a course-type column (e.g. "متطلب اجباري", "متطلب اختياري", "Core", "Elective")
    if (isNonTitleCell(cell)) {
      const detected = detectCategoryFromText(cell);
      if (detected) {
        current.cat = detected;
        current.hasExplicitType = true;
      }
      current.sawMetadata = true;
      continue;
    }

    // Check if cell explicitly lists prerequisites like "Prerequisite: CS 101, MATH 101"
    if (/^(متطلب|prerequisite|pre-?req|prérequis)/i.test(cell)) {
      const prMatches = [...cell.matchAll(INLINE_CODE_RE)];
      for (const m of prMatches) {
        const prCode = formatCourseCode(`${m[1]} ${m[2]}`);
        if (prCode && normalizeCodeKey(prCode) !== normalizeCodeKey(current.code)) {
          current.prereqs.push(prCode);
        }
      }
      current.sawMetadata = true;
      continue;
    }

    // If we haven't hit metadata/credits yet, this cell is part of the course title
    if (current.ch === null && !current.sawMetadata && current.nameParts.length < 2) {
      current.nameParts.push(cell);
    }
  }

  flush();
  return results;
}

export function parseCurriculumText(raw: string): PlanCourse[] {
  const text = normalizeDigits(raw).replace(/\r/g, '');
  const lines = text
    .split(/\n+/)
    .map((x) => x.trim())
    .filter(Boolean);

  let sectionCat: PlanCourse['cat'] = 'major';
  const byKey = new Map<string, ParsedCourseCandidate>();

  for (const line of lines) {
    const cleanedLine = cleanArabicPdfText(line);

    // Skip pure summary / header lines
    if (
      /^(العدد\s*الإجمالي|المجموع|إجمالي\s*الساعات|total\s*credits|رقم\s*المقرر|اسم\s*المقرر|course\s*code|code\s*du\s*cours)/i.test(
        cleanedLine
      )
    ) {
      continue;
    }

    // Split into structured cells if tabs, pipes, or CSV commas exist
    let cells: string[];
    if (line.includes('\t')) {
      cells = line.split('\t').map((c) => c.trim()).filter(Boolean);
    } else if (line.includes('|')) {
      cells = line.split('|').map((c) => c.trim()).filter(Boolean);
    } else if ((line.match(/,/g) || []).length >= 2) {
      cells = line
        .split(/,(?=(?:[^"]*"[^"]*")*[^"]*$)/)
        .map((c) => c.replace(/^"|"$/g, '').trim())
        .filter(Boolean);
    } else {
      // Single-line free text: check if it's a section heading first
      const hasAnyCode = INLINE_CODE_RE.test(cleanedLine);
      INLINE_CODE_RE.lastIndex = 0;
      if (!hasAnyCode) {
        const secCat = detectCategoryFromText(cleanedLine);
        if (secCat) sectionCat = secCat;
        continue;
      }
      cells = [cleanedLine];
    }

    // If structured row has no course codes at all, check if it's a section banner (e.g. "المتطلبات الاختيارية")
    const rowHasCode = cells.some((c) => {
      INLINE_CODE_RE.lastIndex = 0;
      return INLINE_CODE_RE.test(c);
    });
    if (!rowHasCode) {
      const secCat = detectCategoryFromText(cells.join(' '));
      if (secCat) sectionCat = secCat;
      continue;
    }

    const rowCourses = parseCellsRow(cells, sectionCat);
    for (const candidate of rowCourses) {
      const key = normalizeCodeKey(candidate.code);
      const existing = byKey.get(key);
      if (!existing) {
        byKey.set(key, candidate);
      } else if (candidate._richness >= existing._richness) {
        byKey.set(key, {
          ...candidate,
          name:
            candidate.name.length >= existing.name.length || existing.name === existing.code
              ? candidate.name
              : existing.name,
          prereqs:
            candidate.prereqs.length > 0 ? candidate.prereqs : existing.prereqs,
        });
      } else {
        // Merge any newly discovered prereqs into existing richer entry
        if (candidate.prereqs.length > 0 && existing.prereqs.length === 0) {
          existing.prereqs = candidate.prereqs;
        }
      }
    }
  }

  const unique: PlanCourse[] = Array.from(byKey.values()).map(({ _richness: _, ...course }) => course);
  return recalculateGatewayUnlocks(unique);
}

export function rebuildSharedCourseLinks(profiles: CurriculumProfile[]): CurriculumProfile[] {
  const byCode: Record<string, string[]> = {};
  for (const profile of profiles) {
    for (const c of profile.courses) {
      const code = normalizeCodeKey(c.code);
      byCode[code] = byCode[code] || [];
      if (!byCode[code].includes(profile.id)) byCode[code].push(profile.id);
    }
  }
  return profiles.map((profile) => ({
    ...profile,
    sharedCourseCodes: profile.courses
      .filter((c) => (byCode[normalizeCodeKey(c.code)] || []).length > 1)
      .map((c) => c.code),
  }));
}

export function encodeTemplatePayload(config: UniversityConfig, plan: PlanCourse[]): string {
  const payload = {
    config,
    plan: plan.map((p) => ({
      code: p.code,
      name: p.name,
      ch: p.ch,
      cat: p.cat,
      prereqs: p.prereqs,
    })),
  };
  const bytes = new TextEncoder().encode(JSON.stringify(payload));
  let binary = '';
  bytes.forEach((b) => {
    binary += String.fromCharCode(b);
  });
  return btoa(binary);
}

export function decodeTemplatePayload(
  encoded: string
): { config: Partial<UniversityConfig>; plan: PlanCourse[] } | null {
  try {
    const binary = atob(encoded);
    const bytes = Uint8Array.from(binary, (c) => c.charCodeAt(0));
    const json = new TextDecoder().decode(bytes);
    const parsed = JSON.parse(json);
    if (!parsed || !Array.isArray(parsed.plan)) return null;
    return parsed;
  } catch {
    return null;
  }
}

export function buildPlanCsv(plan: PlanCourse[]): string {
  const headers = ['Code', 'Course Title', 'Credits', 'Category', 'Prerequisites', 'Status', 'Score %', 'Grade'];
  const rows = plan.map((p) => [
    `"${(p.code || '').replace(/"/g, '""')}"`,
    `"${(p.name || '').replace(/"/g, '""')}"`,
    p.ch,
    p.cat,
    `"${(p.prereqs || []).join(', ')}"`,
    p.status,
    typeof p.finalScore === 'number' ? p.finalScore : '',
    p.finalLetter || '',
  ]);
  return '\uFEFF' + [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
}
