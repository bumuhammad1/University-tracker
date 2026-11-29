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

export function getMaxScale(scale: GradingScale): number {
  return scale === 'five' ? 5.0 : 4.0;
}

export function getGradeInfo(percentage: number, scale: GradingScale): GradeInfo {
  const pct = Number(percentage) || 0;

  if (scale === 'five') {
    if (pct >= 95) return { letter: 'A+', points: 5.0, maxScale: 5.0, colorClass: 'text-emerald-700 dark:text-emerald-400' };
    if (pct >= 90) return { letter: 'A', points: 4.75, maxScale: 5.0, colorClass: 'text-emerald-700 dark:text-emerald-400' };
    if (pct >= 85) return { letter: 'B+', points: 4.5, maxScale: 5.0, colorClass: 'text-[#1E40AF] dark:text-[#60A5FA]' };
    if (pct >= 80) return { letter: 'B', points: 4.0, maxScale: 5.0, colorClass: 'text-[#1E40AF] dark:text-[#60A5FA]' };
    if (pct >= 75) return { letter: 'C+', points: 3.5, maxScale: 5.0, colorClass: 'text-amber-700 dark:text-amber-400' };
    if (pct >= 70) return { letter: 'C', points: 3.0, maxScale: 5.0, colorClass: 'text-amber-700 dark:text-amber-400' };
    if (pct >= 65) return { letter: 'D+', points: 2.5, maxScale: 5.0, colorClass: 'text-orange-700 dark:text-amber-400' };
    if (pct >= 60) return { letter: 'D', points: 2.0, maxScale: 5.0, colorClass: 'text-orange-700 dark:text-amber-400' };
    return { letter: 'F', points: 1.0, maxScale: 5.0, colorClass: 'text-red-700 dark:text-red-400' };
  }

  if (scale === 'minus') {
    if (pct >= 93) return { letter: 'A', points: 4.0, maxScale: 4.0, colorClass: 'text-emerald-700 dark:text-emerald-400' };
    if (pct >= 90) return { letter: 'A-', points: 3.7, maxScale: 4.0, colorClass: 'text-emerald-700 dark:text-emerald-400' };
    if (pct >= 87) return { letter: 'B+', points: 3.3, maxScale: 4.0, colorClass: 'text-[#1E40AF] dark:text-[#60A5FA]' };
    if (pct >= 83) return { letter: 'B', points: 3.0, maxScale: 4.0, colorClass: 'text-[#1E40AF] dark:text-[#60A5FA]' };
    if (pct >= 80) return { letter: 'B-', points: 2.7, maxScale: 4.0, colorClass: 'text-[#1E40AF] dark:text-sky-400' };
    if (pct >= 77) return { letter: 'C+', points: 2.3, maxScale: 4.0, colorClass: 'text-amber-700 dark:text-amber-400' };
    if (pct >= 73) return { letter: 'C', points: 2.0, maxScale: 4.0, colorClass: 'text-amber-700 dark:text-amber-400' };
    if (pct >= 70) return { letter: 'C-', points: 1.7, maxScale: 4.0, colorClass: 'text-amber-700 dark:text-amber-400' };
    if (pct >= 60) return { letter: 'D', points: 1.0, maxScale: 4.0, colorClass: 'text-orange-700 dark:text-amber-400' };
    return { letter: 'F', points: 0.0, maxScale: 4.0, colorClass: 'text-red-700 dark:text-red-400' };
  }

  // Standard 4.00 Scale
  if (pct >= 90) return { letter: 'A', points: 4.0, maxScale: 4.0, colorClass: 'text-emerald-700 dark:text-emerald-400' };
  if (pct >= 85) return { letter: 'B+', points: 3.5, maxScale: 4.0, colorClass: 'text-[#1E40AF] dark:text-[#60A5FA]' };
  if (pct >= 80) return { letter: 'B', points: 3.0, maxScale: 4.0, colorClass: 'text-[#1E40AF] dark:text-sky-400' };
  if (pct >= 75) return { letter: 'C+', points: 2.5, maxScale: 4.0, colorClass: 'text-amber-700 dark:text-amber-400' };
  if (pct >= 70) return { letter: 'C', points: 2.0, maxScale: 4.0, colorClass: 'text-amber-700 dark:text-amber-400' };
  if (pct >= 65) return { letter: 'D+', points: 1.5, maxScale: 4.0, colorClass: 'text-orange-700 dark:text-amber-400' };
  if (pct >= 60) return { letter: 'D', points: 1.0, maxScale: 4.0, colorClass: 'text-orange-700 dark:text-amber-400' };
  return { letter: 'F', points: 0.0, maxScale: 4.0, colorClass: 'text-red-700 dark:text-red-400' };
}

