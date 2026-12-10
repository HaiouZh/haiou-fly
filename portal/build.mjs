#!/usr/bin/env node
// 生成门户页：node portal/build.mjs --previous <url|文件|none> --versions-dir <目录>
// 取上一版线上的 versions.json → 合并本次各站的 <id>.version.json → 按 sites.json 生成 out/portal/。
import { cpSync, existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { parseArgs } from 'node:util';
import { ROOT, loadSites, buildableSites } from '../scripts/lib/sites.mjs';
import { mergeVersions } from '../scripts/lib/versions.mjs';

const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

async function loadPrevious(src) {
  if (!src || src === 'none') return {};
  try {
    if (/^https?:\/\//.test(src)) {
      const res = await fetch(src, { headers: { 'Cache-Control': 'no-cache' } });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return await res.json();
    }
    return JSON.parse(readFileSync(src, 'utf8'));
  } catch (e) {
    console.warn(`⚠ 取不到上一版 versions.json（${e.message}），按空处理`);
    return {};
  }
}

function loadFresh(dir) {
  if (!existsSync(dir)) return [];
  return readdirSync(dir, { recursive: true })
    .filter((f) => String(f).endsWith('.version.json'))
    .map((f) => JSON.parse(readFileSync(path.join(dir, String(f)), 'utf8')));
}

function card(site, ver) {
  const source = site.kind === 'upstream' && ver
    ? `<a class="src ds-num" href="https://github.com/${esc(ver.repo)}/tree/${esc(ver.sha)}">${esc(ver.repo)}@${esc(ver.sha.slice(0, 7))}</a>`
    : `<a class="src" href="${esc(site.homepage)}">${esc(site.kind === 'own' ? '数据与源码' : site.homepage.replace('https://github.com/', ''))}</a>`;
  return `
      <li class="ds-card site">
        <a class="go" href="https://${esc(site.subdomain)}">
          <span class="ds-text-h2">${esc(site.title)}</span>
          <span class="host ds-text-caption">${esc(site.subdomain)}</span>
        </a>
        <p class="desc">${esc(site.desc)}</p>
        <p class="meta ds-text-caption">${esc(site.license)} · ${source}</p>
      </li>`;
}

async function main() {
  const { values } = parseArgs({ options: { previous: { type: 'string', default: 'none' }, 'versions-dir': { type: 'string', default: 'out' } } });
  const sites = loadSites();
  const listed = buildableSites(sites);
  const versions = mergeVersions(await loadPrevious(values.previous), loadFresh(path.resolve(values['versions-dir'])), listed.map((s) => s.id));

  const out = path.join(ROOT, 'out', 'portal');
  rmSync(out, { recursive: true, force: true });
  mkdirSync(out, { recursive: true });
  const tpl = readFileSync(path.join(ROOT, 'portal/src/index.html'), 'utf8');
  const html = tpl
    .replace('<!--CARDS-->', listed.map((s) => card(s, versions[s.id])).join(''))
    .replace('<!--YEAR-->', String(new Date().getUTCFullYear()));
  writeFileSync(path.join(out, 'index.html'), html);
  writeFileSync(path.join(out, 'versions.json'), JSON.stringify(versions, null, 2) + '\n');
  cpSync(path.join(ROOT, 'portal/src/style.css'), path.join(out, 'style.css'));
  for (const f of ['tokens.css', 'components.css']) cpSync(path.join(ROOT, 'vendor/design-system', f), path.join(out, f));
  console.log(`门户页：${listed.length} 张卡片，${Object.keys(versions).length} 个站有版本信息 → out/portal/`);
}

main().catch((e) => { console.error(`✖ ${e.message}`); process.exit(1); });
