// Every string the site shows, in its two languages (ADR 0025). The page generator (pages.mjs)
// writes them into the static HTML and embeds the page's own language as JSON for the scripts,
// so a page carries only its own language. test/site/i18n.test.ts checks that both languages have
// the same key tree with no empty strings.

export const ORIGIN = 'https://nightlightmare.github.io'
export const BASE = '/russkit/'
export const REPO = 'https://github.com/nightlightmare/russkit'

/** Russian at the base, English under `en/` (docs/design/promo.md Q6, Q7). */
export const LANGS = ['ru', 'en']

/**
 * Every page and its slug below the language's base; the slugs are the same in both languages.
 * Articles are not listed: they come from site/articles (site/articles.mjs).
 */
export const PAGES = {
  index: '',
  amount: 'summa-propisyu/',
  docs: 'docs/',
  docsPython: 'docs/python/',
}

/** The tools of the tab bar, in order; the root page is the requisites checker (Q6). */
export const TOOLS = ['index', 'amount']

/** The docs pages, rendered from README.md and python/README.md (docs/design/promo.md Q30). */
export const DOCS = { docs: 'README.md', docsPython: 'python/README.md' }

/** The page's path below BASE: `''`, `summa-propisyu/`, `en/`, `en/summa-propisyu/`. */
export const pagePath = (lang, page) => `${lang === 'ru' ? '' : `${lang}/`}${PAGES[page]}`

/** The page's absolute URL. */
export const pageUrl = (lang, page) => `${ORIGIN}${BASE}${pagePath(lang, page)}`

/**
 * English texts for the `RequisitesError` codes of `russkit/requisites`. The library's `messages`
 * are Russian by design (docs/spec.md P4); the English pages use these instead. A test checks
 * that the keys are exactly those of `messages`.
 */
export const EN_ERRORS = {
  empty: 'The value is empty',
  not_digits: 'Only digits are allowed',
  wrong_length: 'Wrong number of digits',
  checksum: 'Wrong check digit',
  wrong_format: 'Wrong format',
  wrong_prefix: 'Wrong leading digits',
  invalid_bik: 'Invalid BIK',
}

