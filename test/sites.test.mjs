import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadSites, validateSites } from '../scripts/lib/sites.mjs';

const upstream = (over = {}) => ({
  id: 'a',
  title: 'A',
  desc: 'a',
  subdomain: 'a.haiou.fly',
  pagesProject: 'haiou-a',
  kind: 'upstream',
  license: 'MIT',
  homepage: 'https://example.com',
  upstream: { repo: 'o/a', track: 'branch' },
  build: { node: '22', install: 'npm ci', cmd: 'npm run build', out: 'dist' },
  ...over,
});

test('真实 sites.json 有 6 个站，id 固定', () => {
  const ids = loadSites().map((s) => s.id).sort();
  assert.deepEqual(ids, ['chef', 'colors', 'portal', 'tools', 'zhongguose', 'ziwei']);
});

test('子域名重复时报错并点名主机名', () => {
  const sites = [upstream(), upstream({ id: 'b', pagesProject: 'haiou-b' })];
  assert.throws(() => validateSites(sites), /a\.haiou\.fly/);
});

test('upstream 站缺 track 时报错并点名 id 与字段', () => {
  const s = upstream({ upstream: { repo: 'o/a' } });
  assert.throws(() => validateSites([s]), (e) => /\ba\b/.test(e.message) && /track/.test(e.message));
});

test('track 取值非法时报错', () => {
  const s = upstream({ upstream: { repo: 'o/a', track: 'latest' } });
  assert.throws(() => validateSites([s]), /track/);
});
