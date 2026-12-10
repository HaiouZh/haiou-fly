import { test } from 'node:test';
import assert from 'node:assert/strict';
import { cpSync, existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { applyZiweiPatch } from '../patches/ziwei/apply.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));
const fixture = path.join(here, 'fixtures/ziwei-min');
const quiet = { log: () => {} };

function copy(t) {
  const dir = mkdtempSync(path.join(tmpdir(), 'haiou-ziwei-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  cpSync(fixture, dir, { recursive: true });
  return dir;
}
const read = (dir, rel) => readFileSync(path.join(dir, rel), 'utf8');

test('补丁后：静态导出、无搜索页、无条款页、换了隐私页、无统计', (t) => {
  const dir = copy(t);
  applyZiweiPatch(dir, quiet);
  assert.match(read(dir, 'next.config.js'), /output: 'export'/);
  assert.equal(existsSync(path.join(dir, 'app/library/search')), false);
  assert.equal(existsSync(path.join(dir, 'app/terms')), false);
  assert.doesNotMatch(read(dir, 'app/page.tsx'), /\/terms/);
  // 开源版内容库为空 → 知识库栏目整体去掉，古籍库入口保留
  assert.equal(existsSync(path.join(dir, 'app/knowledge')), false);
  assert.doesNotMatch(read(dir, 'app/page.tsx'), /href="\/knowledge"/);
  assert.match(read(dir, 'app/page.tsx'), /href="\/library"/);
  assert.doesNotMatch(read(dir, 'app/sitemap.ts'), /\/terms/);
  assert.equal(read(dir, 'app/privacy/page.tsx'), readFileSync(path.join(here, '../patches/ziwei/privacy-page.tsx'), 'utf8'));
  assert.doesNotMatch(read(dir, 'app/layout.tsx'), /@vercel|<Analytics|<SpeedInsights|808FFC60/);
  // 排盘后不再把命盘数据 POST 到 /api/*
  for (const rel of ['components/InsightPanel.tsx', 'components/ChatPanel.tsx', 'app/heming/page.tsx']) {
    assert.doesNotMatch(read(dir, rel), /\bfetch\(\s*['"`]\/api\//, rel);
    assert.match(read(dir, rel), /status: 404/, rel);
  }
  assert.match(read(dir, 'app/robots.ts'), /export const dynamic = 'force-static'/);
  assert.match(read(dir, 'app/sitemap.ts'), /export const dynamic = 'force-static'/);
  assert.match(read(dir, '.env.production.local'), /NEXT_PUBLIC_SITE_URL=https:\/\/ziwei\.haiou\.fly/);
});

test('上游改了 next.config.js 的写法、锚点找不到时报错', (t) => {
  const dir = copy(t);
  writeFileSync(path.join(dir, 'next.config.js'), 'module.exports = { transpilePackages: [] };\n');
  assert.throws(() => applyZiweiPatch(dir, quiet), /next\.config\.js/);
});

test('上游换了页脚写法导致条款入口没删掉时报错', (t) => {
  const dir = copy(t);
  writeFileSync(path.join(dir, 'app/page.tsx'), 'export default () => <a href={"/terms"}>条款</a>;\n');
  assert.throws(() => applyZiweiPatch(dir, quiet), /page\.tsx/);
});
