# تنفيذ المرحلة الأولى من المراجعة المعمارية — الاستقرار قبل تحسينات السرعة

**قاعدة المقارنة:** `7905d697024538295da40bcd81ed2ad2106c97bc` (دمج PR #12، VeloDom 1.0.1). هذا الفرع لا يغيّر الإصدار ولا ينشر npm. النتائج المحلية أدناه ليست إذنًا بدمج أو نشر الموقع؛ تُراجع GitHub Actions على نفس commit، ثم يطلب الدمج صراحة.

## ما تغير فعليًا

| الإصلاح | ضمان السلوك والاختبار |
|---|---|
| حجز Promise mount قبل استدعاء Plugins | لا تسبق الصفحة اكتمال التهيئة بسبب استدعاء mount تزامنيًا؛ تظل الحالات السابقة للإلغاء وإعادة التركيب والحواجز متوافقة. |
| تنقل page context | السياق الموقوف لا يستطيع التنقل؛ تمر المسارات عبر فحص المسار المحلي والتحقق بعد إزالة base prefix، بما في ذلك error boundary navigation. لا نعتبر كودًا يتجاهل AbortSignal خاضعًا لـsandbox. |
| effect | خطأ أول تشغيل يزيل الاشتراك قبل إعادة رمي الخطأ. |
| ملكية الطلبات | routes/auth/middleware/hooks لكل تطبيق؛ إنشاء تطبيق آخر غير مركّب أو invalid لا يغيّر طلبات التطبيق الحالي. الطلب الجاري يحتفظ بمالكه الأصلي حتى بعد await. لا نضيف دعم عدة جذور ولا نغيّر `#app` العام. |
| Page-data cache | فصل سجل المهام النشطة عن فهرس reuse: destruction يلغي كل الأعمال التي تملكها ذاكرة الكاش، بما في ذلك القراءة التي أزيلت من الفهرس بسبب invalidation أو تجاوز السعة. Invalidation لا تلغي المستهلك الذي ينتظر القراءة أصلًا، والنتيجة المتأخرة لا تعيد ملء الكاش. |
| HTTP/Request cache | Request الأصلي يحتفظ بالـmethod/body/headers ما لم يتجاوزها caller صراحة؛ redirects لا تزال error افتراضيًا. رسائل JSON المعيبة لا تفقد HTTP status. القراءة same-origin التي يمكن أن تحمل cookies بلا scope لا تشترك مع cold reads الأخرى ولا تُحفظ إلا بتصريح `Cache-Control: public`. الحماية تعتمد على صحة سياسة الخادم؛ لا تستنتج هوية HttpOnly ولا تستبدل authorization. |
| CSS | layout وpage يحتفظان بـscope tokens متجاورة في `#app` بدل مسح إحداهما. cleanup يزيل token وstyle الخاصين بالمالك فقط؛ لا wrapper ولا انقلاب ترتيب CSS. `:scope` هي الصيغة الصريحة للجذر؛ عادي selector يبقى descendant كما كان. |
| CLI | مسارات الكتابة داخل الجذر المختار ترفض symlinks غير الآمنة، وتخطيط جميع ملفات الموارد والميزات قبل الكتابة، واسترجاع الملفات التي امتلكتها العملية عند الفشل وعدم حذف ملفات المستخدم. لا يدّعي الحل حماية من تبديل ملفات خبيث متزامن على مستوى نظام التشغيل؛ اختبار Linux مؤقت فقط. |
| جودة الكود | توحيد دورة binding المتكررة مع handler مستقل لكل عنصر، واستخدام indexFolderFiles في indexSingleFiles: لا تغيير ترتيب directives أو حماية URL/attributes أو CSS class/style/attr ownership. لا تغيير public imports أو الـSyntax. |

**تغيير مقصود للتوافق الأمني:** البيانات العامة غير الموسومة التي كانت تُخزن من نفس الأصل تلقائيًا عند استخدام helper اختياري تحتاج الآن إلى `Cache-Control: public` أو `credentials: "omit"` عندما يكون الطلب مجهولًا فعلًا. للتخزين الخاص المسموح استخدم scope منفصلًا للعضو/الجلسة وأمسحه عند تغير الهوية. لا تستخدم token وهميًا عامًا لإخفاء بيانات خاصة.

## نتائج القياس والاختبارات المحلية

- `npm run build` (بما فيه docs/type/lint، package consumer وbenchmarks وبناء blog/store والحجم): **نجح**، تحت Node 24.24.0/Linux وذاكرة Node heap حتى 4096 MiB. بناء مبكر أثناء تزامن عمليات أخرى توقف بذاكرة البيئة (exit 137)، وإعادة البناء المتكاملة نجحت. لا تغيير في شروط CI.
- `npm test`: **581/581** مقابل 554 سابقًا، +27 تحقق إضافي، منها اختبارات regression بدأت red قبل التصحيح. مجموعة الاختبارات الأصلية محفوظة؛ عدّلنا fixtures الخاصة بالتخزين العام لتصرح بسياسة public أو anonymous كما يقتضي العقد الجديد، ولم نخفف شرطًا للحماية.
- packed wrapper وagent-docs lifecycle: ناجح. 7 starter combinations ونسختا blog وstore المستقلتان: بناء وتحليل ناجحان، مع 8 advisory findings الموجودة في Store كما كانت، لا أخطاء بناء.
- `Prefetch/Lazy/Plugins`: **64/64** على حزمة فعلية؛ [الدليل](architecture-phase1-evidence/prefetch.json).
- `Request/Form/CRUD`: **76/76** على حزمة فعلية وSQLite، بما فيها رفض auth/CSRF وconflict وnative form؛ [الدليل](architecture-phase1-evidence/crud.json).
- حزمة الاختبار المحلية نفسها 1.0.1، SHA256 `4f0b086e30a73d849171ff8abf500a57b05e5149aa32f6efedd6a10de147cbca`، يفحص runner بصمة الملف المثبت قبل الحالات. Chromium 158.0.8127.0. اختبار CSS مستقل في Vite/Chromium أكد computed colors: لون layout أزرق ولون page أحمر، كلا custom properties؛ تنظيف تنقل/تدمير ناجح، لا page errors.
- الموقع التعليمي: **11/11** اختبارًا فعليًا على Chromium للنسخة ذات البادئة، و11 مسار HTML وأصول وsitemap و404 ناجحة؛ [الدليل](architecture-phase1-evidence/pages-browser.json).

### حجم وتكلفة التحميل (تحقق محلي، ليس قياس أداء المستخدم الفعلي)

| المؤشر | قبل | بعد | شرط القبول |
|---|---:|---:|---:|
| JavaScript الخام المتاح من مدخلي browser runtime | 398,069 B | 397,133 B (-936) | 398,336 B |
| Minimal initial JavaScript | 122,516 B | 122,767 B (+251) | 122,880 B |
| Minimal deferred JavaScript | 18,281 B | 17,344 B (-937) | ضمن gate الحالي |
| Minimal initial + deferred | 140,797 B | 140,111 B (-686) | — |
| npm packed | 770.0 KiB | 777.1 KiB | 800 KiB |
| npm entries | 400 | 400 | 400 |
| Site JavaScript إجمالي (نسخة Pages) | 273,036 B | 272,644 B (-392) | 273,408 B |

حجم runtime قبل حُسب من ملفات exact baseline بإصدار TypeScript وإعدادات build نفسها؛ حجم بعد طابق ناتج tsc الفعلي في graph. Dedup نفسه وفّر 2,734 B emitted قبل حساب الحماية الجديدة. إجمالي JavaScript يقل، لكن التحميل الأولي زاد قليلًا بسبب حماية التشغيل، والحزمة المضغوطة (تشمل docs وخرائط وأدوات Node) زادت قليلًا. جميع حدود الحجم ثابتة دون تعديل. لا ندّعي أن npm download صغر أو أن كل مسار أصبح أسرع.

### عمل الكاش المتكرر

اختبار clock reads محدد: 1,000 warm hits على 100 عنصر محفوظ = 100,000 استدعاء Date.now سابقًا، ≤1,000 بعد تعديل expiry watermark، مع 0 fetch إضافية وانتهاء صلاحية صحيح. لا يخفف هذا LRU أو maxEntries أو cache header/identity checks. الحجم الخام وقياس العمليات يختلفان عن LCP/p95 على جهاز مستخدم. Benchmarks البناء والـrendering القائمة نجحت؛ المقارنة القديمة للـrendering على 2 GiB heap لم تكمل بسبب ذاكرة بيئة الاختبار، لذلك لا نستخدم الأرقام المتفاوتة كادعاء تسارع مقارن.

## ما لم نغيّره في هذه المرحلة

- تصحيح lexer/HTML entities/interpolation، `vd-pre` وRCDATA، وتحسين تشخيص syntax وCLI flags/preset، وإصلاح SEO/HMR؛ مرحلة ثانية منفصلة للاختبار.
- تجارب style indexing/shared sheets، scroll/state retention، وlazy API registry، ومقارنة أداء عادلة مع الفريم ورك الأخرى؛ مرحلة أداء مستقلة بعد الاستقرار. لم نغيّر سياسة حفظ drafts.
- لا نشر npm ولا merge ولا ادعاء نجاح جميع محركات المتصفحات قبل CI الرسمي. التوثيق وAI_CONTEXT والدروس من المصدر نفسه، وليست نسخة منفصلة للموقع.

أدلة إضافية: [Node summary](architecture-phase1-evidence/node-summary.txt)، [packed sizes](architecture-phase1-evidence/pack.txt)، [consumer](architecture-phase1-evidence/consumer.txt)، [artifact SHA](architecture-phase1-evidence/artifact-sha256.txt).
