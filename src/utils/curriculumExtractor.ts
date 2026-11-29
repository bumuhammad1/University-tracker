import type { CourseCategory, DegreeLevel, PlanCourse } from '../types/academic';
import {
  extractCurriculumFileText,
  normalizeCodeKey,
  parseCurriculumText,
  recalculateGatewayUnlocks,
} from './academicEngine';

export interface ExtractedProgramInfo {
  university: string | null;
  college: string | null;
  major: string | null;
  degree: string | null;
  track: string | null;
  total_credits: number | null;
}

export interface ExtractedCategoryCourse {
  code: string;
  name: string;
  credits: number;
  prerequisite: string | null;
  suggested_year_semester: string | null;
}

export interface ExtractedCategory {
  category_name: string;
  required_credits: number | null;
  courses: ExtractedCategoryCourse[];
}

export interface ExtractedPlanSummary {
  duration_and_load: string | null;
  credits_breakdown: string[];
  key_bottleneck_courses: string[];
  structural_notes: string[];
}

export interface ExtractedCurriculumResult {
  usedAi: boolean;
  university: string;
  college: string;
  major: string;
  degreeLevel: DegreeLevel;
  totalCredits: number | null;
  courses: PlanCourse[];
  summary: ExtractedPlanSummary | null;
}

const ARABIC_DIGITS: Record<string, string> = {
  '٠': '0',
  '١': '1',
  '٢': '2',
  '٣': '3',
  '٤': '4',
  '٥': '5',
  '٦': '6',
  '٧': '7',
  '٨': '8',
  '٩': '9',
  '۰': '0',
  '۱': '1',
  '۲': '2',
  '۳': '3',
  '۴': '4',
  '۵': '5',
  '۶': '6',
  '۷': '7',
  '۸': '8',
  '۹': '9',
};

function toWesternDigits(input: string): string {
  return input.replace(/[٠-٩۰-۹]/g, (d) => ARABIC_DIGITS[d] || d);
}

function normalizeCourseCode(raw: string): string {
  const clean = toWesternDigits(String(raw || ''))
    .replace(/[\u200c-\u200f\ufeff]/g, '')
    .trim();
  if (!clean) return '';

  // Fix reversed codes like "415 LAWC" -> "LAWC 415"
  const reversed = clean.match(/^(\d{2,4}[A-Za-z]?)[\s-]+([A-Za-z]{2,8})$/);
  if (reversed) {
    return `${reversed[2].toUpperCase()} ${reversed[1].toUpperCase()}`;
  }

  const standard = clean.match(/^([A-Za-z]{2,8})[\s-]*(\d{2,4}[A-Za-z]?)$/);
  if (standard) {
    return `${standard[1].toUpperCase()} ${standard[2].toUpperCase()}`;
  }

  return clean.toUpperCase();
}

function mapCategoryName(name: string): CourseCategory {
  const lower = name.toLowerCase();
  if (/اختياري|اختيارية|elective|optionnel|\boption\b|حر/.test(lower)) return 'elective';
  if (/جامعة|university|tronc\s*commun|عامة/.test(lower)) return 'university';
  if (/كلية|college|faculty|faculté/.test(lower)) return 'college';
  return 'major';
}

function mapDegreeLevel(raw: string | null | undefined, totalCh: number | null): DegreeLevel {
  const s = (raw || '').toLowerCase();
  if (/ماجستير|master|msc|mba|ma\b|دكتوراه|phd/.test(s)) return 'master';
  if (/دبلوم|diploma|diplôme/.test(s)) return 'diploma';
  if (/بكالوريوس|bachelor|bsc|ba\b|licence/.test(s)) return 'bachelor';
  if (typeof totalCh === 'number' && totalCh > 0 && totalCh <= 60) return 'master';
  return 'bachelor';
}

function parsePrerequisiteField(raw: unknown): string[] {
  if (!raw || typeof raw !== 'string') return [];
  const clean = toWesternDigits(raw).trim();
  if (!clean || /^(null|none|n\/a|na|-+|—+|لا\s*يوجد|لايوجد|بدون|aucun)$/i.test(clean)) {
    return [];
  }
  const matches: string[] = [];
  const re = /\b([A-Za-z]{2,8}[\s-]?\d{2,4}[A-Za-z]?|\d{2,4}[A-Za-z]?[\s-]+[A-Za-z]{2,8})\b/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(clean)) !== null) {
    const formatted = normalizeCourseCode(m[1]);
    if (formatted && !matches.includes(formatted)) {
      matches.push(formatted);
    }
  }
  return matches;
}

function fileToBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('READ_FAILED'));
    reader.onload = () => {
      const str = String(reader.result || '');
      const comma = str.indexOf(',');
      resolve(comma >= 0 ? str.slice(comma + 1) : str);
    };
    reader.readAsDataURL(file);
  });
}

function inferMimeType(file: File): string {
  if (file.type) return file.type;
  const lower = file.name.toLowerCase();
  if (lower.endsWith('.pdf')) return 'application/pdf';
  if (lower.endsWith('.png')) return 'image/png';
  if (lower.endsWith('.jpg') || lower.endsWith('.jpeg')) return 'image/jpeg';
  if (lower.endsWith('.webp')) return 'image/webp';
  return '';
}

