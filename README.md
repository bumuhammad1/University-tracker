# متتبع الجامعة | University Tracker

منصة جامعية شاملة تناسب **جميع الجامعات والتخصصات** لمتابعة المعدل التراكمي والفصلي (أنظمة 4.00 / 4.00 بالـ Minus / 5.00)، محاكاة الدرجات والاختبار النهائي، إدارة خريطة التخصص، مراقبة الحضور والغياب، وتخطيط الفصول حتى التخرج — بتصميم مستوحى من ألوان Apple الفاتحة والليلية وبدعم كامل لثلاث لغات (العربية، الإنجليزية، والفرنسية).

## المزايا الرئيسية
- **شامل لجميع الجامعات والتخصصات**: ابدأ بخطة فارغة، أو استورد خطة جامعتك بملف PDF/CSV/TXT، أو اختر من القوالب الجاهزة.
- **حسابات ومزامنة سحابية آمنة**: تسجيل الدخول بالبريد الإلكتروني وكلمة المرور (مع تأكيد البريد واستعادة كلمة المرور) أو عبر حساب Google، مع حفظ محلي فوري ومزامنة خاصة لكل طالب عبر Firebase Firestore.
- **ثلاث لغات مستقلة**: العربية (RTL)، الإنجليزية (LTR)، والفرنسية (LTR) في ملفات منفصلة داخل `src/locales/`.
- **حرية كاملة في الإدخال**: يدعم الأرقام العربية والإنجليزية والفارسية والكسور والرموز بأي لغة.
- **محاكي الدرجات وحاسبة الفاينل + مراقب الحضور + مخطط الفصول المرن**.

## التشغيل محلياً
```bash
npm install
npm run dev
```

## تفعيل تسجيل الدخول بالبريد الإلكتروني وربط النطاق (Firebase Console)
1. افتح لوحة [Firebase Console](https://console.firebase.google.com/project/gen-lang-client-0640718088/authentication/providers) → **Authentication → Sign-in method** وفعّل خيار **Email/Password** (تسجيل Google مفعّل تلقائياً).
2. عند النشر على GitHub Pages، أضف نطاق موقعك (مثل `YOUR_USERNAME.github.io`) داخل **Authentication → Settings → Authorized domains**.

## الرفع والنشر المجاني على GitHub Pages
1. أنشئ مستودعاً جديداً (New Repository) على حسابك في GitHub.
2. نفّذ الأوامر التالية داخل مجلد المشروع:
```bash
git init
git add .
git commit -m "Release: Universal University Tracker"
git branch -M main
git remote add origin https://github.com/YOUR_USERNAME/YOUR_REPO_NAME.git
git push -u origin main
```
3. من صفحة المستودع على GitHub افتح **Settings → Pages**، واختر في **Source**: **GitHub Actions**.
4. سيعمل ملف `.github/workflows/deploy.yml` تلقائياً وينشر موقعك على رابط مباشر خلال دقيقة واحدة.
