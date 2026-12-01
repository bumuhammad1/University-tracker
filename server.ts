import 'dotenv/config';
import express from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI, ThinkingLevel, Type, type Schema } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const MIME_ALIASES: Record<string, string> = {
  'image/jpg': 'image/jpeg',
  'image/pjpeg': 'image/jpeg',
  'image/x-png': 'image/png',
  'application/x-pdf': 'application/pdf',
};

const ALLOWED_MIME_TYPES = new Set([
  'application/pdf',
  'image/png',
  'image/jpeg',
  'image/webp',
  'image/gif',
  'image/heic',
  'image/heif',
]);

const MAX_BASE64_CHARS = 28 * 1024 * 1024; // ~21 MB binary payload

const CURRICULUM_SYSTEM_PROMPT = `أنت محرك دقيق وسريع لاستخراج البيانات الأكاديمية من الخطط الدراسية الجامعية (PDF أو صور).
مهمتك: استخراج بيانات الجامعة، الكلية، التخصص، وجميع المقررات الدراسية بنسبة 100% دون اختصار أو حذف، مع خلاصة مختصرة للخطة.

القواعد الصارمة:
1. تصحيح الرموز المعكوسة: في الجداول العربية قد تظهر رموز المقررات معكوسة (مثل 415 LAWC أو 201 SCMT)؛ أعد ترتيبها دائماً لتكون الرمز الحرفي أولاً ثم الرقم (مثال: LAWC 415).
2. توحيد الأرقام: حوّل جميع الأرقام الهندية (٣٠، ٣، ٧٥) إلى أرقام إنجليزية (30, 3, 75).
3. الشمولية الكاملة: استخرج كل مقرر مذكور في الملف مهما كان عدده، وصنّفه تحت فئته (متطلبات جامعة، متطلبات كلية، تخصص إجباري، تخصص اختياري، تدريب ميداني، اختياري حر).
4. المتطلبات السابقة: استخرج رمز المقرر المتطلب (مثل ACCT 210) أو شرط الساعات (مثل: اجتياز 75 ساعة). إذا لم يوجد متطلب اكتب null.
5. كشف الملاحظات التنظيمية: إذا لاحظت اختلافاً أو شرطاً مهماً (مثل شرط 90 ساعة أو تدريب ميداني)، وثّقه باختصار في structural_notes.`;

const USER_EXTRACT_PROMPT =
  'استخرج كافة بيانات الخطة الدراسية وجميع المقررات الدراسية من الملف المرفق بدقة تامة دون حذف أي مقرر.';

const CURRICULUM_RESPONSE_SCHEMA: Schema = {
  type: Type.OBJECT,
  properties: {
    program_info: {
      type: Type.OBJECT,
      properties: {
        university: { type: Type.STRING, nullable: true },
        college: { type: Type.STRING, nullable: true },
        major: { type: Type.STRING, nullable: true },
        degree: { type: Type.STRING, nullable: true },
        track: { type: Type.STRING, nullable: true },
        total_credits: { type: Type.INTEGER, nullable: true },
      },
      required: ['university', 'college', 'major', 'degree', 'total_credits'],
    },
    categories: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          category_name: { type: Type.STRING },
          required_credits: { type: Type.INTEGER, nullable: true },
          courses: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                code: { type: Type.STRING },
                name: { type: Type.STRING },
                credits: { type: Type.INTEGER },
                prerequisite: { type: Type.STRING, nullable: true },
                suggested_year_semester: { type: Type.STRING, nullable: true },
              },
              required: ['code', 'name', 'credits'],
            },
          },
        },
        required: ['category_name', 'courses'],
      },
    },
    summary: {
      type: Type.OBJECT,
      properties: {
        duration_and_load: { type: Type.STRING, nullable: true },
        credits_breakdown: {
          type: Type.ARRAY,
          items: { type: Type.STRING },
        },
        key_bottleneck_courses: {
          type: Type.ARRAY,
          items: { type: Type.STRING },
        },
        structural_notes: {
          type: Type.ARRAY,
          items: { type: Type.STRING },
        },
      },
    },
  },
  required: ['program_info', 'categories'],
};

function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) return null;
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

function normalizeMimeType(raw: unknown): string {
  if (typeof raw !== 'string') return '';
  const cleaned = raw.trim().toLowerCase().split(';')[0].trim();
  return MIME_ALIASES[cleaned] || cleaned;
}

function countExtractedCourses(payload: unknown): number {
  if (!payload || typeof payload !== 'object') return 0;
  const cats = (payload as { categories?: unknown }).categories;
  if (!Array.isArray(cats)) return 0;
  let total = 0;
  for (const cat of cats) {
    if (cat && typeof cat === 'object' && Array.isArray((cat as { courses?: unknown }).courses)) {
      total += (cat as { courses: unknown[] }).courses.length;
    }
  }
  return total;
}

