# المراجعة المعمارية — المرحلة الثانية: Syntax وSEO وCLI

قاعدة المقارنة: دمج المرحلة الأولى `aada543ad016b3b5a4e1c463917519d963c850d0` (VeloDom 1.0.1). الفرع مستقل؛ لا تغيير في الإصدار أو نشر npm. لا نغير هوية HTML-first/compiler-first، ولا نضيف API جديدة للمتصفح. نتائج GitHub Actions على نفس commit هي شرط اعتماد الدمج.

## نتائج الإصلاحات المعزولة

| المحور | السلوك بعد الإصلاح |
|---|---|
| HTML وSyntax | فك مراجع HTML القياسية مرة واحدة قبل تحليل التعبير مع إرجاع موضع الخطأ إلى المصدر الأصلي؛ تعبيرات المقارنة والاقتباسات والأقواس المغلقة داخل النص تعمل. `vd-pre` يحافظ على كامل المحتوى المتداخل. في `textarea`/`title` تبقى interpolation حرفية مع تحذير؛ استخدم `vd-model`/`vd-text` على الترتيب. escaped interpolation لا يحول النص المقتبس إلى عنصر HTML نشط؛ إعادة مسح syntax المعيب محدودة مع diagnostic واضح. |
| التشخيص | advisory warnings للمكرر من aliases، modifiers غير المدعومة، declarations غير الصحيحة للـloop، وmodel paths؛ Vite يرسل موضع الملف الحقيقي مرة واحدة لكل compiler result، بما في ذلك `.vd`، ولا يتجاوز الأخطاء عبر template query. `vd explain` يقدم إرشادات محلية من دون AI. لم نضف تحذيرًا تخمينيًا لترابط `vd-else` لأن HTML implicit closing يحتاج تحليلًا أدق. |
| Expression evaluator | continuous optional chain تتوقف عن computation عند nullish (لا تستدعي keys أو args)، grouping ينهي chain، وreceiver محفوظ. القيم غير nullish لا تخفي أخطاء فعلية، ومحظورات member/identifier باقية. postfix computed key/getter ينفذ مرة واحدة ويحدّث المفتاح الصحيح. لا eval ولا sandbox جديد. |
| SEO | graph مستقل لكل عملية توليد SEO لمجلدات `config.js|ts` وتبعياتها المحلية، بما في ذلك import داخل async prerender hooks؛ loader يغلق بعد النجاح/الفشل. الاستيرادات الخارجية العادية تبقى بكاشها المعتاد، و`.vd` inline config يحتفظ بعقده السابق. يستبدل محتوى `#app` المتداخل دون بقايا أو تدمير عناصر خارج الجذر. |
| Lab/HMR | حذف ملف يزيل compiler records المرتبطة به. لا تُنشأ سجلات التشخيص التفصيلية في الإنتاج أو عندما لا يكون Lab مفعّلًا؛ الاحتفاظ بmanifest خفيف للـroute preload التجريبي فقط. |
| CLI | unknown flags/subcommands والوسائط الزائدة مرفوضة قبل الكتابة (status 1 وstderr بدون تلويث JSON stdout). اختيار test mode مختلف صراحة أو في preset يفشل قبل أي تعديل، وغياب الخيار يحتفظ بالوضع المثبت. `preset export` لا يكتب فوق ملف غير preset؛ إخراج `cd` الآمن يتعامل مع علامات shell، والمسارات التي لا يمكن عرضها بأمان تحصل على إرشاد يدوي. الحماية/rollback من Phase1 باقية. اختُبر POSIX فعليًا، لا ندعي اختبار Windows terminal مباشرة. |
| تكرار وحجم الكود | توحيد قراءة throttle/debounce إلى helper بنفس ترتيب الإعدادات والـlegacy aliases ورسائل الخطأ. اختبارا التكافؤ نجحا قبل وبعد التعديل، بما في ذلك القيمة صفر وأولوية directive ورفض القيمة غير الصالحة قبل وصول التنفيذ إلى debounce. |

## أدلة معزولة قبل التكامل

