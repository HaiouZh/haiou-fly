import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mergeVersions } from '../scripts/lib/versions.mjs';

const v = (id, sha) => ({ id, repo: `o/${id}`, ref: 'main', sha: sha.repeat(40) });

test('本次没构建成功的站保留上一次的版本', () => {
  const prev = { tools: v('tools', 'a'), chef: v('chef', 'b') };
  const r = mergeVersions(prev, [v('chef', 'c')], ['tools', 'chef']);
  assert.equal(r.tools.sha, 'a'.repeat(40));
  assert.equal(r.chef.sha, 'c'.repeat(40));
});

test('清单里已删掉的站不再保留', () => {
  const r = mergeVersions({ tools: v('tools', 'a') }, [], ['chef']);
  assert.deepEqual(Object.keys(r), []);
});

test('上一版和本次都为空时返回空对象', () => {
  assert.deepEqual(mergeVersions({}, [], ['tools']), {});
});
