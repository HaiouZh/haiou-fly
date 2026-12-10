import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, writeFileSync, truncateSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { checkOutput } from '../scripts/lib/check-output.mjs';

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

test('单文件 26 MiB 判失败，消息带文件名', (t) => {
  const dir = makeDir(t, 1);
  truncateSync(path.join(dir, 'f0'), 26 * 1024 * 1024);
  assert.throws(() => checkOutput(dir), /f0/);
});
