import 'dotenv/config';
import express from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI, ThinkingLevel } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const ALLOWED_MIME_TYPES = new Set([
  'application/pdf',
  'image/png',
  'image/jpeg',
  'image/webp',
]);

const MAX_BASE64_CHARS = 22 * 1024 * 1024; // ~16 MB binary payload

const CURRICULUM_SYSTEM_PROMPT = `أنت محرك دقيق لاستخراج البيانات الأكاديمية من الخطط الدراسية الجامعية (PDF أو صور). مهمتك: استخراج بيانات الجامعة، الكلية، التخصص، جميع المقررات الدراسية بنسبة 100% دون اختصار أو حذف، ثم إنشاء خلاصة تحليلية للخطة.

القواعد الصارمة للتنفيذ:
1. صيغة المخرجات: أرجع النتيجة بصيغة JSON صالحة فقط (Valid JSON) بدون أي نص إضافي قبلها أو بعدها، وبدون علامات \`\`\`json.
2. تصحيح الرموز المعكوسة: في الجداول العربية قد تظهر رموز المقررات معكوسة (مثل 415 LAWC أو 201 SCMT)؛ أعد ترتيبها دائماً لتكون الرمز الحرفي أولاً ثم الرقم (مثال: LAWC 415).
3. توحيد الأرقام: حوّل جميع الأرقام الهندية (٣٠، ٣، ٧٥) إلى أرقام إنجليزية (30, 3, 75).
4. الشمولية الكاملة: استخرج كل مقرر مذكور في الملف مهما كان عدده، وصنّفه بدقة تحت فئته (متطلبات جامعة، متطلبات كلية، تخصص إجباري، تخصص اختياري، تدريب ميداني، اختياري حر، أو مقررات إضافية في الخطة الاسترشادية).
5. المتطلبات السابقة: إذا لم يوجد متطلب سابق اكتب null.
6. كشف الملاحظات التنظيمية: إذا لاحظت اختلافاً داخل الملف (مثل وجود جدول توزيع فصلي لتخصص آخر غير المذكور في الصفحة الأولى، أو تكرار مقرر على فصلين مثل رسالة الماجستير)، وثّق ذلك بوضوح في حقل الملاحظات داخل الخلاصة.
7. الالتزام بالهيكل التالي حصراً:
{
  "program_info": {
    "university": "اسم الجامعة",
    "college": "اسم الكلية",
    "major": "اسم التخصص",
    "degree": "الدرجة العلمية (بكالوريوس / ماجستير / دبلوم)",
    "track": "المسار أو اللغة إن وجد، وإلا null",
    "total_credits": 120
  },
  "categories": [
    {
      "category_name": "اسم الفئة (مثل: متطلبات التخصص الإجبارية)",
      "required_credits": 30,
      "courses": [
        {
          "code": "SCMT 201",
          "name": "مبادئ إدارة سلاسل الإمداد",
          "credits": 3,
          "prerequisite": "LAWC 315 أو null",
          "suggested_year_semester": "السنة الثانية - الفصل الأول أو null"
        }
      ]
    }
  ],
  "summary": {
    "duration_and_load": "وصف مختصر للمدة والعبء الفصلي (مثال: 4 سنوات / 8 فصول بواقع 15 ساعة للفصل)",
    "credits_breakdown": [
      "30 ساعة متطلبات جامعة",
      "45 ساعة متطلبات كلية"
    ],
    "key_bottleneck_courses": [
      "المقررات التي تفتح أكبر عدد من المواد اللاحقة أو شروط التدريب والرسالة"
    ],
    "structural_notes": [
      "أي تنبيهات تنظيمية أو ملاحظات مهمة اكتشفتها في الملف"
    ]
  }
}`;

const USER_EXTRACT_PROMPT =
  'استخرج كافة بيانات الخطة الدراسية والمقررات والملخص من الملف المرفق وفق الهيكل المحدد بدقة تامة.';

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

const EXTRACT_RATE_WINDOW_MS = 10 * 60 * 1000; // 10 minutes
const EXTRACT_RATE_MAX_REQUESTS = 10;
const EXTRACT_RATE_MAX_TRACKED_IPS = 2000;
const extractRequestLog = new Map<string, number[]>();

function checkExtractRateLimit(clientKey: string): { allowed: boolean; retryAfterSec: number } {
  const now = Date.now();
  const cutoff = now - EXTRACT_RATE_WINDOW_MS;

  // Periodic pruning when map grows large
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
  app.use(express.json({ limit: '24mb' }));

  app.post('/api/extract-curriculum', async (req, res) => {
    const clientIp = req.ip || req.socket.remoteAddress || 'unknown';
    const rateCheck = checkExtractRateLimit(clientIp);
    if (!rateCheck.allowed) {
      res.setHeader('Retry-After', String(rateCheck.retryAfterSec));
      res.status(429).json({ error: 'RATE_LIMITED' });
      return;
    }

    try {
      const { mimeType, base64Data } = req.body as {
        mimeType?: unknown;
        base64Data?: unknown;
      };

      if (typeof mimeType !== 'string' || !ALLOWED_MIME_TYPES.has(mimeType)) {
        res.status(400).json({ error: 'UNSUPPORTED_FILE_TYPE' });
        return;
      }

      if (
        typeof base64Data !== 'string' ||
        base64Data.length < 32 ||
        base64Data.length > MAX_BASE64_CHARS ||
        !/^[A-Za-z0-9+/=\s]+$/.test(base64Data)
      ) {
        res.status(400).json({ error: 'INVALID_FILE_PAYLOAD' });
        return;
      }

      const ai = getGeminiClient();
      if (!ai) {
        res.status(503).json({ error: 'AI_UNAVAILABLE' });
        return;
      }

      const cleanBase64 = base64Data.replace(/\s+/g, '');
      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: {
          parts: [
            {
              inlineData: {
                mimeType,
                data: cleanBase64,
              },
            },
            {
              text: USER_EXTRACT_PROMPT,
            },
          ],
        },
        config: {
          systemInstruction: CURRICULUM_SYSTEM_PROMPT,
          responseMimeType: 'application/json',
          thinkingConfig: {
            thinkingLevel: ThinkingLevel.LOW,
          },
          seed: 42,
        },
      });

      const rawText = (response.text || '').trim();
      if (!rawText) {
        res.status(502).json({ error: 'EMPTY_EXTRACTION' });
        return;
      }

      const cleanedJson = rawText
        .replace(/^```(?:json)?\s*/i, '')
        .replace(/\s*```$/i, '')
        .trim();

      const parsed = JSON.parse(cleanedJson);
      res.json({ ok: true, data: parsed });
    } catch (err) {
      const msg = err instanceof Error ? err.message : '';
      if (msg.includes('429') || msg.includes('RESOURCE_EXHAUSTED')) {
        res.status(429).json({ error: 'RATE_LIMITED' });
        return;
      }
      if (msg.includes('API_KEY_INVALID') || msg.includes('PERMISSION_DENIED')) {
        res.status(503).json({ error: 'AI_UNAVAILABLE' });
        return;
      }
      res.status(500).json({ error: 'EXTRACTION_FAILED' });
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