export function gradeLetterToPoints(letter: string | undefined | null, scale: GradingScale): number | null {
  const value = String(letter || '').trim().toUpperCase();
  if (
    !value ||
    ['W', 'WITHDRAWN', 'محول', 'محولة', 'TRANSFER', 'EXEMPT', 'معفى', 'معفاة', '✓'].includes(value)
  ) {
    return null;
  }
  if (scale === 'five') {
    const map5: Record<string, number> = {
      'A+': 5.0,
      A: 4.75,
      'B+': 4.5,
      B: 4.0,
      'C+': 3.5,
      C: 3.0,
      'D+': 2.5,
      D: 2.0,
      F: 1.0,
    };
    return Object.prototype.hasOwnProperty.call(map5, value) ? map5[value] : null;
  }
  const map4: Record<string, number> = {
    'A+': 4.0,
    A: 4.0,
    'A-': 3.7,
    'B+': 3.5,
    B: 3.0,
    'B-': 2.7,
    'C+': 2.5,
    C: 2.0,
    'C-': 1.7,
    'D+': 1.5,
    D: 1.0,
    F: 0.0,
  };
  return Object.prototype.hasOwnProperty.call(map4, value) ? map4[value] : null;
}

export function calcCourseMetrics(course: ActiveCourse, scale: GradingScale): CourseMetrics {
  let guaranteedScore = 0;
  let guaranteedWeight = 0;
  let projectedTotal = 0;
  let totalWeight = 0;

  for (const item of course.items || []) {
    const max = Number(item.max) || 1;
    const w = Number(item.weight) || 0;
    const s = Math.min(Math.max(Number(item.score) || 0, 0), max);
    const weighted = (s / max) * w;

    totalWeight += w;
    projectedTotal += weighted;

    if (item.graded) {
      guaranteedScore += weighted;
      guaranteedWeight += w;
    }
  }

  const normalizedPct = totalWeight > 0 ? (projectedTotal / totalWeight) * 100 : 0;
  const grade = getGradeInfo(normalizedPct, scale);

  return {
    guaranteedScore: Number(guaranteedScore.toFixed(1)),
    guaranteedWeight,
    projectedTotal: Number(normalizedPct.toFixed(1)),
    totalWeight,
    grade,
  };
}

export function calcOverallStats(state: AppState): OverallStats {
  let completedCh = 0;
  let currentCh = 0;
  let completedPoints = 0;
  let gradedCompletedCh = 0;
  const maxGpa = getMaxScale(state.config.scale);

  for (const c of state.plan) {
    const ch = Number(c.ch) || 0;
    if (c.status === 'completed') {
      completedCh += ch;
      const derivedPoints =
        typeof c.finalPoints === 'number' && !Number.isNaN(c.finalPoints)
          ? c.finalPoints
          : gradeLetterToPoints(c.finalLetter, state.config.scale);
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
    const m = calcCourseMetrics(ac, state.config.scale);
    const ch = Number(ac.ch) || 0;
    if (m.totalWeight > 0 && ch > 0) {
      semPoints += m.grade.points * ch;
      semCh += ch;
    }
  }

  const semGpa = semCh > 0 ? semPoints / semCh : 0;
  const prevCh = Number(state.prevCh) || 0;
  const prevGpa = Math.min(maxGpa, Number(state.prevGpa) || 0);
  const actualGpaCh = prevCh + gradedCompletedCh;
  const actualQualityPoints = prevCh * prevGpa + completedPoints;
  const actualCumGpa = actualGpaCh > 0 ? actualQualityPoints / actualGpaCh : 0;

  const totalGpaCh = actualGpaCh + semCh;
  const totalQualityPoints = actualQualityPoints + semPoints;
  const cumGpa = totalGpaCh > 0 ? totalQualityPoints / totalGpaCh : 0;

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
    maxGpa,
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
    if (p.status === 'completed') {
      const exists = nextArchive.some((a) => normalizeCodeKey(a.code) === normalizeCodeKey(p.code));
      if (!exists) {
        nextArchive.push({
          code: p.code,
          name: p.name,
          ch: p.ch || 3,
          finalScore: typeof p.finalScore === 'number' ? p.finalScore : null,
          finalLetter: p.finalLetter || '✓',
          finalPoints: typeof p.finalPoints === 'number' ? p.finalPoints : null,
          term: p.term || '',
          savedCourseData: null,
        });
      }
    }
  }
  const completedKeys = new Set(
    plan.filter((p) => p.status === 'completed').map((p) => normalizeCodeKey(p.code))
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
    if (req === '75_CH') return completedCh >= (Number(internshipCh) || 75);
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
  lang: Language
): PlannedSemester[] {
  const simCompleted = new Set(
    plan
      .filter((p) => p.status === 'completed' || p.status === 'current')
      .map((p) => normalizeCodeKey(p.code))
  );
  let simCompletedCh = plan
    .filter((p) => p.status === 'completed' || p.status === 'current')
    .reduce((sum, p) => sum + (Number(p.ch) || 0), 0);

  let remaining = plan
    .filter((p) => p.status === 'remaining' || p.status === 'retake' || p.status === 'withdrawn')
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
