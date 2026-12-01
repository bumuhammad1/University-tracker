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

export type ExtractionErrorCode =
  | 'FILE_TOO_LARGE'
  | 'RATE_LIMITED'
  | 'AI_UNAVAILABLE'
  | 'UNSUPPORTED_FILE_TYPE'
  | 'EMPTY_EXTRACTION'
  | 'EXTRACTION_FAILED'
  | 'NETWORK_ERROR';

export interface ExtractedCurriculumResult {
  usedAi: boolean;
  university: string;
  college: string;
  major: string;
  degreeLevel: DegreeLevel;
  totalCredits: number | null;
  courses: PlanCourse[];
  summary: ExtractedPlanSummary | null;
  errorCode?: ExtractionErrorCode;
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

const MIME_ALIASES: Record<string, string> = {
  'image/jpg': 'image/jpeg',
  'image/pjpeg': 'image/jpeg',
  'image/x-png': 'image/png',
  'application/x-pdf': 'application/pdf',
};

const MAX_UPLOAD_BINARY_BYTES = 18 * 1024 * 1024; // 18 MB binary -> ~24 MB base64
const IMAGE_RECOMPRESS_THRESHOLD_BYTES = 1.4 * 1024 * 1024;
const IMAGE_MAX_DIMENSION_PX = 2200;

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

  // Also capture credit-hour thresholds like "اجتياز الطالب (90 ساعة)" or "75 CH" or "90 credits"
  const creditRe = /(\d{2,3})\s*(?:ساعة|ساعات|ساعه|ch\b|cr\b|credit|credits|crédits)/gi;
  let cm: RegExpExecArray | null;
  while ((cm = creditRe.exec(clean)) !== null) {
    const chVal = Number(cm[1]);
    if (Number.isFinite(chVal) && chVal >= 15 && chVal <= 200) {
      const token = `${chVal}_CH`;
      if (!matches.includes(token)) matches.push(token);
    }
  }

  return matches;
}

function fileToBase64(file: Blob): Promise<string> {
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
  const rawType = (file.type || '').trim().toLowerCase().split(';')[0].trim();
  if (rawType && rawType !== 'application/octet-stream' && rawType !== 'binary/octet-stream') {
    return MIME_ALIASES[rawType] || rawType;
  }

  const lower = file.name.toLowerCase();
  if (lower.endsWith('.pdf')) return 'application/pdf';
  if (lower.endsWith('.png')) return 'image/png';
  if (lower.endsWith('.jpg') || lower.endsWith('.jpeg') || lower.endsWith('.jfif')) {
    return 'image/jpeg';
  }
  if (lower.endsWith('.webp')) return 'image/webp';
  if (lower.endsWith('.gif')) return 'image/gif';
  if (lower.endsWith('.heic')) return 'image/heic';
  if (lower.endsWith('.heif')) return 'image/heif';
  if (lower.endsWith('.bmp')) return 'image/bmp';
  if (lower.endsWith('.avif')) return 'image/avif';
  if (lower.endsWith('.csv')) return 'text/csv';
  if (lower.endsWith('.txt')) return 'text/plain';
  return rawType;
}

function isServerDirectImageMime(mime: string): boolean {
  return (
    mime === 'image/jpeg' ||
    mime === 'image/png' ||
    mime === 'image/webp' ||
    mime === 'image/gif' ||
    mime === 'image/heic' ||
    mime === 'image/heif'
  );
}

/**
 * Normalizes and downscales large or exotic browser-decodable images (e.g. 10MB phone photos,
 * BMP/AVIF/transparent PNGs) to crisp <=2200px JPEG so mobile uploads stay fast and under limits.
 */
