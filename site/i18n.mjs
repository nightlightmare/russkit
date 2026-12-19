// Every string the site shows, in its two languages (ADR 0025). The page generator (pages.mjs)
// writes them into the static HTML and embeds the page's own language as JSON for the scripts,
// so a page carries only its own language. test/site/i18n.test.ts checks that both languages have
// the same key tree with no empty strings.

export const ORIGIN = 'https://nightlightmare.github.io'
export const BASE = '/russkit/'
export const REPO = 'https://github.com/nightlightmare/russkit'

/** Russian at the base, English under `en/` (docs/design/promo.md Q6, Q7). */
export const LANGS = ['ru', 'en']

/** Every page and its slug below the language's base; the slugs are the same in both languages. */
export const PAGES = {
  index: '',
  amount: 'summa-propisyu/',
  plural: 'sklonenie-posle-chisel/',
  phone: 'telefon/',
  names: 'sklonenie-fio/',
}

/** The tools of the tab bar, in order. */
export const TOOLS = ['amount', 'plural', 'phone', 'names']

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
    tabs: {
      amount: 'Сумма прописью',
      plural: 'Склонение после чисел',
      phone: 'Телефоны',
      names: 'Склонение ФИО',
    },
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
      plural: {
        title: 'Склонение слов после чисел онлайн: 1 файл, 2 файла, 5 файлов',
        description:
          'Подберите форму слова после числа: «1 файл», «3 дня», «12 файлов», «1,5 файла». Целые, дробные и отрицательные числа, правило 11–14, разряды через неразрывный пробел.',
        h1: 'Склонение слов после чисел онлайн',
        lead: 'Введите число и три формы слова: результат согласован с числом по правилам русского языка.',
      },
      phone: {
        title: 'Форматирование телефонных номеров +7 онлайн: 8 (912) 345-67-89 → +79123456789',
        description:
          'Приведите номер +7 к формату E.164, 8 (XXX) XXX-XX-XX или +7 XXX XXX-XX-XX, узнайте тип номера, страну (Россия или Казахстан) и регион стационарного телефона. Маска при вводе.',
        h1: 'Форматирование телефонных номеров +7 онлайн',
        lead: 'Вставьте номер в любом виде: результат — номер в нужном формате, его тип, страна и регион.',
      },
      names: {
        title: 'Склонение ФИО по падежам онлайн: фамилия, имя и отчество',
        description:
          'Просклоняйте фамилию, имя и отчество во все шесть падежей: «Иванову Ивану Ивановичу». Род определяется автоматически, двойные фамилии, частицы и «оглы» учитываются.',
        h1: 'Склонение ФИО по падежам онлайн',
        lead: 'Введите фамилию, имя и отчество: таблица покажет ФИО во всех падежах.',
      },
    },
    hub: {
      soon: 'Скоро здесь появится проверка реквизитов.',
      items: {
        amount: 'Сумма прописью для счетов и договоров, с НДС в том числе или сверху.',
        plural: 'Форма слова после числа: 1 файл, 2 файла, 5 файлов, 1,5 файла.',
        phone: 'Номера +7 в формате E.164 и с маской, тип, страна и регион; маска при вводе.',
        names: 'Фамилия, имя и отчество во всех шести падежах, с определением рода.',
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
    plural: {
      number: 'Число',
      numberHint: 'Целое, дробное (1,5 или 1.5) или отрицательное',
      preset: 'Готовые формы',
      presetNone: 'Свои формы',
      forms: 'Формы слова',
      one: 'для 1',
      few: 'для 2',
      many: 'для 5',
      result: 'Результат',
      empty: 'Введите число',
      invalid:
        'Не удалось разобрать число: используйте цифры, минус и одну запятую или точку (до 15 цифр в целой части и до 6 после запятой)',
      how: [
        'Форма слова зависит от последних цифр числа: 1, 21, 101 — «файл»; 2–4, 22–24 — «файла»; 0, 5–20, 25–30 — «файлов». Числа, которые оканчиваются на 11–14, всегда получают третью форму: «11 файлов», «112 файлов», «1 013 файлов». Знак не важен: «−2 файла».',
        'Дробные числа получают вторую форму, форму для 2: «1,5 файла», «0,5 файла», «2,25 файла». Так и читается: «полтора файла», «две целых двадцать пять сотых файла».',
        'Форма согласуется с напечатанным числом. С format: true число печатается по-русски: разряды через неразрывный пробел («1 234 файла») и не больше трёх знаков после запятой. Если после округления число стало целым, форма берётся по нему: 1,0004 печатается как «1 файл».',
      ],
    },
    phone: {
      parse: 'Номер телефона',
      parseHint: 'В любом виде: 8 912 345 67 89, +7(912)3456789, 9123456789',
      result: 'Результат',
      empty: 'Введите номер',
      notFound: 'Номер не распознан',
      e164: 'E.164 (e164)',
      type: 'Тип',
      country: 'Страна',
      national: 'По России (national)',
      international: 'Международный (international)',
      mask: 'Маска (mask)',
      region: 'Регион',
      types: { mobile: 'мобильный', landline: 'стационарный', unknown: 'не определён' },
      countries: { RU: 'Россия (RU)', KZ: 'Казахстан (KZ)' },
      regionUnknown: 'не определён: код не привязан к одному региону',
      typedTitle: 'Маска при вводе',
      typed: 'Ввод с маской',
      typedHint: 'Начните вводить номер: скобки, пробелы и дефисы появятся сами',
      typedStatus: 'Значение поля',
      complete: 'номер введён полностью',
      how: [
        'Ведущая 8 и +7. Внутри страны номер пишут через 8: 8 (912) 345-67-89, а в международном виде — через код страны: +7 912 345-67-89. Это один и тот же номер, +79123456789. Десять цифр без префикса тоже принимаются: 9123456789.',
        'Лишняя восьмёрка. В формах и выгрузках встречается запись +7 8 912 345 67 89 — с кодом страны и восьмёркой сразу; лишняя 8 после +7 отбрасывается. Неполные номера, лишние цифры (например, добавочный номер) и номера других стран не распознаются.',
        'Казахстан. Код +7 общий у России и Казахстана: номера с кодами 6xx и 7xx — казахстанские (70x, 747 и 77x — мобильные, 71x и 72x — стационарные). Регион определяется только у стационарных номеров России, по коду ABC; мобильные номера переходят между регионами вместе с владельцем.',
      ],
    },
    names: {
      last: 'Фамилия',
      first: 'Имя',
      middle: 'Отчество',
      gender: 'Род',
      genderAuto: 'Определить автоматически',
      genderMale: 'Мужской',
      genderFemale: 'Женский',
      caption: 'ФИО по падежам',
      caseHead: 'Падеж',
      nameHead: 'ФИО',
      copyHead: 'Копирование',
      cases: {
        nominative: 'Именительный (кто? что?)',
        genitive: 'Родительный (кого? чего?)',
        dative: 'Дательный (кому? чему?)',
        accusative: 'Винительный (кого? что?)',
        instrumental: 'Творительный (кем? чем?)',
        prepositional: 'Предложный (о ком? о чём?)',
      },
      detected: 'Род определён автоматически',
      chosen: 'Род выбран вручную',
      male: 'мужской',
      female: 'женский',
      undetermined:
        'Род не определён: выберите его в поле «Род». Без рода фамилии на согласный, как Шмидт, не склоняются.',
      empty: 'Введите фамилию, имя или отчество',
      note: 'Результат можно скопировать в договор, доверенность или приказ.',
      how: [
        'Какие фамилии не склоняются. Не меняются фамилии на -ых и -их (Черных, Долгих), на -ко (Шевченко), -ово, -аго и на гласные (Гёте, Шоу, Ге). Фамилии на согласный вроде Шмидт склоняются у мужчин и не склоняются у женщин: «Шмидту Ивану», но «Шмидт Анне». Поэтому для таких фамилий важен род.',
        'Двойные фамилии и частицы. Каждая часть двойной фамилии склоняется отдельно: «Римского-Корсакова». Частицы ван, фон, де, тер и подобные не меняются.',
        'Оглы и кызы. Тюркские отчества с оглы, улы, кызы и гызы остаются как есть, как в официальных документах: «Мамедову Ахмеду Гусейн оглы». По ним же определяется род: оглы и улы — мужской, кызы и гызы — женский.',
        'Правила склонения — эвристика на основе открытой базы petrovich-rules (лицензия MIT). Редкие и иностранные имена могут склоняться неточно: проверяйте важные документы.',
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
    tabs: {
      amount: 'Amount in words',
      plural: 'Plurals after numbers',
      phone: 'Phones',
      names: 'Full-name declension',
    },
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
      plural: {
        title: 'Russian plural forms after numbers: 1 файл, 2 файла, 5 файлов',
        description:
          'Pick the Russian word form that agrees with a number: «1 файл», «3 дня», «12 файлов», «1,5 файла». Integers, fractions and negatives, the 11–14 rule, thousands grouped with a no-break space.',
        h1: 'Russian plural forms after numbers',
        lead: 'Enter a number and the three forms of a word: the result agrees with the number by the rules of Russian.',
      },
      phone: {
        title: 'Format Russian +7 phone numbers: 8 (912) 345-67-89 → +79123456789',
        description:
          'Normalize a +7 phone number to E.164, 8 (XXX) XXX-XX-XX or +7 XXX XXX-XX-XX, and see its type, country (Russia or Kazakhstan) and the region of a landline. An as-you-type mask too.',
        h1: 'Format Russian +7 phone numbers',
        lead: 'Paste a number written in any way: get it in every format, with its type, country and region.',
      },
      names: {
        title: 'Decline a Russian full name by case: last name, first name, patronymic',
        description:
          'Decline a Russian last name, first name and patronymic into all six cases: «Иванову Ивану Ивановичу». The gender is detected; double last names, particles and «оглы» are handled.',
        h1: 'Decline a Russian full name by case',
        lead: 'Enter a last name, a first name and a patronymic: the table shows the full name in every case.',
      },
    },
    hub: {
      soon: 'Requisites validation is coming soon.',
      items: {
        amount: 'Amounts in Russian words for invoices and contracts, VAT included or added.',
        plural: 'The word form after a number: 1 файл, 2 файла, 5 файлов, 1,5 файла.',
        phone:
          '+7 numbers in E.164 and masked formats, their type, country and region; an as-you-type mask.',
        names:
          'A Russian last name, first name and patronymic in all six cases, with the gender detected.',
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
    plural: {
      number: 'Number',
      numberHint: 'An integer, a fraction (1,5 or 1.5) or a negative number',
      preset: 'Ready-made forms',
      presetNone: 'Your own forms',
      forms: 'Word forms',
      one: 'for 1',
      few: 'for 2',
      many: 'for 5',
      result: 'Result',
      empty: 'Enter a number',
      invalid:
        'Not a number: use digits, a minus and one comma or dot (up to 15 integer and 6 fraction digits)',
      how: [
        'The form depends on the last digits of the number: 1, 21, 101 take the first form («файл»); 2–4, 22–24 the second («файла»); 0, 5–20, 25–30 the third («файлов»). Numbers ending in 11–14 always take the third form: «11 файлов», «112 файлов», «1 013 файлов». The sign does not matter: «−2 файла».',
        'Fractions take the second form, the one for 2: «1,5 файла», «0,5 файла», «2,25 файла», as the number is read aloud («полтора файла»).',
        'The form agrees with the printed number. With format: true the number is printed the Russian way: thousands grouped with a no-break space («1 234 файла») and at most three fraction digits. When rounding leaves a whole number, the form follows it: 1.0004 prints as «1 файл».',
      ],
    },
    phone: {
      parse: 'Phone number',
      parseHint: 'Written in any way: 8 912 345 67 89, +7(912)3456789, 9123456789',
      result: 'Result',
      empty: 'Enter a number',
      notFound: 'Not a recognized number',
      e164: 'E.164 (e164)',
      type: 'Type',
      country: 'Country',
      national: 'Domestic (national)',
      international: 'International (international)',
      mask: 'Mask (mask)',
      region: 'Region',
      types: { mobile: 'mobile', landline: 'landline', unknown: 'unknown' },
      countries: { RU: 'Russia (RU)', KZ: 'Kazakhstan (KZ)' },
      regionUnknown: 'unknown: the code is not tied to one region',
      typedTitle: 'As-you-type mask',
      typed: 'Masked input',
      typedHint: 'Start typing a number: brackets, spaces and dashes appear by themselves',
      typedStatus: 'Field value',
      complete: 'the number is complete',
      how: [
        'A leading 8 versus +7. Within Russia a number is written with a leading 8: 8 (912) 345-67-89; internationally, with the country code: +7 912 345-67-89. Both are the same number, +79123456789. Ten digits with no prefix are accepted too: 9123456789.',
        'The extra eight. Forms and exports often hold +7 8 912 345 67 89, with both the country code and the 8; the extra 8 after +7 is dropped. Incomplete numbers, extra digits (an extension, say) and other countries are not recognized.',
        'Kazakhstan. Russia and Kazakhstan share the +7 code: numbers with codes 6xx and 7xx are Kazakh (70x, 747 and 77x mobile, 71x and 72x landline). The region is found only for Russian landlines, by their ABC code; mobile numbers move between regions with their owners.',
      ],
    },
    names: {
      last: 'Last name',
      first: 'First name',
      middle: 'Patronymic',
      gender: 'Gender',
      genderAuto: 'Detect it',
      genderMale: 'Male',
      genderFemale: 'Female',
      caption: 'The full name by case',
      caseHead: 'Case',
      nameHead: 'Full name',
      copyHead: 'Copy',
      cases: {
        nominative: 'Nominative (кто? что?)',
        genitive: 'Genitive (кого? чего?)',
        dative: 'Dative (кому? чему?)',
        accusative: 'Accusative (кого? что?)',
        instrumental: 'Instrumental (кем? чем?)',
        prepositional: 'Prepositional (о ком? о чём?)',
      },
      detected: 'Detected gender',
      chosen: 'Gender chosen by hand',
      male: 'male',
      female: 'female',
      undetermined:
        'The gender is not determined: choose it in the «Gender» field. Without it, consonant-final last names such as Шмидт do not decline.',
      empty: 'Enter a last name, a first name or a patronymic',
      note: 'The result is Russian text by nature: it is what goes into a Russian contract, power of attorney or order.',
      how: [
        'Which last names do not decline. Last names ending in -ых and -их (Черных, Долгих), -ко (Шевченко), -ово, -аго or a vowel (Гёте, Шоу, Ге) never change. Consonant-final last names such as Шмидт decline for men and not for women: «Шмидту Ивану» but «Шмидт Анне». That is why the gender matters for them.',
        'Double last names and particles. Each part of a double last name declines on its own: «Римского-Корсакова». Particles such as ван, фон, де and тер do not change.',
        'Оглы and кызы. Turkic patronymics with оглы, улы, кызы and гызы stay as they are, as in official documents: «Мамедову Ахмеду Гусейн оглы». They also tell the gender: оглы and улы male, кызы and гызы female.',
        'The declension rules are a heuristic based on the open petrovich-rules database (MIT license). Rare and foreign names may decline imprecisely: check important documents.',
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
    notFound: {
      title: 'Page not found',
      text: 'There is no such page. Go to the tools:',
      home: 'russkit tools',
    },
  },
}
