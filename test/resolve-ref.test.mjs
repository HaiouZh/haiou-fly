import { test } from 'node:test';
import assert from 'node:assert/strict';
import { resolveRef } from '../scripts/lib/resolve-ref.mjs';

const SHA = (c) => c.repeat(40);

function fakeGh() {
  const calls = [];
  return {
    calls,
    async latestRelease(repo) { calls.push(['latestRelease', repo]); return { tag: 'v2.0.0', sha: SHA('a') }; },
    async defaultBranchHead(repo) { calls.push(['defaultBranchHead', repo]); return { branch: 'main', sha: SHA('b') }; },
    async refSha(repo, ref) { calls.push(['refSha', repo, ref]); return SHA('c'); },
  };
}
const site = (upstream) => ({ id: 'x', upstream: { repo: 'o/x', ...upstream } });

test('有 pin 时用 pin，不查最新 release 也不查分支', async () => {
  const gh = fakeGh();
  const r = await resolveRef(site({ track: 'release', pin: 'v1.9.0' }), gh);
  assert.deepEqual(r, { ref: 'v1.9.0', sha: SHA('c') });
  assert.deepEqual(gh.calls, [['refSha', 'o/x', 'v1.9.0']]);
});

test('track=release 取最新 release', async () => {
  assert.deepEqual(await resolveRef(site({ track: 'release' }), fakeGh()), { ref: 'v2.0.0', sha: SHA('a') });
});

test('track=branch 取默认分支 HEAD', async () => {
  assert.deepEqual(await resolveRef(site({ track: 'branch' }), fakeGh()), { ref: 'main', sha: SHA('b') });
});

test('查最新 release 失败时报错，不偷偷改跟分支', async () => {
  const gh = fakeGh();
  gh.latestRelease = async () => { throw new Error('404'); };
  await assert.rejects(resolveRef(site({ track: 'release' }), gh), /404/);
  assert.equal(gh.calls.some((c) => c[0] === 'defaultBranchHead'), false);
});
