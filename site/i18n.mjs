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

/** The tools of the tab bar, in order. */
export const TOOLS = ['amount']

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
    tabs: { amount: 'Сумма прописью', docs: 'Документация', articles: 'Статьи' },
    privacy: 'Всё считается в вашем браузере: введённые данные никуда не отправляются.',
    copy: 'Скопировать',
    copied: 'Скопировано',
    copyFailed: 'Не удалось скопировать: выделите текст и скопируйте вручную',
    howItWorks: 'Как это работает',
    pages: {
      index: {
        title: 'russkit: сумма прописью, проверка реквизитов и склонения онлайн',
        description:
          'Бесплатные онлайн-инструменты russkit: сумма прописью с НДС, проверка реквизитов, телефоны и склонения. Работают в браузере, данные никуда не отправляются.',
        h1: 'Инструменты russkit',
        lead: 'Онлайн-инструменты на основе russkit — библиотеки для российских проектов на TypeScript и Python.',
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
    hub: {
      soon: 'Скоро здесь появятся проверка реквизитов, склонение после чисел, телефоны и склонение ФИО.',
      items: {
        amount: 'Сумма прописью для счетов и договоров, с НДС в том числе или сверху.',
      },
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
    tabs: { amount: 'Amount in words', docs: 'Documentation', articles: 'Articles' },
    privacy: 'Everything runs in your browser: what you enter is never sent anywhere.',
    copy: 'Copy',
    copied: 'Copied',
    copyFailed: 'Could not copy: select the text and copy it by hand',
    howItWorks: 'How it works',
    pages: {
      index: {
        title: 'russkit: Russian amount in words, requisites and declension online',
        description:
          'Free online tools built on russkit: Russian amount in words with VAT, requisites validation, phones and declension. They run in your browser and send nothing anywhere.',
        h1: 'russkit tools',
        lead: 'Online tools built on russkit, a library for Russian-specific code in TypeScript and Python.',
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
    hub: {
      soon: 'Requisites validation, plurals after numbers, phones and full-name declension are coming soon.',
      items: {
        amount: 'Amounts in Russian words for invoices and contracts, VAT included or added.',
      },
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
