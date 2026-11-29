export interface KnownUniversity {
  domain: string;
  aliases: string[];
}

// Curated directory of Arab, Gulf, and major global universities (Arabic / English / French)
const KNOWN_UNIVERSITIES: KnownUniversity[] = [
  // Qatar
  { domain: 'lu.edu.qa', aliases: ['lusail', 'lusail university', 'جامعة لوسيل', 'لوسيل'] },
  { domain: 'qu.edu.qa', aliases: ['qatar university', 'جامعة قطر', 'universite du qatar'] },
  { domain: 'hbku.edu.qa', aliases: ['hbku', 'hamad bin khalifa', 'جامعة حمد بن خليفة', 'حمد بن خليفة'] },
  { domain: 'udst.edu.qa', aliases: ['udst', 'university of doha for science', 'جامعة الدوحة للعلوم والتكنولوجيا', 'الدوحة للعلوم'] },
  { domain: 'dohainstitute.edu.qa', aliases: ['doha institute', 'معهد الدوحة للدراسات العليا', 'معهد الدوحة'] },
  { domain: 'ccq.edu.qa', aliases: ['ccq', 'community college of qatar', 'كلية المجتمع في قطر', 'كلية المجتمع'] },
  { domain: 'qatar.georgetown.edu', aliases: ['georgetown qatar', 'جورجتاون قطر'] },
  { domain: 'qatar.cmu.edu', aliases: ['carnegie mellon qatar', 'كارنيجي ميلون قطر'] },
  { domain: 'qatar.northwestern.edu', aliases: ['northwestern qatar', 'نورثويسترن قطر'] },
  { domain: 'qatar.tamu.edu', aliases: ['texas a&m qatar', 'تكساس اي اند ام قطر'] },
  { domain: 'qatar-weill.cornell.edu', aliases: ['weill cornell qatar', 'وايل كورنيل قطر'] },
  { domain: 'oryx.edu.qa', aliases: ['oryx universal college', 'كلية أوريكس', 'اوريكس'] },

  // Saudi Arabia
  { domain: 'ksu.edu.sa', aliases: ['king saud', 'جامعة الملك سعود', 'الملك سعود'] },
  { domain: 'kfupm.edu.sa', aliases: ['kfupm', 'king fahd university', 'جامعة الملك فهد', 'البترول والمعادن'] },
  { domain: 'kau.edu.sa', aliases: ['king abdulaziz', 'جامعة الملك عبدالعزيز', 'جامعة الملك عبد العزيز', 'الملك عبدالعزيز'] },
  { domain: 'kaust.edu.sa', aliases: ['kaust', 'جامعة الملك عبدالله للعلوم', 'كاوست'] },
  { domain: 'imamu.edu.sa', aliases: ['imam mohammad ibn saud', 'جامعة الإمام محمد بن سعود', 'جامعة الامام'] },
  { domain: 'pnu.edu.sa', aliases: ['princess nourah', 'جامعة الأميرة نورة', 'الاميرة نورة'] },
  { domain: 'uqu.edu.sa', aliases: ['umm al-qura', 'umm al qura', 'جامعة أم القرى', 'ام القرى'] },
  { domain: 'iau.edu.sa', aliases: ['imam abdulrahman', 'جامعة الإمام عبدالرحمن بن فيصل'] },
  { domain: 'kfu.edu.sa', aliases: ['king faisal university', 'جامعة الملك فيصل', 'الملك فيصل'] },
  { domain: 'kku.edu.sa', aliases: ['king khalid university', 'جامعة الملك خالد', 'الملك خالد'] },
  { domain: 'qu.edu.sa', aliases: ['qassim university', 'جامعة القصيم', 'القصيم'] },
  { domain: 'taibahu.edu.sa', aliases: ['taibah university', 'جامعة طيبة', 'طيبة'] },
  { domain: 'tu.edu.sa', aliases: ['taif university', 'جامعة الطائف', 'الطائف'] },
  { domain: 'psu.edu.sa', aliases: ['prince sultan university', 'جامعة الأمير سلطان', 'الامير سلطان'] },
  { domain: 'alfaisal.edu', aliases: ['alfaisal university', 'جامعة الفيصل', 'الفيصل'] },
  { domain: 'seu.edu.sa', aliases: ['saudi electronic university', 'الجامعة السعودية الإلكترونية', 'السعودية الالكترونية'] },

  // UAE
  { domain: 'uaeu.ac.ae', aliases: ['uaeu', 'united arab emirates university', 'جامعة الإمارات', 'جامعة الامارات'] },
  { domain: 'ku.ac.ae', aliases: ['khalifa university', 'جامعة خليفة'] },
  { domain: 'aus.edu', aliases: ['american university of sharjah', 'الجامعة الأمريكية في الشارقة', 'الامريكية بالشارقة'] },
  { domain: 'sharjah.ac.ae', aliases: ['university of sharjah', 'جامعة الشارقة'] },
  { domain: 'zu.ac.ae', aliases: ['zayed university', 'جامعة زايد'] },
  { domain: 'nyuad.nyu.edu', aliases: ['nyu abu dhabi', 'نيويورك أبوظبي'] },
  { domain: 'adu.ac.ae', aliases: ['abu dhabi university', 'جامعة أبوظبي', 'جامعة ابوظبي'] },
  { domain: 'ud.ac.ae', aliases: ['university of dubai', 'جامعة دبي'] },

  // Kuwait, Bahrain, Oman
  { domain: 'ku.edu.kw', aliases: ['kuwait university', 'جامعة الكويت'] },
  { domain: 'aum.edu.kw', aliases: ['aum kuwait', 'american university of the middle east', 'الجامعة الأمريكية في الشرق الأوسط'] },
  { domain: 'gust.edu.kw', aliases: ['gust', 'gulf university for science', 'جامعة الخليج للعلوم والتكنولوجيا'] },
  { domain: 'auk.edu.kw', aliases: ['american university of kuwait', 'الجامعة الأمريكية في الكويت'] },
  { domain: 'uob.edu.bh', aliases: ['university of bahrain', 'جامعة البحرين'] },
  { domain: 'agu.edu.bh', aliases: ['arabian gulf university', 'جامعة الخليج العربي'] },
  { domain: 'squ.edu.om', aliases: ['sultan qaboos university', 'جامعة السلطان قابوس', 'السلطان قابوس'] },

  // Jordan, Egypt, Lebanon, North Africa
  { domain: 'ju.edu.jo', aliases: ['university of jordan', 'الجامعة الأردنية', 'الجامعة الاردنية'] },
  { domain: 'just.edu.jo', aliases: ['jordan university of science', 'جامعة العلوم والتكنولوجيا الأردنية'] },
  { domain: 'yu.edu.jo', aliases: ['yarmouk university', 'جامعة اليرموك'] },
  { domain: 'psut.edu.jo', aliases: ['princess sumaya', 'جامعة الأميرة سمية'] },
  { domain: 'cu.edu.eg', aliases: ['cairo university', 'جامعة القاهرة'] },
  { domain: 'aucegypt.edu', aliases: ['auc', 'american university in cairo', 'الجامعة الأمريكية بالقاهرة'] },
  { domain: 'asu.edu.eg', aliases: ['ain shams', 'جامعة عين شمس'] },
  { domain: 'alexu.edu.eg', aliases: ['alexandria university', 'جامعة الإسكندرية', 'جامعة الاسكندرية'] },
  { domain: 'guc.edu.eg', aliases: ['german university in cairo', 'الجامعة الألمانية بالقاهرة'] },
  { domain: 'aub.edu.lb', aliases: ['american university of beirut', 'الجامعة الأمريكية في بيروت'] },
  { domain: 'lau.edu.lb', aliases: ['lebanese american university', 'الجامعة اللبنانية الأمريكية'] },
  { domain: 'um5.ac.ma', aliases: ['mohammed v university', 'جامعة محمد الخامس', 'université mohammed v'] },
  { domain: 'aui.ma', aliases: ['al akhawayn', 'جامعة الأخوين'] },

  // Global & Francophone Universities
  { domain: 'harvard.edu', aliases: ['harvard', 'هارفرد', 'هارفارد'] },
  { domain: 'mit.edu', aliases: ['mit', 'massachusetts institute of technology', 'معهد ماساتشوستس'] },
  { domain: 'stanford.edu', aliases: ['stanford', 'ستانفورد'] },
  { domain: 'ox.ac.uk', aliases: ['oxford', 'university of oxford', 'جامعة أكسفورد', 'اكسفورد'] },
  { domain: 'cam.ac.uk', aliases: ['cambridge', 'university of cambridge', 'جامعة كامبريدج', 'كامبريدج'] },
  { domain: 'imperial.ac.uk', aliases: ['imperial college', 'امبريال كوليدج'] },
  { domain: 'ucl.ac.uk', aliases: ['ucl', 'university college london'] },
  { domain: 'lse.ac.uk', aliases: ['lse', 'london school of economics'] },
  { domain: 'ed.ac.uk', aliases: ['university of edinburgh', 'جامعة إدنبرة'] },
  { domain: 'manchester.ac.uk', aliases: ['university of manchester', 'جامعة مانشستر'] },
  { domain: 'berkeley.edu', aliases: ['uc berkeley', 'university of california berkeley', 'بيركلي'] },
  { domain: 'columbia.edu', aliases: ['columbia university', 'جامعة كولومبيا'] },
  { domain: 'yale.edu', aliases: ['yale', 'جامعة ييل'] },
  { domain: 'princeton.edu', aliases: ['princeton', 'برينستون'] },
  { domain: 'nyu.edu', aliases: ['new york university', 'nyu', 'جامعة نيويورك'] },
  { domain: 'utoronto.ca', aliases: ['university of toronto', 'جامعة تورنتو'] },
  { domain: 'mcgill.ca', aliases: ['mcgill', 'جامعة ماكجيل'] },
  { domain: 'ubc.ca', aliases: ['university of british columbia', 'ubc'] },
  { domain: 'sorbonne-universite.fr', aliases: ['sorbonne', 'السوربون', 'جامعة السوربون', 'sorbonne université'] },
  { domain: 'u-paris.fr', aliases: ['université de paris', 'universite paris cite', 'جامعة باريس'] },
  { domain: 'sciencespo.fr', aliases: ['sciences po', 'ساينس بو'] },
  { domain: 'polytechnique.edu', aliases: ['école polytechnique', 'ecole polytechnique'] },
  { domain: 'ethz.ch', aliases: ['eth zurich', 'eth zürich'] },
  { domain: 'epfl.ch', aliases: ['epfl'] },
  { domain: 'tum.de', aliases: ['technical university of munich', 'tum'] },
  { domain: 'nus.edu.sg', aliases: ['national university of singapore', 'nus'] },
  { domain: 'u-tokyo.ac.jp', aliases: ['university of tokyo', 'جامعة طوكيو'] },
  { domain: 'unimelb.edu.au', aliases: ['university of melbourne', 'جامعة ملبورن'] },
];

