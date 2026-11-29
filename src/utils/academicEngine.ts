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

export function getGradeInfo(percentage: number, scale: GradingScale): GradeInfo {
  const pct = Number(percentage) || 0;
  if (scale === 'minus') {
    if (pct >= 93) return { letter: 'A', points: 4.0, colorClass: 'text-emerald-600 dark:text-emerald-400' };
    if (pct >= 90) return { letter: 'A-', points: 3.7, colorClass: 'text-emerald-600 dark:text-emerald-400' };
    if (pct >= 87) return { letter: 'B+', points: 3.3, colorClass: 'text-sky-600 dark:text-sky-400' };
    if (pct >= 83) return { letter: 'B', points: 3.0, colorClass: 'text-sky-600 dark:text-sky-400' };
    if (pct >= 80) return { letter: 'B-', points: 2.7, colorClass: 'text-sky-500 dark:text-sky-300' };
    if (pct >= 77) return { letter: 'C+', points: 2.3, colorClass: 'text-amber-600 dark:text-amber-400' };
    if (pct >= 73) return { letter: 'C', points: 2.0, colorClass: 'text-amber-600 dark:text-amber-400' };
    if (pct >= 70) return { letter: 'C-', points: 1.7, colorClass: 'text-amber-500 dark:text-amber-300' };
    if (pct >= 60) return { letter: 'D', points: 1.0, colorClass: 'text-orange-600 dark:text-orange-400' };
    return { letter: 'F', points: 0.0, colorClass: 'text-rose-600 dark:text-rose-400' };
  }

  // Standard 4.00 Scale (Lusail University & Qatar University)
  if (pct >= 90) return { letter: 'A', points: 4.0, colorClass: 'text-emerald-600 dark:text-emerald-400' };
  if (pct >= 85) return { letter: 'B+', points: 3.5, colorClass: 'text-sky-600 dark:text-sky-400' };
  if (pct >= 80) return { letter: 'B', points: 3.0, colorClass: 'text-sky-500 dark:text-sky-300' };
  if (pct >= 75) return { letter: 'C+', points: 2.5, colorClass: 'text-amber-600 dark:text-amber-400' };
  if (pct >= 70) return { letter: 'C', points: 2.0, colorClass: 'text-amber-500 dark:text-amber-300' };
  if (pct >= 65) return { letter: 'D+', points: 1.5, colorClass: 'text-orange-600 dark:text-orange-400' };
  if (pct >= 60) return { letter: 'D', points: 1.0, colorClass: 'text-orange-500 dark:text-orange-300' };
  return { letter: 'F', points: 0.0, colorClass: 'text-rose-600 dark:text-rose-400' };
}

