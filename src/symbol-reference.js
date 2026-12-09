const SYMBOL_REFERENCE_GROUPS = [
  {
    name: 'Terrain & Ground',
    items: [
      ['.', 'open ground'], [',', 'grit'], [';', 'scrub'], [':', 'rough soil'],
      ['_', 'flat ground'], ['-', 'dry ground'], ['=', 'packed earth'], ['~', 'water'],
      ['^', 'peak'], ['A', 'high ridge'], ['n', 'low hill'], ['m', 'rolling hills'],
      ['∴', 'badlands'], ['≡', 'swamp'],
    ],
  },
  {
    name: 'Vegetation',
    items: [
      ['"', 'grass'], ["'", 'sprout'], ['`', 'seedling'], ['*', 'brush'],
      ['+', 'thicket'], ['T', 'large tree'], ['t', 'small tree'], ['Y', 'forked tree'],
      ['♣', 'broad canopy'], ['♠', 'dark canopy'], ['♧', 'pale canopy'], ['%', 'dense growth'],
      ['↑', 'pine'],
    ],
  },
  {
    name: 'Water & Weather',
    items: [
      ['~', 'ripples'], ['≈', 'waves'], ['≋', 'current'], ['░', 'mist'],
      ['▒', 'rain'], ['▓', 'heavy rain'], ['☼', 'sun'], ['☾', 'moon'],
      ['☁', 'cloud'], ['☂', 'storm'], ['∿', 'stream'], ['≈', 'shore water'],
    ],
  },
  {
    name: 'Stone & Caverns',
    items: [
      ['#', 'stone wall'], ['O', 'boulder'], ['o', 'stone'], ['0', 'round stone'],
      ['@', 'notable stone'], ['◆', 'crystal'], ['◇', 'pale crystal'], ['▲', 'outcrop'],
      ['▼', 'sink'], ['■', 'block'], ['□', 'hollow block'], ['·', 'cave floor'],
    ],
  },
  {
    name: 'Paths & Structures',
    items: [
      ['+', 'crossing'], ['-', 'horizontal path'], ['|', 'vertical path'], ['/', 'diagonal path'],
      ['\\', 'diagonal path'], ['=', 'road'], ['═', 'wide road'], ['║', 'wide road'],
      ['╬', 'junction'], ['╔', 'corner'], ['╗', 'corner'], ['╚', 'corner'],
      ['╝', 'corner'], ['H', 'house'], ['M', 'market'], ['W', 'wall'],
    ],
  },
  {
    name: 'Markers & Features',
    items: [
      ['!', 'warning'], ['?', 'unknown'], ['x', 'mark'], ['X', 'major mark'],
      ['$', 'resource'], ['&', 'cluster'], ['@', 'point of interest'], ['¤', 'relic'],
      ['†', 'grave'], ['‡', 'monument'], ['⌂', 'dwelling'], ['⌘', 'site'],
    ],
  },
  {
    name: 'Simple Shading',
    items: [
      [' ', 'space'], ['.', 'light scatter'], ['·', 'dot'], [':', 'speckle'],
      ['░', 'light shade'], ['▒', 'medium shade'], ['▓', 'dark shade'], ['█', 'solid'],
      ['▴', 'small rise'], ['▾', 'small dip'], ['▪', 'small block'], ['▫', 'small hollow'],
    ],
  },
];

const ASCII_CODE_NAMES = {
  32: 'Space',
  33: 'Exclamation mark',
  34: 'Double quote',
  35: 'Number sign',
  36: 'Dollar sign',
  37: 'Percent sign',
  38: 'Ampersand',
  39: 'Apostrophe',
  40: 'Left parenthesis',
  41: 'Right parenthesis',
  42: 'Asterisk',
  43: 'Plus sign',
  44: 'Comma',
  45: 'Hyphen-minus',
  46: 'Period',
  47: 'Slash',
  48: 'Digit zero',
  57: 'Digit nine',
  58: 'Colon',
  59: 'Semicolon',
  60: 'Less-than sign',
  61: 'Equals sign',
  62: 'Greater-than sign',
  63: 'Question mark',
  64: 'At sign',
  91: 'Left square bracket',
  92: 'Backslash',
  93: 'Right square bracket',
  94: 'Caret',
  95: 'Underscore',
  96: 'Grave accent',
  123: 'Left curly brace',
  124: 'Vertical bar',
  125: 'Right curly brace',
  126: 'Tilde',
};

const PRINTABLE_ASCII_GROUPS = [
  { name: 'ASCII 32-47: Space & Punctuation', start: 32, end: 47 },
  { name: 'ASCII 48-64: Digits & Punctuation', start: 48, end: 64 },
  { name: 'ASCII 65-90: Uppercase Letters', start: 65, end: 90 },
  { name: 'ASCII 91-96: Brackets & Marks', start: 91, end: 96 },
  { name: 'ASCII 97-122: Lowercase Letters', start: 97, end: 122 },
  { name: 'ASCII 123-126: Braces & Tilde', start: 123, end: 126 },
].map(group => ({
  name: group.name,
  items: Array.from({ length: group.end - group.start + 1 }, (_, i) => {
    const code = group.start + i;
    const symbol = String.fromCharCode(code);
    const label = ASCII_CODE_NAMES[code] || (code >= 48 && code <= 57
      ? `Digit ${symbol}`
      : code >= 65 && code <= 90
        ? `Uppercase ${symbol}`
        : code >= 97 && code <= 122
          ? `Lowercase ${symbol}`
          : `ASCII ${code}`);
    return [symbol, `${code} / 0x${code.toString(16).toUpperCase().padStart(2, '0')} / ${label}`];
  }),
}));

function curatedSymbolLabels() {
  const labels = new Map();
  SYMBOL_REFERENCE_GROUPS.forEach(group => {
    group.items.forEach(([symbol, label]) => {
      if (!labels.has(symbol)) labels.set(symbol, []);
      const list = labels.get(symbol);
      if (!list.includes(label)) list.push(label);
    });
  });
  return labels;
}

const CURATED_SYMBOL_LABELS = curatedSymbolLabels();
const PRINTABLE_ASCII_SYMBOLS = new Set(PRINTABLE_ASCII_GROUPS.flatMap(group =>
  group.items.map(([symbol]) => symbol)));
const ADDITIONAL_CURATED_SYMBOLS = Array.from(CURATED_SYMBOL_LABELS.entries())
  .filter(([symbol]) => !PRINTABLE_ASCII_SYMBOLS.has(symbol))
  .sort(([a], [b]) => a.localeCompare(b))
  .map(([symbol, labels]) => [symbol, labels.join(' / ')]);

const COMPLETE_SYMBOL_REFERENCE_GROUPS = [
  ...PRINTABLE_ASCII_GROUPS,
  {
    name: 'Additional Curated Symbols',
    items: ADDITIONAL_CURATED_SYMBOLS,
  },
];