function mapAiPayloadToResult(payload: Record<string, unknown>): ExtractedCurriculumResult {
  const info = (payload.program_info || {}) as Partial<ExtractedProgramInfo>;
  const rawCategories = Array.isArray(payload.categories)
    ? (payload.categories as Partial<ExtractedCategory>[])
    : [];
  const rawSummary = (payload.summary || null) as Partial<ExtractedPlanSummary> | null;

  const totalCreditsNum = Number(toWesternDigits(String(info.total_credits ?? '')));
  const totalCredits =
    Number.isFinite(totalCreditsNum) && totalCreditsNum > 0 ? Math.round(totalCreditsNum) : null;

  const coursesMap = new Map<string, PlanCourse>();

  for (const cat of rawCategories) {
    const catType = mapCategoryName(String(cat.category_name || ''));
    const catCourses = Array.isArray(cat.courses) ? cat.courses : [];
    for (const c of catCourses) {
      if (!c || typeof c !== 'object') continue;
      const code = normalizeCourseCode(String(c.code || ''));
      const name = String(c.name || '').trim().slice(0, 140);
      if (!code || !name) continue;

      const chNum = Number(toWesternDigits(String(c.credits ?? '3')));
      const ch = Number.isFinite(chNum) && chNum >= 0 && chNum <= 18 ? chNum : 3;
      const prereqs = parsePrerequisiteField(c.prerequisite).filter(
        (pr) => normalizeCodeKey(pr) !== normalizeCodeKey(code)
      );
      const term =
        typeof c.suggested_year_semester === 'string' &&
        c.suggested_year_semester.trim().toLowerCase() !== 'null'
          ? c.suggested_year_semester.trim().slice(0, 80)
          : '';

      const key = normalizeCodeKey(code);
      if (!coursesMap.has(key)) {
        coursesMap.set(key, {
          code,
          name,
          ch,
          cat: catType,
          prereqs,
          status: 'remaining',
          term,
        });
      }
    }
  }

  const courses = recalculateGatewayUnlocks(Array.from(coursesMap.values()));

  const toStringArray = (val: unknown): string[] =>
    Array.isArray(val)
      ? val
          .map((v) => String(v ?? '').trim())
          .filter((v) => v.length > 0 && v.toLowerCase() !== 'null')
      : [];

  const summary: ExtractedPlanSummary | null = rawSummary
    ? {
        duration_and_load:
          typeof rawSummary.duration_and_load === 'string' &&
          rawSummary.duration_and_load.trim().toLowerCase() !== 'null'
            ? rawSummary.duration_and_load.trim()
            : null,
        credits_breakdown: toStringArray(rawSummary.credits_breakdown),
        key_bottleneck_courses: toStringArray(rawSummary.key_bottleneck_courses),
        structural_notes: toStringArray(rawSummary.structural_notes),
      }
    : null;

  const cleanStr = (v: unknown) =>
    typeof v === 'string' && v.trim().toLowerCase() !== 'null' ? v.trim() : '';

  return {
    usedAi: true,
    university: cleanStr(info.university),
    college: cleanStr(info.college),
    major: cleanStr(info.major),
    degreeLevel: mapDegreeLevel(cleanStr(info.degree), totalCredits),
    totalCredits,
    courses,
    summary,
  };
}

export async function extractCurriculumSmart(file: File): Promise<ExtractedCurriculumResult> {
  const mimeType = inferMimeType(file);
  const isMultimodal =
    mimeType === 'application/pdf' ||
    mimeType === 'image/png' ||
    mimeType === 'image/jpeg' ||
    mimeType === 'image/webp';

  // 1. Try server-side Multimodal Gemini extractor first (preserves visual Arabic tables 100%)
  if (isMultimodal) {
    try {
      const base64Data = await fileToBase64(file);
      const res = await fetch('./api/extract-curriculum', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ mimeType, base64Data }),
      });

      if (res.ok) {
        const json = (await res.json()) as { ok?: boolean; data?: Record<string, unknown> };
        if (json?.ok && json.data) {
          const mapped = mapAiPayloadToResult(json.data);
          if (mapped.courses.length > 0) {
            return mapped;
          }
        }
      }
    } catch {
      // Static hosting (e.g. GitHub Pages) has no /api route; fall back cleanly below
    }
  }

  // 2. Client-side fallback for PDF / CSV / TXT (works fully offline & on GitHub Pages)
  if (mimeType.startsWith('image/')) {
    return {
      usedAi: false,
      university: '',
      college: '',
      major: '',
      degreeLevel: 'bachelor',
      totalCredits: null,
      courses: [],
      summary: null,
    };
  }

  const text = await extractCurriculumFileText(file);
  const courses = parseCurriculumText(text);
  return {
    usedAi: false,
    university: '',
    college: '',
    major: '',
    degreeLevel: courses.length > 0 && courses.reduce((s, c) => s + c.ch, 0) <= 60 ? 'master' : 'bachelor',
    totalCredits: courses.length > 0 ? courses.reduce((s, c) => s + c.ch, 0) : null,
    courses,
    summary: null,
  };
}