export function gradeLetterToPoints(letter?: string | null): number | null {
  const value = String(letter || '').trim().toUpperCase();
  if (
    !value ||
    ['W', 'WITHDRAWN', 'محول', 'محولة', 'TRANSFER', 'EXEMPT', 'معفى', 'معفاة', '✓'].includes(value)
  ) {
    return null;
  }
  const map: Record<string, number> = {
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
  return Object.prototype.hasOwnProperty.call(map, value) ? map[value] : null;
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

  for (const c of state.plan) {
    const ch = Number(c.ch) || 0;
    if (c.status === 'completed') {
      completedCh += ch;
      const derivedPoints =
        typeof c.finalPoints === 'number' && !Number.isNaN(c.finalPoints)
          ? c.finalPoints
          : gradeLetterToPoints(c.finalLetter);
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
  const prevGpa = Number(state.prevGpa) || 0;
  const totalGpaCh = prevCh + gradedCompletedCh + semCh;
  const totalQualityPoints = prevCh * prevGpa + completedPoints + semPoints;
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
  };
}

export function recalculateGatewayUnlocks(plan: PlanCourse[]): PlanCourse[] {
  return plan.map((course) => {
    const codeUpper = (course.code || '').toUpperCase();
    const dependentCount = plan.filter(
      (other) =>
        Array.isArray(other.prereqs) &&
        other.prereqs.some((pr) => pr.toUpperCase() === codeUpper)
    ).length;
    return {
      ...course,
      unlocksCount: dependentCount,
      isGateway: dependentCount >= 2 || codeUpper === 'STAT 101',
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
      const exists = nextArchive.some((a) => a.code.toUpperCase() === p.code.toUpperCase());
      if (!exists) {
        nextArchive.push({
          code: p.code,
          nameAr: p.nameAr,
          nameEn: p.nameEn || p.nameAr,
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
  const completedPlanCodes = new Set(
    plan.filter((p) => p.status === 'completed').map((p) => p.code.toUpperCase())
  );
  return nextArchive.filter((a) => completedPlanCodes.has(a.code.toUpperCase()));
}

export function isCourseAvailable(
  course: PlanCourse,
  completedSet: Set<string>,
  completedCh: number,
  internshipCh: number
): boolean {
  if (course.status === 'completed' || course.status === 'current') return true;
  if (!course.prereqs || course.prereqs.length === 0) return true;
  return course.prereqs.every((req) => {
    if (req === '75_CH') return completedCh >= (Number(internshipCh) || 75);
    return completedSet.has(req.toUpperCase());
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
  const isAr = lang === 'ar';
  const simCompleted = new Set(
    plan
      .filter((p) => p.status === 'completed' || p.status === 'current')
      .map((p) => p.code.toUpperCase())
  );
  let simCompletedCh = plan
    .filter((p) => p.status === 'completed' || p.status === 'current')
    .reduce((sum, p) => sum + (Number(p.ch) || 0), 0);

  // Prioritize gateway courses first so prerequisites unlock earlier
  let remaining = plan
    .filter((p) => p.status === 'remaining' || p.status === 'retake' || p.status === 'withdrawn')
    .map((p) => ({ ...p }))
    .sort((a, b) => (b.unlocksCount || 0) - (a.unlocksCount || 0));

  const m = String(startTermKey || '').match(/^(\d{4})-(spring|summer|fall)$/);
  let year = m ? Number(m[1]) : new Date().getFullYear();
  let cycle = m ? (m[2] === 'spring' ? 0 : m[2] === 'summer' ? 1 : 2) : 2;

  const terms: PlannedSemester[] = [];
  let safety = 0;

  while (remaining.length > 0 && safety < 40) {
    safety++;
    const isSummer = cycle === 1;
    const cap = isSummer ? sumCap : regCap;

    if (cap > 0) {
      const termName = isAr
        ? `${cycle === 0 ? 'ربيع' : cycle === 1 ? 'صيف' : 'خريف'} ${year}`
        : `${cycle === 0 ? 'Spring' : cycle === 1 ? 'Summer' : 'Fall'} ${year}`;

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
          simCompleted.add(p.code.toUpperCase());
          simCompletedCh += Number(p.ch) || 0;
        }
        const pickedCodes = new Set(picked.map((p) => p.code));
        remaining = remaining.filter((r) => !pickedCodes.has(r.code));
        terms.push({ name: termName, isSummer, ch: usedCh, courses: picked });
      } else if (!isSummer && remaining.length > 0) {
        // Fallback if a custom plan has a circular or missing prerequisite
        const forced = remaining.shift()!;
        simCompleted.add(forced.code.toUpperCase());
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

export function normalizeArabicDigits(value: string): string {
  return String(value || '')
    .replace(/[٠-٩]/g, (d) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(d)))
    .replace(/[۰-۹]/g, (d) => String('۰۱۲۳۴۵۶۷۸۹'.indexOf(d)));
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
  let text = '';
  for (let pageNo = 1; pageNo <= pdf.numPages; pageNo++) {
    const page = await pdf.getPage(pageNo);
    const content = await page.getTextContent();
    text +=
      content.items
        .map((item) => ('str' in item ? item.str : ''))
        .join(' ') + '\n';
  }
  return text;
}

export function parseCurriculumText(raw: string): PlanCourse[] {
  const text = normalizeArabicDigits(raw).replace(/\r/g, '');
  const lines = text
    .split(/\n+/)
    .map((x) => x.replace(/\s+/g, ' ').trim())
    .filter(Boolean);

  const courses: PlanCourse[] = [];
  const codeRe = /\b([A-Z]{2,7}[\s-]?\d{3,4})\b/gi;

  for (const line of lines) {
    const matches = [...line.matchAll(codeRe)];
    for (let idx = 0; idx < matches.length; idx++) {
      const match = matches[idx];
      const code = match[1].replace(/-/g, ' ').replace(/\s+/g, ' ').toUpperCase();
      if (/^(PDF|HTTP|PAGE|TABLE)\b/i.test(code)) continue;

      const start = (match.index || 0) + match[0].length;
      const end = idx + 1 < matches.length ? matches[idx + 1].index || line.length : line.length;
      const segment = line
        .slice(start, end)
        .replace(/[|:؛،,-]+/g, ' ')
        .trim();

      const creditsMatch = segment.match(/(?:^|\s)([1-9]|1[0-2])(?:\s|$)/);
      const credits = creditsMatch ? Number(creditsMatch[1]) : 3;
      let name = segment
        .replace(creditsMatch ? creditsMatch[0] : '', ' ')
        .replace(/\s+/g, ' ')
        .trim();

      if (!name || name.length < 2) name = 'مقرر مستخرج من التوصيف';

      const lower = segment.toLowerCase();
      const isElective = /elective|اختياري|اختيارية/.test(lower);
      const isShared = /مشترك|مشتركة|university requirement|متطلبات الجامعة/.test(lower);
      const isCollege = /college requirement|متطلبات الكلية/.test(lower);
      const prereqMatch = segment.match(
        /(?:متطلب(?:ات)? السابق|prerequisite|pre-?req)\s*[:：-]?\s*([A-Z]{2,7}\s?\d{3,4})/i
      );

      courses.push({
        code,
        nameAr: name,
        nameEn: name,
        ch: Math.min(12, Math.max(1, credits)),
        cat: isElective ? 'elective' : isShared ? 'university' : isCollege ? 'college' : 'major',
        prereqs: prereqMatch ? [prereqMatch[1].toUpperCase()] : [],
        status: 'remaining',
        term: '',
      });
    }
  }

  const unique: PlanCourse[] = [];
  const seen = new Set<string>();
  for (const course of courses) {
    if (!seen.has(course.code)) {
      seen.add(course.code);
      unique.push(course);
    }
  }
  return recalculateGatewayUnlocks(unique);
}

export function rebuildSharedCourseLinks(profiles: CurriculumProfile[]): CurriculumProfile[] {
  const byCode: Record<string, string[]> = {};
  for (const profile of profiles) {
    for (const c of profile.courses) {
      const code = c.code.toUpperCase();
      byCode[code] = byCode[code] || [];
      if (!byCode[code].includes(profile.id)) byCode[code].push(profile.id);
    }
  }
  return profiles.map((profile) => ({
    ...profile,
    sharedCourseCodes: profile.courses
      .filter((c) => (byCode[c.code.toUpperCase()] || []).length > 1)
      .map((c) => c.code),
  }));
}

// Modern UTF-8 Base64 encoding/decoding (replaces deprecated escape/unescape)
export function encodeTemplatePayload(config: UniversityConfig, plan: PlanCourse[]): string {
  const payload = {
    config,
    plan: plan.map((p) => ({
      code: p.code,
      nameAr: p.nameAr,
      nameEn: p.nameEn,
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
  const headers = [
    'Code',
    'Course Name (AR)',
    'Course Name (EN)',
    'Credits',
    'Category',
    'Prerequisites',
    'Status',
    'Score %',
    'Grade',
  ];
  const rows = plan.map((p) => [
    p.code,
    `"${(p.nameAr || '').replace(/"/g, '""')}"`,
    `"${(p.nameEn || '').replace(/"/g, '""')}"`,
    p.ch,
    p.cat,
    `"${(p.prereqs || []).join(', ')}"`,
    p.status,
    typeof p.finalScore === 'number' ? p.finalScore : '',
    p.finalLetter || '',
  ]);
  return '\uFEFF' + [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
}
