import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, writeFileSync, truncateSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { checkOutput, dropFiles } from '../scripts/lib/check-output.mjs';
import { existsSync } from 'node:fs';

function makeDir(t, nFiles) {
  const dir = mkdtempSync(path.join(tmpdir(), 'haiou-check-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  mkdirSync(path.join(dir, 'sub'));
  for (let i = 0; i < nFiles; i++) writeFileSync(path.join(dir, i % 2 ? 'sub' : '', `f${i}`), '');
  return dir;
}

test('正好 19000 个文件放行', (t) => {
  assert.equal(checkOutput(makeDir(t, 19000)).files, 19000);
});

test('19001 个文件判失败，消息带实际数', (t) => {
  assert.throws(() => checkOutput(makeDir(t, 19001)), /19001/);
});

test('dropFiles 按文件名整名匹配：删 *.zip，不误删名字里带 zip 的 js', (t) => {
  const dir = makeDir(t, 0);
  for (const f of ['a.zip', 'sub/b.zip', 'zip.js', 'c.zip.js']) writeFileSync(path.join(dir, f), 'x');
  const dropped = dropFiles(dir, ['*.zip']).map((p) => p.split(path.sep).join('/')).sort();
  assert.deepEqual(dropped, ['a.zip', 'sub/b.zip']);
  assert.equal(existsSync(path.join(dir, 'zip.js')), true);
  assert.equal(existsSync(path.join(dir, 'c.zip.js')), true);
});

test('单文件 26 MiB 判失败，消息带文件名', (t) => {
  const dir = makeDir(t, 1);
  truncateSync(path.join(dir, 'f0'), 26 * 1024 * 1024);
  assert.throws(() => checkOutput(dir), /f0/);
});
