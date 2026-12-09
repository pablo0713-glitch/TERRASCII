/* ANSI SGR color art interchange. No terminal commands are executed. */
(function(root) {
  const packs = typeof module !== 'undefined' && module.exports ? require('./symbol-packs.js') : root.TerrasciiSymbolPacks;
  const palette = ['#000000','#800000','#008000','#808000','#000080','#800080','#008080','#c0c0c0','#808080','#ff0000','#00ff00','#ffff00','#0000ff','#ff00ff','#00ffff','#ffffff'];
  const cp437 = new Map(packs.find(pack => pack.id === 'cp437').symbols.filter(s => s.byte >= 128).map(s => [s.byte,s.glyph]));
  const reverseCP = new Map(Array.from(cp437, ([byte,glyph]) => [glyph,byte]));
  const ESC = '\x1b', MAX_BYTES = 2 * 1024 * 1024;
  function rgb(hex) {
    if (typeof hex !== 'string') throw new Error('ANSI colors must be RGB hex values');
    if (/^#[0-9a-f]{3}$/i.test(hex)) hex = '#' + Array.from(hex.slice(1), ch => ch + ch).join('');
    if (!/^#[0-9a-f]{6}$/i.test(hex)) throw new Error(`ANSI colors must use #RRGGBB: ${hex}`);
    return [1,3,5].map(index => parseInt(hex.slice(index,index+2),16));
  }
  function hex(values) { return '#' + values.map(value => value.toString(16).padStart(2,'0')).join(''); }
  function color256(index) {
    if (!Number.isInteger(index) || index < 0 || index > 255) throw new Error('Invalid indexed color');
    if (index < 16) return palette[index];
    if (index >= 232) return hex(Array(3).fill(8 + 10 * (index - 232)));
    const n = index - 16, cube = [0,95,135,175,215,255];
    return hex([cube[Math.floor(n / 36)],cube[Math.floor(n / 6) % 6],cube[n % 6]]);
  }
  const indexedRGB = Array.from({length:256},(_,i)=>rgb(color256(i)));
  function nearest(color, count) {
    const value = rgb(color); let best = 0, distance = Infinity;
    for (let i = 0; i < count; i++) {
      const candidate = indexedRGB[i];
      const d = candidate.reduce((sum, n, j) => sum + (n - value[j]) ** 2, 0);
      if (d < distance) { best = i; distance = d; }
    }
    return best;
  }
  function terminalWidth(glyph) {
    if (typeof glyph !== 'string' || !glyph || /[\p{Cc}\p{Cf}\ud800-\udfff]/u.test(glyph) || /\p{Extended_Pictographic}/u.test(glyph) && !/^[\u2300-\u27ff]$/u.test(glyph)) return null;
    const points = Array.from(glyph);
    if (points.length > 1 && (points.slice(1).some(ch => !/\p{M}/u.test(ch)) || /\p{M}/u.test(points[0]))) return null;
    if (/\p{M}/u.test(points[0])) return null;
    const n = points[0].codePointAt(0);
    if (n >= 0x1f000 || points.includes('\ufe0f')) return null; // emoji/astral width is deliberately conservative
    return n >= 0x1100 && (n <= 0x115f || n === 0x2329 || n === 0x232a ||
      n >= 0x2e80 && n <= 0xa4cf && n !== 0x303f || n >= 0xac00 && n <= 0xd7a3 ||
      n >= 0xf900 && n <= 0xfaff || n >= 0xfe10 && n <= 0xfe19 || n >= 0xfe30 && n <= 0xfe6f ||
      n >= 0xff00 && n <= 0xff60 || n >= 0xffe0 && n <= 0xffe6) ? 2 : 1;
  }
  function canEncode(glyph, encoding) {
    return encoding === 'utf8' || Array.from(glyph).every(ch => ch.codePointAt(0) >= 32 && ch.codePointAt(0) <= 126 || reverseCP.has(ch));
  }
  function decode(bytes, encoding = 'utf8') {
    if (bytes.byteLength > MAX_BYTES) throw new Error('ANSI files must be at most 2 MiB');
    if (encoding === 'cp437') return Array.from(bytes, byte => byte < 128 ? String.fromCharCode(byte) : cp437.get(byte)).join('');
    if (encoding !== 'utf8') throw new Error('Unknown encoding');
    try { return new TextDecoder('utf-8',{fatal:true}).decode(bytes); } catch (_) { throw new Error('Not valid UTF-8. Select CP437 if that is the file encoding.'); }
  }
  function parse(source, { foreground = '#dddddd', background = '#090b10' } = {}) {
    foreground = hex(rgb(foreground)); background = hex(rgb(background));
    let fg = foreground, bg = background, basic = null, bold = false, boldUsed = false;
    const rows = [[]]; let x = 0, maxWidth = 0, count = 0;
    const write = glyph => {
      const width = terminalWidth(glyph);
      if (!width) throw new Error('A glyph has unsupported or ambiguous terminal width');
      if (++count > 100000 || x + width > 1000 || rows.length > 1000) throw new Error('ANSI artwork exceeds the size limit');
      rows[rows.length-1].push({ x, glyph, width, foreground: basic === null ? fg : palette[basic + (bold && basic < 8 ? 8 : 0)], background: bg });
      x += width; maxWidth = Math.max(maxWidth,x);
    };
    let i = 0;
    while (i < source.length) {
      if (source[i] === ESC) {
        const match = /^\x1b\[([0-9;]{0,256})m/.exec(source.slice(i));
        if (!match) throw new Error(`Only SGR color sequences are supported (offset ${i})`);
        const parts = match[1] === '' ? ['0'] : match[1].split(';');
        for (let j = 0; j < parts.length; j++) {
          const code = Number(parts[j] || 0);
          if (code === 0) { fg = foreground; bg = background; basic = null; bold = false; }
          else if (code === 1 || code === 22) { bold = code === 1; boldUsed = true; }
          else if (code === 39) { fg = foreground; basic = null; }
          else if (code === 49) bg = background;
          else if (code >= 30 && code <= 37) basic = code - 30;
          else if (code >= 90 && code <= 97) { basic = null; fg = palette[code-90+8]; }
          else if (code >= 40 && code <= 47) bg = palette[code-40];
          else if (code >= 100 && code <= 107) bg = palette[code-100+8];
          else if (code === 38 || code === 48) {
            const mode = parts[++j]; let color;
            if (mode === '5') {
              const raw = parts[++j]; if (raw === undefined || raw === '') throw new Error('Missing indexed color');
              color = color256(Number(raw));
            } else if (mode === '2') {
              const values = parts.slice(j+1,j+4);
              if (values.length !== 3 || values.some(n => n === '' || !Number.isInteger(Number(n)) || Number(n) > 255)) throw new Error('Invalid true color');
              color = hex(values.map(Number)); j += 3;
            } else throw new Error('Unsupported extended color syntax');
            if (code === 38) { fg = color; basic = null; } else bg = color;
          } else throw new Error(`Unsupported SGR code ${code}`);
        }
        i += match[0].length; continue;
      }
      if (source[i] === '\r') {
        if (source[i+1] !== '\n') throw new Error('Carriage-return redraws are not supported');
        i++;
      }
      if (source[i] === '\n') { rows.push([]); x = 0; i++; if (rows.length > 1000) throw new Error('Too many rows'); continue; }
      if (source[i] === '\t') { const spaces = 8 - x % 8; for (let n=0;n<spaces;n++) write(' '); i++; continue; }
      if (/[\x00-\x1f\x7f-\x9f]/.test(source[i])) throw new Error(`Unsupported control at offset ${i}`);
      let end = i + 1;
      while (end < source.length && !/[\x00-\x1f\x7f-\x9f]/.test(source[end])) end++;
      for (const {segment} of new Intl.Segmenter(undefined,{granularity:'grapheme'}).segment(source.slice(i,end))) write(segment);
      i = end;
    }
    if (rows.length > 1 && !rows.at(-1).length && /\n$/.test(source)) rows.pop();
    if (!count || !maxWidth) throw new Error('No display cells found');
    if (maxWidth * rows.length > 100000) throw new Error('ANSI artwork exceeds the size limit');
    for (const row of rows) {
      let column = row.length ? row.at(-1).x + row.at(-1).width : 0;
      while (column < maxWidth) row.push({x:column++,glyph:' ',width:1,foreground,background});
    }
    return { rows, width: maxWidth, height: rows.length, boldUsed };
  }
  function encode(rows, { mode = 'true', encoding = 'utf8' } = {}) {
    if (!['true','256','16'].includes(mode) || !['utf8','cp437'].includes(encoding)) throw new Error('Unknown ANSI export mode');
    let output = ESC + '[0m', previous = '', approximated = new Set();
    const nearestColors = new Map();
    rows.forEach((row, r) => {
      if (r) output += '\r\n';
      for (const cell of row) {
        if (terminalWidth(cell.glyph) !== cell.width || !canEncode(cell.glyph, encoding)) throw new Error('Incompatible glyph or footprint');
        const colors = [hex(rgb(cell.foreground)),hex(rgb(cell.background))];
        const codes = colors.map((color,index) => {
          if (mode === 'true') return `${index ? 48 : 38};2;${rgb(color).join(';')}`;
          if (!nearestColors.has(color)) nearestColors.set(color,nearest(color,mode === '16' ? 16 : 256));
          const n = nearestColors.get(color);
          if (color256(n) !== color) approximated.add(color);
          if (mode === '256') return `${index ? 48 : 38};5;${n}`;
          return String((index ? 40 : 30) + n % 8 + (n >= 8 ? 60 : 0));
        }).join(';');
        if (codes !== previous) { output += ESC + '[' + codes + 'm'; previous = codes; }
        output += cell.glyph;
      }
    });
    output += ESC + '[0m';
    const bytes = encoding === 'utf8' ? new TextEncoder().encode(output) : Uint8Array.from(Array.from(output,ch => ch.codePointAt(0) < 128 ? ch.codePointAt(0) : reverseCP.get(ch)));
    return { output, bytes, approximated: approximated.size };
  }
  const api = Object.freeze({ palette, MAX_BYTES, rgb, color256, terminalWidth, canEncode, decode, parse, encode });
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.TerrasciiAnsi = api;
})(globalThis);
