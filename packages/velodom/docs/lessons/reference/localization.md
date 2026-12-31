---
page: reference
id: localization
label: "Localization"
order: 6
eyebrow: "06 · localization and RTL"
---

## Typed messages and locale SEO without a mandatory i18n runtime.


`generateLocaleKeyDeclaration` produces a key declaration for tooling; `extractLocaleKeyUsage` finds statically quoted translation keys for checks.


<!-- code-meta: {"title":"src/localization.js","label":"velodom/localization"} -->
```js
import {
  createLocaleFormatter, createLocalization, defineLocaleDictionary,
  definePluralMessage, getLocaleKeyCompletions, inspectLocalization
} from "velodom/localization";

const options = {
  defaultLocale: "en",
  locales: {
    en: { lang: "en", direction: "ltr", messages: defineLocaleDictionary({
      hello: "Hello {name}",
      items: definePluralMessage({ one: "{count} item", other: "{count} items" })
    }) },
    ar: { lang: "ar", direction: "rtl", messages: defineLocaleDictionary({
      hello: "مرحبا {name}",
      items: definePluralMessage({ one: "عنصر واحد", other: "{count} عناصر" })
    }) }
  }
};

const i18n = createLocalization(options);
i18n.t("ar", "hello", { name: "Nadia" });
i18n.plural("en", "items", 3);
getLocaleKeyCompletions(options.locales.en.messages);
createLocaleFormatter("ar-EG").formatCurrency(1200, "EGP");
inspectLocalization(options);
```
