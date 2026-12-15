// Declension rules for Russian last names, first names and patronymics.
//
// Derived from petrovich-rules (https://github.com/petrovich/petrovich-rules), rules.json and
// gender.json, Copyright (c) 2013 Petrovich Developers, MIT License; see the third-party notice
// in LICENSE. Reduced to suffix rules with merged duplicates and a few corrections (ADR 0023).
// python/src/russkit/names.py embeds the same strings.
//
// Format: rules are separated by `;` and tried in order; the first rule whose gender fits and one
// of whose tests matches wins. A rule is `<gender><tests>[:<mods>]`:
// - gender `m`, `f` or `a` (any, the only rules used when the gender is unknown);
// - `=` after the gender: the tests are whole words, otherwise endings;
// - tests are lower-case with `е` for `ё`, separated by `,`;
// - mods are the genitive, dative, accusative, instrumental and prepositional forms, separated by
//   `,`: each `-` removes one final letter, the rest is appended; no mods: indeclinable.

export const LAST: string =
  'a=дюма,тома,дега,люка,ферма,гамарра,петипа,шандра,скаля,каруана;' +
  'm=заяц:--йца,--йцу,--йца,--йцем,--йце;' +
  'm=вий,сой,цой,хой:-я,-ю,-я,-ем,-е;' +
  'm=грин,дарвин,регин,цин:а,у,а,ом,е;' +
  'fб,в,г,д,ж,з,й,к,л,м,н,п,р,с,т,ф,х,ц,ч,ш,щ,ъ,ь;' +
  'fска,цка:-ой,-ой,-ую,-ой,-ой;' +
  'fчая,жая,шая,щая:--ей,--ей,--ую,--ей,--ей;' +
  'fая:--ой,--ой,--ую,--ой,--ой;' +
  'fяя:--ей,--ей,--юю,--ей,--ей;' +
  'mчий,ший,щий,жий,ний:--его,--ему,--его,-м,--ем;' +
  'mобей:--ья,--ью,--ья,--ьём,--ье;' +
  'mиной,уй,ей,ай,яй,юй:-я,-ю,-я,-ем,-е;' +
  'aца:-ы,-е,-у,-ей,-е;' +
  'aия:-и,-и,-ю,-ей,-и;' +
  'aиа,аа,оа,уа,ыа,еа,юа,эа,о,е,э,и,ы,у,ю;' +
  'mрих,рн,ян,ан,йн,ен,нн,он,ун,ах,ав,ив,шток:а,у,а,ом,е;' +
  'mих,ых;' +
  'fова,ева,на:-ой,-ой,-у,-ой,-ой;' +
  'aга,ка,ха,ча,ща,жа,ша:-и,-е,-у,-ой,-е;' +
  'aа:-ы,-е,-у,-ой,-е;' +
  'mь:-я,-ю,-я,-ем,-е;' +
  'aя:-и,-е,-ю,-ей,-е;' +
  'mынец,сец,убец,ырец:--ца,--цу,--ца,--цом,--це;' +
  'mнец,мец,робец,опец:--ца,--цу,--ца,--цем,--це;' +
  'mобец,швец,ьвец:а,у,а,ем,е;' +
  'mвец:--ца,--цу,--ца,--цом,--це;' +
  'mаец,иец,еец:--йца,--йцу,--йца,--йцем,--йце;' +
  'mгой,кой:-го,-му,-го,--им,-м;' +
  'mой:-го,-му,-го,--ым,-м;' +
  'mый,кий,хий:--ого,--ому,--ого,-м,--ом;' +
  'mий:-я,-ю,-я,-ем,-и;' +
  'mц,ч,ш,щ:а,у,а,ем,е;' +
  'mв,н:а,у,а,ым,е;' +
  'mб,г,д,ж,з,к,л,м,п,р,с,т,ф,х:а,у,а,ом,е'

export const FIRST: string =
  'm=лев:--ьва,--ьву,--ьва,--ьвом,--ьве;' +
  'm=петр:---етра,---етру,---етра,---етром,---етре;' +
  'm=павел:--ла,--лу,--ла,--лом,--ле;' +
  'm=илья:-и,-е,-ю,-ёй,-е;' +
  'm=шота;' +
  'aе,и,о,у,ы,э,ю,иа,уа;' +
  'fб,в,г,д,ж,з,й,к,л,м,н,п,р,с,т,ф,х,ц,ч,ш,щ,ъ;' +
  'fь:-и,-и,,ю,-и;' +
  'mь:-я,-ю,-я,-ем,-е;' +
  'aжа,ча,ша,ща:-и,-е,-у,-ей,-е;' +
  'aга,ка,ха:-и,-е,-у,-ой,-е;' +
  'aца:-ы,-е,-у,-ей,-е;' +
  'aа:-ы,-е,-у,-ой,-е;' +
  'fия:-и,-и,-ю,-ей,-и;' +
  'aя:-и,-е,-ю,-ей,-е;' +
  'mий:-я,-ю,-я,-ем,-и;' +
  'mй:-я,-ю,-я,-ем,-е;' +
  'mж,ш,ч,щ,ц:а,у,а,ем,е;' +
  'mб,в,г,д,з,к,л,м,н,п,р,с,т,ф,х:а,у,а,ом,е'

export const MIDDLE: string = 'aмич,ьич,кич:а,у,а,ом,е;aич:а,у,а,ем,е;aна:-ы,-е,-у,-ой,-е'

// Words that stay unchanged before another word of a last name (Бонч-Бруевич, ван Бетховен).
export const PARTICLES: string =
  ' бонч абдул белиц гасан дюссар дюмон книппер корвин ван шолом тер призван мелик вар фон дер ла де да душ ле сент грум кара '

// First names whose gender their ending does not tell; androgynous names give no gender.
export const MALE_NAMES: string =
  ' никита илья кузьма фома лука савва даня саша миша гоша паша дима вова лева юра жора валера гена боря ваня петя витя митя костя толя вася федя сережа леша алеша гриша тима сеня степа яша коля леня рома кеша данила гаврила ермила мустафа иса муса шота игорь лазарь шамиль рамиль эмиль камиль наиль марсель даниэль рафаэль михаэль рауль мигель джамиль олесь алесь шарль поль '
export const FEMALE_NAMES: string =
  ' любовь руфь ассоль юдифь адель жизель гузель гюзель нинель асель рахиль эсфирь николь айгерим ширин кармен ирэн мириам марьям эстер агнес инес долорес айнур гульнур гаухар дильбар нилуфар саодат патимат рут ануш ингрид сольвейг '
export const ANDROGYNOUS_NAMES: string = ' женя валя слава шура саня '
// Last names whose ending looks gendered but is not (Дарвин, Шенгелая).
export const ANDROGYNOUS_LAST: string =
  ' дарвин грин регин цин пэйлин бова шенгелая вий сой цой хой '
