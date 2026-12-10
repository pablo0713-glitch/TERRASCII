import { readFile, mkdir, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
const root = fileURLToPath(new URL('../', import.meta.url));
let html = await readFile(path.join(root, 'index.html'), 'utf8');
const css = await readFile(path.join(root, 'styles/editor.css'), 'utf8');
html = html.replace('<link rel="stylesheet" href="styles/editor.css">', () => '<style>\n' + css + '</style>');
for (const file of ['selection-model', 'scene-model', 'metadata-model', 'progression-model', 'semantic-planner', 'tile-model', 'symbol-reference', 'symbol-packs', 'pack-io', 'font-settings', 'ansi-codec', 'terrain-planner', 'route-planner', 'default-palette', 'editor', 'rich-editor', 'symbol-library', 'pack-imports', 'font-tools', 'ansi-tools', 'terrain-generation', 'route-tools', 'scene-tools', 'selection-tools', 'semantic-tools']) {
  const js = await readFile(path.join(root, `src/${file}.js`), 'utf8');
  // Escape HTML script terminators even when they occur inside JS strings.
  const safe = js.replace(/<\/script/gi, '<\\/script');
  html = html.replace(`<script src="src/${file}.js"></script>`, () => `<script>\n${safe}</script>`);
}
await mkdir(path.join(root, 'dist'), { recursive: true });
await writeFile(path.join(root, 'dist/TERRASCII.html'), html);
console.log('Built dist/TERRASCII.html');