function parseJsonSafely(rawText: string): Record<string, unknown> {
  const cleaned = rawText
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim();

  try {
    return JSON.parse(cleaned) as Record<string, unknown>;
  } catch {
    const firstBrace = cleaned.indexOf('{');
    const lastBrace = cleaned.lastIndexOf('}');
    if (firstBrace >= 0 && lastBrace > firstBrace) {
      return JSON.parse(cleaned.slice(firstBrace, lastBrace + 1)) as Record<string, unknown>;
    }
    throw new Error('INVALID_JSON_OUTPUT');
  }
}

async function runGeminiExtraction(
  ai: GoogleGenAI,
  parts: Array<{ inlineData: { mimeType: string; data: string } } | { text: string }>,
  model: 'gemini-3.1-flash-lite' | 'gemini-4-hydrogen'
): Promise<Record<string, unknown>> {
  const thinkingLevel = model === 'gemini-3.1-flash-lite' ? ThinkingLevel.MINIMAL : ThinkingLevel.LOW;
  const response = await ai.models.generateContent({
    model,
    contents: { parts },
    config: {
      systemInstruction: CURRICULUM_SYSTEM_PROMPT,
      responseMimeType: 'application/json',
      responseSchema: CURRICULUM_RESPONSE_SCHEMA,
      thinkingConfig: {
        thinkingLevel,
      },
      seed: 42,
    },
  });

  const rawText = (response.text || '').trim();
  if (!rawText) {
    throw new Error('EMPTY_EXTRACTION');
  }
  return parseJsonSafely(rawText);
}

const EXTRACT_RATE_WINDOW_MS = 10 * 60 * 1000; // 10 minutes
const EXTRACT_RATE_MAX_REQUESTS = 20;
const EXTRACT_RATE_MAX_TRACKED_IPS = 2000;
const extractRequestLog = new Map<string, number[]>();

function checkExtractRateLimit(clientKey: string): { allowed: boolean; retryAfterSec: number } {
  const now = Date.now();
  const cutoff = now - EXTRACT_RATE_WINDOW_MS;

  if (extractRequestLog.size > EXTRACT_RATE_MAX_TRACKED_IPS) {
    for (const [key, timestamps] of extractRequestLog) {
      const recent = timestamps.filter((t) => t > cutoff);
      if (recent.length === 0) {
        extractRequestLog.delete(key);
      } else {
        extractRequestLog.set(key, recent);
      }
    }
  }

  const history = (extractRequestLog.get(clientKey) || []).filter((t) => t > cutoff);
  if (history.length >= EXTRACT_RATE_MAX_REQUESTS) {
    const oldest = history[0] || now;
    const retryAfterSec = Math.max(1, Math.ceil((oldest + EXTRACT_RATE_WINDOW_MS - now) / 1000));
    extractRequestLog.set(clientKey, history);
    return { allowed: false, retryAfterSec };
  }

  history.push(now);
  extractRequestLog.set(clientKey, history);
  return { allowed: true, retryAfterSec: 0 };
}

