// 生成颜色名百科的静态产物 dist/：页面文件 + 设计系统样式 + 规整后的颜色数据。
import { cpSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseHex } from './src/color.js';

const here = path.dirname(fileURLToPath(import.meta.url));
const dist = path.join(here, 'dist');
const require = createRequire(import.meta.url);

const pkgPath = require.resolve('color-name-list/package.json');
const { version } = JSON.parse(readFileSync(pkgPath, 'utf8'));
const raw = JSON.parse(readFileSync(path.join(path.dirname(pkgPath), 'dist/colornames.json'), 'utf8'));

const colors = [];
for (const c of raw) {
  const hex = parseHex(c.hex);
  if (hex && typeof c.name === 'string' && c.name.trim()) colors.push({ name: c.name, hex });
}
if (colors.length < 1000) throw new Error(`颜色数据只有 ${colors.length} 条，数据包格式可能变了`);

rmSync(dist, { recursive: true, force: true });
mkdirSync(dist);
cpSync(path.join(here, 'src'), dist, { recursive: true });
for (const f of ['tokens.css', 'components.css']) {
  cpSync(path.join(here, '../../vendor/design-system', f), path.join(dist, f));
}
writeFileSync(path.join(dist, 'colors.json'), JSON.stringify({ version, colors }));
console.log(`颜色名百科：${colors.length} 个颜色（color-name-list ${version}，原始 ${raw.length} 条）`);