- Compiler: 49 اختبارًا ناجحًا (15 جديدة تشمل red→green وحالات الحماية). 50,000 opener غير مغلقة تُعالَج دون إعادة مسح تربيعية. [Chromium 158](architecture-phase2-evidence/syntax-browser.json) تحقق من الإنتاج: القيمة Guest، المقارنة، quoted `}}`، عدم فك entities مرتين، `vd-pre`، textarea بلا span، تحديث reactive وmodel قابل للكتابة، بلا page errors. هذا اختبار عزل قبل دمج بقية التعديلات، وليس اختبار كل المتصفحات.
- Expression + compiler/directive/event/form targeted: 106/106 بعد إصلاح optional chains وpostfix؛ strict TypeScript وlint نجحا.
- CLI: 58/58، strict TS وlint وبناء CLI؛ [اختبار bin فعلي](architecture-phase2-evidence/cli.txt) لرفض وضع tests مختلف، أخطاء الخيارات، منع الكتابة فوق package.json والـshell path.
- SEO/HMR: 30/30، strict TS وlint؛ [اختبار حزمة معزولة](architecture-phase2-evidence/seo-peer-smoke.jsonl) على Vite 6.4.6 و7.3.8 و8.4.6، بناءان إنتاجيان لكل نسخة، JS/TS والـasync hooks محدثة ومحتوى الجذر متوازن. حزمة SEO المعزولة قبل دمج بقية التعديلات؛ مصفوفة CI للتحقق من الفرع النهائي.
- الطلبات: 60/60 focused. Dedup لوحدة request-router وحدها: TS emitted -1,275 B وOxc standalone minified -733 B؛ ليس رقم إجمالي bundle.
- [قياس SEO لـ80 مسار](architecture-phase2-evidence/seo-benchmark.jsonl): ثلاث دورات قبل 108.7/119.2/159.3 ms، fresh 80/0/0، بعد 654.5/188.3/279.2 ms، fresh 80/80/80. إعادة البناء الصحيحة تدفع تكلفة build-time إضافية (قياس محلي معزول، لا LCP ولا بطء في runtime). لا نخفف صحة البيانات للحصول على رقم سرعة جميل.
- `entities@7.0.1` اعتماد compiler/tooling مثبت لتغطية HTML character references القياسية بلا جداول ناقصة/مكررة. الاعتماد منفصل عن tarball VeloDom، كلفته 112,910 B compressed و392,254 B unpacked حسب npm pack محلي، 109 ملفات. لا يصل إلى browser runtime؛ اختبار package consumer يفحص الحزمة الفعلية بالنسخة المقفلة، ويعرض Vite peer الموثق نفسه الذي يشغل اختبار البناء. لا ندّعي انخفاض developer install size.

## التحقق المتكامل

- `npm run build` النهائي (docs/check، strict TS، lint، build، exact packed consumer، benchmarks): **ناجح**. كل 7 starter combinations وblog (8 routes, 0 advisories) وstore (9 routes, 8 advisories سابقة) نجحت. أول محاولة تكامل كشفت عدم توفر Vite peer للحزمة المعزولة في الاختبار الذي يشغّل Vite من workspace؛ تم إصلاح تجهيز الاختبار باستخدام نفس Vite المقفل بالفعل، لا استبدال حزمة VeloDom المثبتة ولا اتصال registry داخل الاختبار. جميع شروط الحجم ثابتة.
- `npm test`: **614/614** مقابل 581 في المرحلة الأولى (+33)، لا اختبارات محذوفة أو disabled؛ [الملخص](architecture-phase2-evidence/node-summary.txt). packed create-velodom وagent-docs lifecycle نجحا.
- [Prefetch/Lazy/Plugins](architecture-phase2-evidence/prefetch.json) **64/64**، [Request/Form/CRUD](architecture-phase2-evidence/crud.json) **76/76** بمتصفح Chromium 158 وحزمة مثبّتة فعلية، مع SQLite مستقل. كل الأذرع تحمل SHA256 `675332e549383779e62e7528dff6eb2f16e7ad2ab5e5a9578705697b6ba29cd4`. Preload opt-in لا يغيّر JS bytes؛ guards، lifecycle، native form، ومزامنة البيانات مجتازة.
- [الموقع التعليمي](architecture-phase2-evidence/pages-browser.json): **11/11** حالات Chromium على prefix، 11 HTML routes وsitemap و404 والأصول صحيحة. الدروس canonical، Markdown وAI context متزامنة. هذه نسخة محلية وليست نشر Phase2 على Pages.

### أرقام الحجم المحلية

| المؤشر | المرحلة الأولى | المرحلة الثانية | السقف (لم يتغير) |
|---|---:|---:|---:|
| browser runtime graph raw | 397,133 B | 396,390 B (-743) | 398,336 B |
| Minimal initial JS | 122,767 B | 122,289 B (-478) | 122,880 B |
| Minimal deferred JS | 17,344 B | 17,344 B | — |
| Minimal total JS | 140,111 B | 139,633 B (-478) | — |
| Pages total JS (actual emitted) | 272,644 B | 272,110 B (-534) | 273,408 B |
| VeloDom tarball | 777.1 KiB | 795.4 KiB (+18.3) | 800 KiB |
| VeloDom installed files | 400 | 400 | 400 |

الأرقام من [pack](architecture-phase2-evidence/pack.txt)، [consumer attribution](architecture-phase2-evidence/consumer.txt)، [budgets](architecture-phase2-evidence/budgets.txt) و[بصمة الحزمة](architecture-phase2-evidence/artifact-sha256.txt). حجم المتصفح ينخفض، لكن حزمة أدوات التطوير تزيد (المصدر والخرائط والتوثيق بالإضافة إلى اعتماد compiler المنفصل). لا نرفع السقف ولا نحذف خرائط source لتجميل الأرقام. لا ندّعي تسارع كل صفحة أو انخفاض RAM من هذه القياسات؛ بناء SEO يدفع تكلفة معروفة لصحة البيانات. اختبار البناء الكبير 80 صفحة/32 component حافظ على 124 chunks في الدورات الثلاث. نحتاج مصفوفة CI الفعلية قبل الدمج.

## المرحلة التالية المقترحة

نراجع نتائج CI على نفس commit قبل الدمج. ثم تُجرب بشكل مستقل قيود scroll history وpage state retention (مع الحفاظ على drafts)، وفهرسة CSS/components، وتقليل حمل API modules غير المستخدمة. نقارن على نفس التطبيق ونفس الشبكة والجهاز مع Vue/Svelte/React، ونقبل فقط تحسينًا يثبت عدم تغيير السلوك أو حماية البيانات. لا نقدّم ادعاء سرعة عامًا من اختبار واحد.