export const STRINGS = {
  ru: {
    langName: 'Русский',
    otherLang: 'English',
    tagline: 'russkit — библиотека для TypeScript и Python',
    tools: 'Инструменты',
    nav: 'Разделы',
    tabs: {
      index: 'Проверка реквизитов',
      amount: 'Сумма прописью',
      docs: 'Документация',
      articles: 'Статьи',
    },
    privacy: 'Всё считается в вашем браузере: введённые данные никуда не отправляются.',
    copy: 'Скопировать',
    copied: 'Скопировано',
    copyFailed: 'Не удалось скопировать: выделите текст и скопируйте вручную',
    howItWorks: 'Как это работает',
    pages: {
      index: {
        title: 'Проверка ИНН, ОГРН, СНИЛС, КПП, БИК и счёта онлайн',
        description:
          'Проверьте ИНН, КПП, ОГРН, ОГРНИП, СНИЛС, БИК, расчётный и корреспондентский счёт по контрольному числу, а также полис ОМС, номер карты и VIN. Бесплатно, в браузере.',
        h1: 'Проверка ИНН, ОГРН, СНИЛС, КПП, БИК и счёта онлайн',
        lead: 'Введите реквизит в его поле: опечатка в номере видна сразу, без отправки данных.',
      },
      amount: {
        title: 'Сумма прописью онлайн с НДС: рубли, доллары, евро',
        description:
          'Напишите сумму прописью для счёта или договора: рубли, доллары, евро, юани, тенге и белорусские рубли, копейки цифрами или словами, НДС 22 %, 20 %, 10 % в том числе или сверху.',
        h1: 'Сумма прописью онлайн',
        lead: 'Введите сумму: результат пишется так, как в счетах и договорах, с НДС или без.',
      },
      docs: {
        title: 'Документация russkit для TypeScript и JavaScript',
        description:
          'Документация russkit для npm: склонение после чисел, сумма прописью с НДС, проверка ИНН, ОГРН, СНИЛС, БИК и счетов, телефоны +7 и склонение ФИО. Примеры кода и все опции.',
        h1: 'Документация russkit: TypeScript',
        lead: 'npm-пакет russkit: ESM и CommonJS, без зависимостей, Node 20+, Bun, Deno и браузеры.',
      },
      docsPython: {
        title: 'Документация russkit для Python',
        description:
          'Документация russkit для Python: склонение после чисел, сумма прописью с НДС, проверка ИНН, ОГРН, СНИЛС, БИК и счетов, телефоны +7 и склонение ФИО. Примеры кода и все опции.',
        h1: 'Документация russkit: Python',
        lead: 'Пакет russkit на PyPI: чистый Python 3.11+, без зависимостей, с типами.',
      },
    },
    requisites: {
      sections: {
        inn: 'ИНН',
        kpp: 'КПП',
        ogrn: 'ОГРН и ОГРНИП',
        snils: 'СНИЛС',
        bank: 'Банковские реквизиты',
        oms: 'Полис ОМС',
        card: 'Банковская карта',
        vin: 'VIN автомобиля',
      },
      labels: {
        inn: 'ИНН',
        kpp: 'КПП',
        ogrn: 'ОГРН или ОГРНИП',
        snils: 'СНИЛС',
        bik: 'БИК',
        account: 'Расчётный счёт',
        corr: 'Корреспондентский счёт',
        oms: 'Номер полиса ОМС',
        card: 'Номер карты',
        vin: 'VIN',
      },
      hints: {
        inn: 'Введите 10 или 12 цифр',
        kpp: 'Введите 9 знаков',
        ogrn: 'Введите 13 цифр ОГРН или 15 цифр ОГРНИП',
        snils: 'Введите 11 цифр',
        bik: 'Введите 9 цифр',
        account: 'Введите 20 цифр; счёт проверяется вместе с БИК',
        corr: 'Введите 20 цифр; счёт проверяется вместе с БИК',
        oms: 'Введите 16 цифр единого номера полиса',
        card: 'Введите от 13 до 19 цифр',
        vin: 'Введите 17 символов: цифры и латинские буквы, кроме I, O и Q',
      },
      cardNote: 'Номер не покидает браузер; для проверки достаточно тестового номера',
      vinCheck: 'Проверить контрольный знак (VIN для Северной Америки)',
      valid: 'Верно',
      notes: {
        legal: 'ИНН юридического лица',
        individual: 'ИНН физического лица или ИП',
        ogrn: 'ОГРН юридического лица',
        ogrnip: 'ОГРНИП индивидуального предпринимателя',
      },
      value: 'Значение',
      info: {
        labels: {
          kind: 'Тип',
          region: 'Регион',
          taxOffice: 'Код налоговой инспекции',
          reason: 'Причина постановки на учёт',
          foreign: 'Иностранная организация',
          year: 'Год регистрации',
        },
        innKinds: { legal: 'юридическое лицо', individual: 'физическое лицо или ИП' },
        ogrnKinds: { legal: 'юридическое лицо', individual: 'индивидуальный предприниматель' },
        unknownRegion: 'нет в списке субъектов',
        yes: 'да',
        no: 'нет',
      },
      how: [
        'Последние цифры ИНН, ОГРН, ОГРНИП и СНИЛС — контрольное число. Оно вычисляется из остальных цифр по формуле, поэтому опечатка в одной цифре почти всегда даёт неверное контрольное число. Расчётный и корреспондентский счёт проверяются вместе с БИК банка: контрольная цифра счёта считается по последним цифрам БИК. У КПП и БИК контрольного числа нет, они проверяются по формату.',
        'Проверка контрольного числа ловит опечатки, но не подтверждает, что организация существует: номер может быть правильным по формуле, но не выданным или уже недействительным.',
        'Первые цифры говорят, где номер выдан. У ИНН и КПП первые две цифры — код региона, первые четыре — код налоговой инспекции; ИНН иностранной организации начинается с 9909, а причины постановки на учёт 51–99 в КПП относятся к иностранным организациям. В ОГРН и ОГРНИП вторая и третья цифры — последние цифры года регистрации, четвёртая и пятая — код региона; ОГРН начинается с 1 или 5, ОГРНИП — с 3.',
        'Номер полиса ОМС и номер банковской карты проверяются алгоритмом Луна: каждая вторая цифра справа удваивается, и сумма всех цифр должна делиться на 10. Так ловится любая ошибка в одной цифре и почти любая перестановка соседних.',
        'В VIN 17 символов: цифры и латинские буквы без I, O и Q. Кириллические буквы, похожие на латинские, заменяются латинскими. Девятый символ — контрольный знак только у автомобилей для Северной Америки; у европейских и российских VIN его нет, поэтому эта проверка включается отдельно.',
      ],
      official: 'Существование организации или ИП проверяйте в официальных сервисах ФНС:',
      egrul: 'выписка из ЕГРЮЛ и ЕГРИП',
      pb: '«Прозрачный бизнес»',
      more: 'Библиотека проверяет и другие реквизиты: ОКПО, ОКАТО и ОКТМО, паспорт, водительское удостоверение, СТС и ПТС, номера автомобилей, КИО.',
      moreLink: 'Все проверки в документации',
    },
    amount: {
      amount: 'Сумма',
      amountHint: 'Например, 1 234,56 или 1234.56',
      currency: 'Валюта',
      currencies: {
        RUB: 'Рубли (RUB)',
        USD: 'Доллары США (USD)',
        EUR: 'Евро (EUR)',
        CNY: 'Юани (CNY)',
        KZT: 'Тенге (KZT)',
        BYN: 'Белорусские рубли (BYN)',
      },
      minor: 'Копейки',
      minorDigits: 'Цифрами: 56 копеек',
      minorWords: 'Словами: пятьдесят шесть копеек',
      minorNone: 'Не писать',
      zeroMinor: 'Писать нулевые копейки («00 копеек»)',
      capitalize: 'С заглавной буквы',
      vatRate: 'НДС',
      vatNone: 'НДС не указывать',
      vatFree: 'Без НДС',
      vatMode: 'Как учитывать НДС',
      vatIncluded: 'В том числе (НДС уже в сумме)',
      vatAdded: 'Сверху (НДС добавляется к сумме)',
      result: 'Сумма прописью',
      empty: 'Введите сумму',
      invalid: 'Не удалось разобрать сумму: используйте цифры, пробелы и одну точку или запятую',
      tooLarge: 'Слишком большая сумма: допустимо меньше 10²¹',
      note: 'Результат можно скопировать и вставить в счёт, акт или договор.',
      how: [
        'Сумма передаётся в библиотеку строкой, а не числом с плавающей точкой. В двоичной записи 0,1 + 0,2 — это 0,30000000000000004, и копейки могут «уехать». Строка разбирается точно: пробелы убираются, дробная часть отделяется точкой или запятой, лишние знаки после запятой округляются по правилу «5 и больше — вверх».',
        'НДС считается точно, в копейках. Если НДС в том числе, он равен сумме × ставка / (100 + ставка); если сверху — сумме × ставка / 100, а итог равен сумме плюс НДС. НДС округляется до копейки: половина копейки и больше — вверх.',
        'Ставку нужно выбрать явно: у библиотеки нет ставки по умолчанию, потому что ставки зависят от товара и меняются (22 % с 2026 года). Вариант «Без НДС» дописывает «…, без НДС».',
      ],
    },
    dev: {
      h2: 'Для разработчиков',
      lead: 'Тот же результат в вашем коде: russkit для TypeScript (npm) и Python (PyPI), без зависимостей.',
      install: 'Установка',
      typescript: 'TypeScript',
      python: 'Python',
      docs: 'Документация',
      docsTs: 'TypeScript',
      docsPy: 'Python',
    },
    footer: {
      repo: 'Исходный код на GitHub',
      llms: 'llms.txt',
      license: 'Лицензия MIT',
      more: 'Другие библиотеки nightlightmare',
      libs: [
        {
          name: 'llmmend',
          url: 'https://github.com/nightlightmare/llmmend',
          text: 'починка JSON и разбор стримов от любого LLM-провайдера (TypeScript и Python)',
        },
        {
          name: 'promisepilot',
          url: 'https://github.com/nightlightmare/promisepilot',
          text: 'повторы, лимитер, debounce, circuit breaker и fetch; AbortSignal-first, без зависимостей',
        },
        {
          name: 'frontstash',
          url: 'https://github.com/nightlightmare/frontstash',
          text: 'типизированное хранилище в браузере, экспорт CSV и XLSX, который правильно открывается в Excel, скачивание файлов',
        },
      ],
    },
    docsPage: {
      toc: 'Содержание',
      table: 'Таблица',
      switch: 'Документация для',
      full: 'Полная документация на русском',
      fullNote: 'Код тот же; объяснения на русском.',
    },
    articles: {
      title: 'Статьи о russkit',
      description:
        'Статьи о russkit: сумма прописью, проверка реквизитов, склонения и телефоны в российских проектах на TypeScript и Python.',
      h1: 'Статьи',
      lead: 'Статьи о задачах, которые решает russkit.',
      published: 'Опубликовано',
      translation: 'English version',
    },
    notFound: {
      title: 'Страница не найдена',
      text: 'Такой страницы нет. Перейдите к инструментам:',
      home: 'Инструменты russkit',
    },
  },
  en: {
    langName: 'English',
    otherLang: 'Русский',
    tagline: 'russkit, a library for TypeScript and Python',
    tools: 'Tools',
    nav: 'Sections',
    tabs: {
      index: 'Requisites',
      amount: 'Amount in words',
      docs: 'Documentation',
      articles: 'Articles',
    },
    privacy: 'Everything runs in your browser: what you enter is never sent anywhere.',
    copy: 'Copy',
    copied: 'Copied',
    copyFailed: 'Could not copy: select the text and copy it by hand',
    howItWorks: 'How it works',
    pages: {
      index: {
        title: 'Validate a Russian INN, OGRN, SNILS, KPP, BIK and bank account online',
        description:
          'Check a Russian INN, KPP, OGRN, OGRNIP, SNILS, BIK and settlement or correspondent bank account by its check digits, plus OMS policy, card and VIN numbers. Free, in your browser.',
        h1: 'Validate a Russian INN, OGRN, SNILS, KPP, BIK and bank account online',
        lead: 'Enter a requisite in its field: a typo in the number shows at once, and nothing leaves your browser.',
      },
      amount: {
        title: 'Russian amount in words (summa propisyu) with VAT',
        description:
          'Write a money amount in Russian words for an invoice or a contract: rubles, US dollars, euros, yuan, tenge and Belarusian rubles, kopecks in digits or words, VAT included or added.',
        h1: 'Russian amount in words (summa propisyu)',
        lead: 'Enter an amount: the result is written as on Russian invoices and contracts, with or without VAT.',
      },
      docs: {
        title: 'russkit documentation for TypeScript and JavaScript',
        description:
          'russkit for npm in brief: Russian plurals, amounts in words with VAT, INN, OGRN, SNILS, BIK and bank account validation, +7 phones and full-name declension.',
        h1: 'russkit documentation: TypeScript',
        lead: 'The russkit npm package: ESM and CommonJS, zero dependencies, Node 20+, Bun, Deno and browsers.',
      },
      docsPython: {
        title: 'russkit documentation for Python',
        description:
          'russkit for Python in brief: Russian plurals, amounts in words with VAT, INN, OGRN, SNILS, BIK and bank account validation, +7 phones and full-name declension.',
        h1: 'russkit documentation: Python',
        lead: 'The russkit package on PyPI: pure Python 3.11+, zero dependencies, typed.',
      },
    },
    requisites: {
      sections: {
        inn: 'INN (taxpayer number)',
        kpp: 'KPP (tax registration reason code)',
        ogrn: 'OGRN and OGRNIP (state registration numbers)',
        snils: 'SNILS (personal insurance number)',
        bank: 'Bank details',
        oms: 'OMS policy (compulsory medical insurance)',
        card: 'Bank card',
        vin: 'Vehicle VIN',
      },
      labels: {
        inn: 'INN',
        kpp: 'KPP',
        ogrn: 'OGRN or OGRNIP',
        snils: 'SNILS',
        bik: 'BIK (bank identifier)',
        account: 'Settlement account',
        corr: 'Correspondent account',
        oms: 'OMS policy number',
        card: 'Card number',
        vin: 'VIN',
      },
      hints: {
        inn: 'Enter 10 or 12 digits',
        kpp: 'Enter 9 characters',
        ogrn: 'Enter 13 digits for an OGRN or 15 for an OGRNIP',
        snils: 'Enter 11 digits',
        bik: 'Enter 9 digits',
        account: 'Enter 20 digits; the account is checked against the BIK',
        corr: 'Enter 20 digits; the account is checked against the BIK',
        oms: 'Enter the 16 digits of the unified policy number',
        card: 'Enter 13 to 19 digits',
        vin: 'Enter 17 characters: digits and Latin letters except I, O and Q',
      },
      cardNote: 'The number never leaves your browser; a test number is enough to try it',
      vinCheck: 'Check the check digit (North American VINs)',
      valid: 'Valid',
      notes: {
        legal: 'the INN of a legal entity',
        individual: 'the INN of an individual or a sole proprietor',
        ogrn: 'the OGRN of a legal entity',
        ogrnip: 'the OGRNIP of a sole proprietor',
      },
      value: 'Value',
      info: {
        labels: {
          kind: 'Kind',
          region: 'Region',
          taxOffice: 'Tax office code',
          reason: 'Registration reason code',
          foreign: 'Foreign organization',
          year: 'Registration year',
        },
        innKinds: { legal: 'legal entity', individual: 'individual or sole proprietor' },
        ogrnKinds: { legal: 'legal entity', individual: 'sole proprietor' },
        unknownRegion: 'not a federal subject code',
        yes: 'yes',
        no: 'no',
      },
      how: [
        "The last digits of an INN, OGRN, OGRNIP and SNILS are a check number. It is computed from the other digits by a formula, so a typo in one digit almost always gives a wrong check number. Settlement and correspondent accounts are checked together with the bank's BIK: the account's check digit covers the last digits of the BIK. A KPP and a BIK have no check number; their format is checked.",
        'A checksum catches typos, but it does not prove that the organization exists: a number can pass the formula and still never have been issued, or be no longer valid.',
        'The first digits tell where a number was issued. In an INN and a KPP the first two digits are the region code and the first four the tax office code; the INN of a foreign organization starts with 9909, and KPP reason codes 51–99 belong to foreign organizations. In an OGRN and OGRNIP the second and third digits are the last digits of the registration year and the fourth and fifth the region code; an OGRN starts with 1 or 5, an OGRNIP with 3.',
        'OMS policy and bank card numbers are checked with the Luhn algorithm: every second digit from the right is doubled, and the sum of all digits must divide by 10. It catches any single wrong digit and almost every swap of neighbouring digits.',
        'A VIN has 17 characters: digits and Latin letters without I, O and Q. Cyrillic letters that look like Latin ones are mapped to Latin. The ninth character is a check digit only on North American vehicles; European and Russian VINs do not have one, so that check is a separate option.',
      ],
      official:
        'Check that an organization or a sole proprietor exists with the official services of the Russian tax service (FNS, in Russian):',
      egrul: 'EGRUL and EGRIP register extract',
      pb: '«Прозрачный бизнес» (Transparent Business)',
      more: "The library also validates other requisites: OKPO, OKATO and OKTMO codes, passports, driver's licences, STS and PTS vehicle documents, licence plates and the KIO.",
      moreLink: 'Every check in the documentation',
    },
    amount: {
      amount: 'Amount',
      amountHint: 'For example, 1 234,56 or 1234.56',
      currency: 'Currency',
      currencies: {
        RUB: 'Russian rubles (RUB)',
        USD: 'US dollars (USD)',
        EUR: 'Euros (EUR)',
        CNY: 'Chinese yuan (CNY)',
        KZT: 'Kazakh tenge (KZT)',
        BYN: 'Belarusian rubles (BYN)',
      },
      minor: 'Kopecks',
      minorDigits: 'In digits: 56 копеек',
      minorWords: 'In words: пятьдесят шесть копеек',
      minorNone: 'Leave out',
      zeroMinor: 'Write zero kopecks («00 копеек»)',
      capitalize: 'Capitalize',
      vatRate: 'VAT',
      vatNone: 'No VAT line',
      vatFree: 'VAT exempt (без НДС)',
      vatMode: 'How VAT applies',
      vatIncluded: 'Included (the amount contains VAT)',
      vatAdded: 'Added (VAT is added on top)',
      result: 'Amount in words',
      empty: 'Enter an amount',
      invalid: 'Not an amount: use digits, spaces and one dot or comma',
      tooLarge: 'The amount is too large: it must be below 10²¹',
      note: 'The result is Russian text by nature: it is what goes on a Russian invoice, act or contract.',
      how: [
        'The amount is passed to the library as a string, not as a floating-point number. In binary, 0.1 + 0.2 is 0.30000000000000004, and kopecks can drift. A string is parsed exactly: spaces are dropped, the fraction follows a dot or a comma, and extra fraction digits are rounded half up.',
        'VAT is computed exactly, in kopecks. When VAT is included, it is amount × rate / (100 + rate); when added, it is amount × rate / 100 and the total is the amount plus VAT. VAT is rounded to the kopeck, half a kopeck and more going up.',
        'The rate is always an explicit choice: the library has no default rate, because rates depend on the goods and change (22 % since 2026). «VAT exempt» appends «…, без НДС».',
      ],
    },
    dev: {
      h2: 'For developers',
      lead: 'The same result in your code: russkit for TypeScript (npm) and Python (PyPI), with zero dependencies.',
      install: 'Install',
      typescript: 'TypeScript',
      python: 'Python',
      docs: 'Documentation (in Russian)',
      docsTs: 'TypeScript',
      docsPy: 'Python',
    },
    footer: {
      repo: 'Source code on GitHub',
      llms: 'llms.txt',
      license: 'MIT license',
      more: 'More from nightlightmare',
      libs: [
        {
          name: 'llmmend',
          url: 'https://github.com/nightlightmare/llmmend',
          text: 'repair JSON and parse streams from any LLM provider (TypeScript and Python)',
        },
        {
          name: 'promisepilot',
          url: 'https://github.com/nightlightmare/promisepilot',
          text: 'retries, rate limiter, debounce, circuit breaker and fetch; AbortSignal-first, zero dependencies',
        },
        {
          name: 'frontstash',
          url: 'https://github.com/nightlightmare/frontstash',
          text: 'typed browser storage, CSV and XLSX export that opens correctly in Excel, file downloads',
        },
      ],
    },
    docsPage: {
      toc: 'Contents',
      table: 'Table',
      switch: 'Documentation for',
      full: 'The full documentation, in Russian',
      fullNote: 'The code is the same; the explanations are in Russian.',
    },
    articles: {
      title: 'Articles about russkit',
      description:
        'Articles about russkit: Russian amounts in words, requisites validation, declension and phones in TypeScript and Python projects.',
      h1: 'Articles',
      lead: 'Articles about the problems russkit solves.',
      published: 'Published',
      translation: 'Русская версия',
    },
    notFound: {
      title: 'Page not found',
      text: 'There is no such page. Go to the tools:',
      home: 'russkit tools',
    },
  },
}