async function startServer() {
  const app = express();
  app.disable('x-powered-by');
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '30mb' }));

  // Return clean JSON error if request payload exceeds body limit
  app.use(
    (
      err: { type?: string; status?: number },
      _req: express.Request,
      res: express.Response,
      next: express.NextFunction
    ) => {
      if (err && (err.type === 'entity.too.large' || err.status === 413)) {
        res.status(413).json({ error: 'FILE_TOO_LARGE' });
        return;
      }
      if (err && err.type === 'entity.parse.failed') {
        res.status(400).json({ error: 'INVALID_FILE_PAYLOAD' });
        return;
      }
      next(err);
    }
  );

  app.post('/api/extract-curriculum', async (req, res) => {
    const clientIp = req.ip || req.socket.remoteAddress || 'unknown';
    const rateCheck = checkExtractRateLimit(clientIp);
    if (!rateCheck.allowed) {
      res.setHeader('Retry-After', String(rateCheck.retryAfterSec));
      res.status(429).json({ error: 'RATE_LIMITED' });
      return;
    }

    const body = req.body as {
      mimeType?: unknown;
      base64Data?: unknown;
      files?: Array<{ mimeType?: unknown; base64Data?: unknown }>;
    };

    const rawItems =
      Array.isArray(body.files) && body.files.length > 0
        ? body.files.slice(0, 8)
        : [{ mimeType: body.mimeType, base64Data: body.base64Data }];

    const validatedParts: Array<{ inlineData: { mimeType: string; data: string } }> = [];
    let totalBase64Chars = 0;

    for (const item of rawItems) {
      const normalizedMime = normalizeMimeType(item?.mimeType);
      if (!normalizedMime || !ALLOWED_MIME_TYPES.has(normalizedMime)) {
        res.status(400).json({ error: 'UNSUPPORTED_FILE_TYPE' });
        return;
      }

      const rawData = item?.base64Data;
      if (typeof rawData !== 'string' || rawData.length < 32) {
        res.status(400).json({ error: 'INVALID_FILE_PAYLOAD' });
        return;
      }

      const cleanBase64 = rawData.replace(/\s+/g, '');
      totalBase64Chars += cleanBase64.length;
      if (totalBase64Chars > MAX_BASE64_CHARS) {
        res.status(413).json({ error: 'FILE_TOO_LARGE' });
        return;
      }
      if (!/^[A-Za-z0-9+/=]+$/.test(cleanBase64)) {
        res.status(400).json({ error: 'INVALID_FILE_PAYLOAD' });
        return;
      }

      validatedParts.push({
        inlineData: {
          mimeType: normalizedMime,
          data: cleanBase64,
        },
      });
    }

    const ai = getGeminiClient();
    if (!ai) {
      res.status(503).json({ error: 'AI_UNAVAILABLE' });
      return;
    }

    const wantsStream =
      typeof req.headers.accept === 'string' && req.headers.accept.includes('application/x-ndjson');

    let heartbeatTimer: ReturnType<typeof setInterval> | null = null;
    if (wantsStream) {
      res.status(200);
      res.setHeader('Content-Type', 'application/x-ndjson; charset=utf-8');
      res.setHeader('Cache-Control', 'no-cache, no-transform');
      res.setHeader('X-Accel-Buffering', 'no');
      res.flushHeaders();
      res.write('{"type":"ping"}\n');
      heartbeatTimer = setInterval(() => {
        if (!res.writableEnded) {
          res.write('{"type":"ping"}\n');
        }
      }, 4000);
    }

    const stopHeartbeat = () => {
      if (heartbeatTimer) {
        clearInterval(heartbeatTimer);
        heartbeatTimer = null;
      }
    };

    const sendError = (status: number, code: string) => {
      stopHeartbeat();
      if (wantsStream) {
        if (!res.writableEnded) {
          res.write(`${JSON.stringify({ type: 'error', status, error: code })}\n`);
          res.end();
        }
      } else {
        res.status(status).json({ error: code });
      }
    };

    try {
      const promptParts: Array<
        { inlineData: { mimeType: string; data: string } } | { text: string }
      > = [...validatedParts, { text: USER_EXTRACT_PROMPT }];

      let parsed: Record<string, unknown> | null = null;
      let primaryErr: unknown = null;

      // Primary: ultra-fast gemini-3.1-flash-lite (MINIMAL thinking + strict responseSchema)
      try {
        const fastResult = await runGeminiExtraction(ai, promptParts, 'gemini-3.1-flash-lite');
        if (countExtractedCourses(fastResult) > 0) {
          parsed = fastResult;
        }
      } catch (err) {
        primaryErr = err;
        console.warn(
          '[extract-curriculum] primary model failed, trying fallback:',
          err instanceof Error ? err.message : String(err)
        );
      }

      // Fallback: gemini-4-hydrogen if primary returned 0 courses or failed with a non-auth/non-quota error
      if (!parsed) {
        const primaryMsg = primaryErr instanceof Error ? primaryErr.message : '';
        if (primaryMsg.includes('API_KEY_INVALID') || primaryMsg.includes('PERMISSION_DENIED')) {
          sendError(503, 'AI_UNAVAILABLE');
          return;
        }
        parsed = await runGeminiExtraction(ai, promptParts, 'gemini-4-hydrogen');
      }

      if (countExtractedCourses(parsed) === 0) {
        sendError(422, 'EMPTY_EXTRACTION');
        return;
      }

      stopHeartbeat();
      if (wantsStream) {
        res.write(`${JSON.stringify({ type: 'result', ok: true, data: parsed })}\n`);
        res.end();
      } else {
        res.json({ ok: true, data: parsed });
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : '';
      console.error('[extract-curriculum] failed:', msg);
      if (msg.includes('429') || msg.includes('RESOURCE_EXHAUSTED')) {
        sendError(429, 'RATE_LIMITED');
        return;
      }
      if (msg.includes('API_KEY_INVALID') || msg.includes('PERMISSION_DENIED')) {
        sendError(503, 'AI_UNAVAILABLE');
        return;
      }
      if (msg === 'EMPTY_EXTRACTION') {
        sendError(422, 'EMPTY_EXTRACTION');
        return;
      }
      sendError(500, 'EXTRACTION_FAILED');
    }
  });

  const isProd = process.env.NODE_ENV === 'production';
  const distDir = path.resolve(__dirname, 'dist');

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else if (fs.existsSync(distDir)) {
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  const port = Number(process.env.PORT) || 3000;
  app.listen(port, '0.0.0.0', () => {
    console.info(`University Tracker running on port ${port}`);
  });
}

void startServer();