function normalizeText(raw: string): string {
  return raw
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[\u064B-\u065F\u0670]/g, '')
    .replace(/[أإآ]/g, 'ا')
    .replace(/ة/g, 'ه')
    .replace(/ى/g, 'ي')
    .replace(/[^\p{L}\p{N}.&\s-]/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function cleanDomainInput(raw: string): string {
  const trimmed = raw.trim().toLowerCase();
  if (!trimmed) return '';
  try {
    const withProtocol = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
    const url = new URL(withProtocol);
    const host = url.hostname.replace(/^www\./, '');
    if (!/^[a-z0-9.-]+\.[a-z]{2,}$/.test(host)) return '';
    return host;
  } catch {
    return '';
  }
}

export function isSafeLogoUrl(url?: string): boolean {
  if (!url || typeof url !== 'string') return false;
  const trimmed = url.trim();
  if (!trimmed || trimmed.length > 15000) return false;
  if (/^https:\/\/[^\s<>"']+$/i.test(trimmed)) return true;
  if (/^data:image\/(png|jpeg|jpg|webp);base64,[A-Za-z0-9+/=]+$/i.test(trimmed)) return true;
  return false;
}

export function getFaviconLogoUrl(domain: string): string {
  const clean = cleanDomainInput(domain);
  if (!clean) return '';
  return `https://t2.gstatic.com/faviconV2?client=SOCIAL&type=FAVICON&fallback_opts=TYPE,SIZE,URL&url=${encodeURIComponent(`https://${clean}`)}&size=128`;
}

export function upgradeLegacyLogoUrl(
  logoUrl?: string,
  domain?: string,
  universityName?: string
): string {
  const trimmed = (logoUrl || '').trim();
  // Upgrade legacy google.com/s2/favicons URLs that return 404 for many .edu domains
  if (trimmed.includes('google.com/s2/favicons')) {
    try {
      const parsed = new URL(trimmed);
      const d = cleanDomainInput(parsed.searchParams.get('domain') || domain || '');
      if (d) return getFaviconLogoUrl(d);
    } catch {
      // fall through
    }
  }
  if (isSafeLogoUrl(trimmed)) return trimmed;
  const fallbackDomain =
    cleanDomainInput(domain || '') || findKnownUniversityDomain(universityName || '');
  return fallbackDomain ? getFaviconLogoUrl(fallbackDomain) : '';
}

export function getLogoCandidateUrls(
  logoUrl?: string,
  domain?: string,
  universityName?: string
): string[] {
  const candidates: string[] = [];
  const pushUnique = (u: string) => {
    if (u && isSafeLogoUrl(u) && !candidates.includes(u)) {
      candidates.push(u);
    }
  };

  const upgraded = upgradeLegacyLogoUrl(logoUrl, domain, universityName);
  pushUnique(upgraded);

  const cleanDomain =
    cleanDomainInput(domain || '') || findKnownUniversityDomain(universityName || '');
  if (cleanDomain) {
    pushUnique(getFaviconLogoUrl(cleanDomain));
    pushUnique(
      `https://t3.gstatic.com/faviconV2?client=SOCIAL&type=FAVICON&fallback_opts=TYPE,SIZE,URL&url=${encodeURIComponent(`https://${cleanDomain}`)}&size=128`
    );
    pushUnique(`https://icons.duckduckgo.com/ip3/${encodeURIComponent(cleanDomain)}.ico`);
  }

  return candidates;
}

export function findKnownUniversityDomain(universityName: string): string {
  const normalized = normalizeText(universityName);
  if (!normalized || normalized.length < 2) return '';

  // Direct domain typed in the university name field (e.g., "lu.edu.qa")
  if (normalized.includes('.') && !normalized.includes(' ')) {
    const direct = cleanDomainInput(normalized);
    if (direct) return direct;
  }

  for (const uni of KNOWN_UNIVERSITIES) {
    for (const alias of uni.aliases) {
      const normAlias = normalizeText(alias);
      if (normalized === normAlias || normalized.includes(normAlias)) {
        return uni.domain;
      }
    }
  }
  return '';
}

async function queryWikidataOfficialDomain(
  query: string,
  wikiLang: 'ar' | 'en' | 'fr'
): Promise<string> {
  const searchUrl =
    'https://www.wikidata.org/w/api.php?' +
    new URLSearchParams({
      action: 'wbsearchentities',
      search: query,
      language: wikiLang,
      limit: '4',
      format: 'json',
      origin: '*',
    }).toString();

  const res = await fetch(searchUrl);
  if (!res.ok) return '';
  const data = (await res.json()) as {
    search?: { id?: string; description?: string }[];
  };
  const items = data.search || [];
  if (items.length === 0) return '';

  const ids = items.map((x) => x.id).filter(Boolean) as string[];
  if (ids.length === 0) return '';

  const entUrl =
    'https://www.wikidata.org/w/api.php?' +
    new URLSearchParams({
      action: 'wbgetentities',
      ids: ids.join('|'),
      props: 'claims',
      format: 'json',
      origin: '*',
    }).toString();

  const entRes = await fetch(entUrl);
  if (!entRes.ok) return '';
  const entData = (await entRes.json()) as {
    entities?: Record<
      string,
      {
        claims?: {
          P856?: { mainsnak?: { datavalue?: { value?: string } } }[];
        };
      }
    >;
  };

  for (const id of ids) {
    const site = entData.entities?.[id]?.claims?.P856?.[0]?.mainsnak?.datavalue?.value;
    if (site) {
      const domain = cleanDomainInput(site);
      if (domain) return domain;
    }
  }
  return '';
}

async function queryWikipediaThumbnail(query: string, wikiLang: 'ar' | 'en'): Promise<string> {
  const endpoint =
    `https://${wikiLang}.wikipedia.org/w/api.php?` +
    new URLSearchParams({
      action: 'query',
      generator: 'search',
      gsrsearch: query,
      gsrlimit: '3',
      prop: 'pageimages',
      pithumbsize: '200',
      format: 'json',
      origin: '*',
    }).toString();

  const res = await fetch(endpoint);
  if (!res.ok) return '';
  const data = (await res.json()) as {
    query?: { pages?: Record<string, { index?: number; thumbnail?: { source?: string } }> };
  };
  const pages = Object.values(data.query?.pages || {}).sort(
    (a, b) => (a.index ?? 99) - (b.index ?? 99)
  );
  for (const page of pages) {
    const src = page.thumbnail?.source;
    if (src && isSafeLogoUrl(src)) return src;
  }
  return '';
}

export async function resolveUniversityLogo(
  universityName: string,
  customDomain?: string
): Promise<{ logoUrl: string; domain: string } | null> {
  const explicitDomain = cleanDomainInput(customDomain || '');
  if (explicitDomain) {
    return { logoUrl: getFaviconLogoUrl(explicitDomain), domain: explicitDomain };
  }

  const knownDomain = findKnownUniversityDomain(universityName);
  if (knownDomain) {
    return { logoUrl: getFaviconLogoUrl(knownDomain), domain: knownDomain };
  }

  const q = universityName.trim();
  if (q.length < 3) return null;

  const isArabic = /[\u0600-\u06FF]/.test(q);
  try {
    // 1. Query Wikidata for the university's official website domain (P856)
    const wdDomain =
      (await queryWikidataOfficialDomain(q, isArabic ? 'ar' : 'en')) ||
      (await queryWikidataOfficialDomain(q, isArabic ? 'en' : 'fr'));
    if (wdDomain) {
      return { logoUrl: getFaviconLogoUrl(wdDomain), domain: wdDomain };
    }

    // 2. Fallback to Wikipedia thumbnail
    const primary = await queryWikipediaThumbnail(q, isArabic ? 'ar' : 'en');
    if (primary) return { logoUrl: primary, domain: '' };
    const secondary = await queryWikipediaThumbnail(q, isArabic ? 'en' : 'ar');
    if (secondary) return { logoUrl: secondary, domain: '' };
  } catch {
    // Network unavailable or blocked; gracefully fall back
  }
  return null;
}

export async function resizeLogoFileToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Failed to read image'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Invalid image file'));
      img.onload = () => {
        const size = 96;
        const canvas = document.createElement('canvas');
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Canvas unsupported'));
          return;
        }
        ctx.clearRect(0, 0, size, size);
        const scale = Math.min(size / img.width, size / img.height);
        const w = Math.round(img.width * scale);
        const h = Math.round(img.height * scale);
        ctx.drawImage(img, Math.round((size - w) / 2), Math.round((size - h) / 2), w, h);

        let dataUrl = canvas.toDataURL('image/webp', 0.8);
        if (!dataUrl.startsWith('data:image/webp') || dataUrl.length > 14000) {
          dataUrl = canvas.toDataURL('image/png');
        }
        if (dataUrl.length > 14000) {
          dataUrl = canvas.toDataURL('image/jpeg', 0.72);
        }
        resolve(dataUrl);
      };
      img.src = String(reader.result || '');
    };
    reader.readAsDataURL(file);
  });
}
