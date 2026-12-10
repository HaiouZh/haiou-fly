import { test } from 'node:test';
import assert from 'node:assert/strict';
import { cpSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { applyZhongguosePatch } from '../patches/zhongguose/apply.mjs';

const fixture = path.join(path.dirname(fileURLToPath(import.meta.url)), 'fixtures/zhongguose-min');
const quiet = { log: () => {} };

function copy(t) {
  const dir = mkdtempSync(path.join(tmpdir(), 'haiou-zgs-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  cpSync(fixture, dir, { recursive: true });
  return dir;
}

test('补丁后没有广告、统计和上游备案号，应用入口还在', (t) => {
  const dir = copy(t);
  applyZhongguosePatch(dir, quiet);
  const html = readFileSync(path.join(dir, 'index.html'), 'utf8');
  assert.doesNotMatch(html, /googlesyndication|googletagmanager|gtag/);
  assert.match(html, /<script type="module" src="\/src\/main\.tsx"><\/script>/);
  assert.doesNotMatch(readFileSync(path.join(dir, 'src/components/ICP.jsx'), 'utf8'), /ICP备|beian/);
});

test('上游换了广告脚本的写法、正则没删掉时报错', (t) => {
  const dir = copy(t);
  const f = path.join(dir, 'index.html');
  writeFileSync(f, readFileSync(f, 'utf8').replace(/src="(https:\/\/pagead2[^"]*)"/, "src='$1'"));
  assert.throws(() => applyZhongguosePatch(dir, quiet), /广告|googlesyndication/);
});