async function prepareImageForUpload(
  file: File,
  mimeType: string
): Promise<{ mimeType: string; base64Data: string }> {
  const needsCanvasConversion =
    file.size > IMAGE_RECOMPRESS_THRESHOLD_BYTES ||
    !isServerDirectImageMime(mimeType) ||
    mimeType === 'image/gif';

  if (needsCanvasConversion && typeof document !== 'undefined') {
    try {
      const imgUrl = URL.createObjectURL(file);
      try {
        const img = await new Promise<HTMLImageElement>((resolve, reject) => {
          const el = new Image();
          el.onload = () => resolve(el);
          el.onerror = () => reject(new Error('IMG_DECODE_FAILED'));
          el.src = imgUrl;
        });

        const srcW = img.naturalWidth || img.width;
        const srcH = img.naturalHeight || img.height;
        if (srcW > 0 && srcH > 0) {
          const scale = Math.min(1, IMAGE_MAX_DIMENSION_PX / Math.max(srcW, srcH));
          const targetW = Math.max(1, Math.round(srcW * scale));
          const targetH = Math.max(1, Math.round(srcH * scale));
          const canvas = document.createElement('canvas');
          canvas.width = targetW;
          canvas.height = targetH;
          const ctx = canvas.getContext('2d');
          if (ctx) {
            ctx.fillStyle = '#FFFFFF';
            ctx.fillRect(0, 0, targetW, targetH);
            ctx.drawImage(img, 0, 0, targetW, targetH);
            const dataUrl = canvas.toDataURL('image/jpeg', 0.88);
            const comma = dataUrl.indexOf(',');
            const base64Data = comma >= 0 ? dataUrl.slice(comma + 1) : dataUrl;
            if (base64Data.length > 64) {
              return { mimeType: 'image/jpeg', base64Data };
            }
          }
        }
      } finally {
        URL.revokeObjectURL(imgUrl);
      }
    } catch {
      // Fallback to raw bytes (e.g., HEIC on desktop browsers where canvas can't decode but Gemini can)
    }
  }

  const base64Data = await fileToBase64(file);
  return { mimeType, base64Data };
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

function normalizeServerErrorCode(raw: unknown, httpStatus?: number): ExtractionErrorCode {
  if (
    raw === 'FILE_TOO_LARGE' ||
    raw === 'RATE_LIMITED' ||
    raw === 'AI_UNAVAILABLE' ||
    raw === 'UNSUPPORTED_FILE_TYPE' ||
    raw === 'EMPTY_EXTRACTION' ||
    raw === 'EXTRACTION_FAILED' ||
    raw === 'NETWORK_ERROR'
  ) {
    return raw;
  }
  if (httpStatus === 413) return 'FILE_TOO_LARGE';
  if (httpStatus === 429) return 'RATE_LIMITED';
  if (httpStatus === 503) return 'AI_UNAVAILABLE';
  if (httpStatus === 400) return 'UNSUPPORTED_FILE_TYPE';
  if (httpStatus === 422) return 'EMPTY_EXTRACTION';
  return 'EXTRACTION_FAILED';
}

async function parseApiExtractionResponse(
  res: Response
): Promise<{ ok: boolean; data?: Record<string, unknown>; errorCode?: ExtractionErrorCode }> {
  const contentType = (res.headers.get('content-type') || '').toLowerCase();

  // NDJSON keep-alive stream (prevents reverse-proxy idle timeouts on large multi-page PDFs)
  if (res.ok && contentType.includes('application/x-ndjson')) {
    const rawBody = await res.text();
    const lines = rawBody
      .split('\n')
      .map((l) => l.trim())
      .filter(Boolean);

    for (let i = lines.length - 1; i >= 0; i--) {
      try {
        const evt = JSON.parse(lines[i]) as {
          type?: string;
          ok?: boolean;
          data?: Record<string, unknown>;
          error?: string;
          status?: number;
        };
        if (evt.type === 'result' && evt.ok && evt.data) {
          return { ok: true, data: evt.data };
        }
        if (evt.type === 'error') {
          return { ok: false, errorCode: normalizeServerErrorCode(evt.error, evt.status) };
        }
      } catch {
        // Ignore malformed/partial heartbeat line
      }
    }
    return { ok: false, errorCode: 'EXTRACTION_FAILED' };
  }

  if (res.ok) {
    try {
      const json = (await res.json()) as {
        ok?: boolean;
        data?: Record<string, unknown>;
        error?: string;
      };
      if (json?.ok && json.data) {
        return { ok: true, data: json.data };
      }
      return { ok: false, errorCode: normalizeServerErrorCode(json?.error, res.status) };
    } catch {
      return { ok: false, errorCode: 'EXTRACTION_FAILED' };
    }
  }

  let serverErr: unknown;
  try {
    const errJson = (await res.json()) as { error?: unknown };
    serverErr = errJson?.error;
  } catch {
    serverErr = undefined;
  }
  return { ok: false, errorCode: normalizeServerErrorCode(serverErr, res.status) };
}

function getApiEndpoints(): string[] {
  const endpoints: string[] = [];
  try {
    const rel = new URL('./api/extract-curriculum', document.baseURI).toString();
    endpoints.push(rel);
  } catch {
    endpoints.push('./api/extract-curriculum');
  }
  if (!endpoints.some((u) => u.endsWith('/api/extract-curriculum') && new URL(u, window.location.origin).pathname === '/api/extract-curriculum')) {
    endpoints.push('/api/extract-curriculum');
  }
  return endpoints;
}

export async function extractCurriculumSmart(
  input: File | File[]
): Promise<ExtractedCurriculumResult> {
  const files = (Array.isArray(input) ? input : [input]).filter(Boolean).slice(0, 8);
  if (files.length === 0) {
    return {
      usedAi: false,
      university: '',
      college: '',
      major: '',
      degreeLevel: 'bachelor',
      totalCredits: null,
      courses: [],
      summary: null,
      errorCode: 'EMPTY_EXTRACTION',
    };
  }

  const typedFiles = files.map((file) => ({
    file,
    mimeType: inferMimeType(file),
  }));

  const isMultimodal = typedFiles.every(
    ({ mimeType }) => mimeType === 'application/pdf' || mimeType.startsWith('image/')
  );

  let serverErrorCode: ExtractionErrorCode | undefined;

  // 1. Try server-side Multimodal Gemini extractor first (preserves visual Arabic tables & scanned PDFs 100%)
  if (isMultimodal) {
    const payloadItems: Array<{ mimeType: string; base64Data: string }> = [];
    let totalEstimatedBytes = 0;

    for (const { file, mimeType } of typedFiles) {
      if (mimeType.startsWith('image/')) {
        const prepared = await prepareImageForUpload(file, mimeType);
        totalEstimatedBytes += Math.ceil((prepared.base64Data.length * 3) / 4);
        payloadItems.push(prepared);
      } else {
        if (file.size > MAX_UPLOAD_BINARY_BYTES) {
          serverErrorCode = 'FILE_TOO_LARGE';
          break;
        }
        const base64Data = await fileToBase64(file);
        totalEstimatedBytes += file.size;
        payloadItems.push({ mimeType, base64Data });
      }
    }

    if (!serverErrorCode && totalEstimatedBytes > MAX_UPLOAD_BINARY_BYTES) {
      serverErrorCode = 'FILE_TOO_LARGE';
    }

    if (!serverErrorCode && payloadItems.length > 0) {
      const requestBody =
        payloadItems.length === 1
          ? JSON.stringify({
              mimeType: payloadItems[0].mimeType,
              base64Data: payloadItems[0].base64Data,
            })
          : JSON.stringify({ files: payloadItems });

      for (const endpoint of getApiEndpoints()) {
        try {
          const res = await fetch(endpoint, {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              Accept: 'application/x-ndjson, application/json',
            },
            body: requestBody,
          });

          if (res.status === 404 || res.status === 405) {
            serverErrorCode = 'AI_UNAVAILABLE';
            continue;
          }

          const parsedRes = await parseApiExtractionResponse(res);
          if (parsedRes.ok && parsedRes.data) {
            const mapped = mapAiPayloadToResult(parsedRes.data);
            if (mapped.courses.length > 0) {
              return mapped;
            }
            serverErrorCode = 'EMPTY_EXTRACTION';
          } else {
            serverErrorCode = parsedRes.errorCode || 'EXTRACTION_FAILED';
          }
          break;
        } catch {
          serverErrorCode = 'NETWORK_ERROR';
        }
      }
    }
  }

  // 2. Client-side fallback for text-based PDF / CSV / TXT (works offline & on static hosting)
  const hasOnlyImages = typedFiles.every(({ mimeType }) => mimeType.startsWith('image/'));
  if (hasOnlyImages) {
    return {
      usedAi: false,
      university: '',
      college: '',
      major: '',
      degreeLevel: 'bachelor',
      totalCredits: null,
      courses: [],
      summary: null,
      errorCode: serverErrorCode || 'EMPTY_EXTRACTION',
    };
  }

  try {
    const mergedTextParts: string[] = [];
    for (const { file, mimeType } of typedFiles) {
      if (mimeType.startsWith('image/')) continue;
      const text = await extractCurriculumFileText(file);
      if (text.trim()) mergedTextParts.push(text);
    }
    const courses = parseCurriculumText(mergedTextParts.join('\n'));
    if (courses.length > 0) {
      return {
        usedAi: false,
        university: '',
        college: '',
        major: '',
        degreeLevel: courses.reduce((s, c) => s + c.ch, 0) <= 60 ? 'master' : 'bachelor',
        totalCredits: courses.reduce((s, c) => s + c.ch, 0),
        courses,
        summary: null,
      };
    }
  } catch {
    // Fall through with serverErrorCode if available
  }

  return {
    usedAi: false,
    university: '',
    college: '',
    major: '',
    degreeLevel: 'bachelor',
    totalCredits: null,
    courses: [],
    summary: null,
    errorCode: serverErrorCode || 'EMPTY_EXTRACTION',
  };
}
