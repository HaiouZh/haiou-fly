// 站点清单 sites.json 的读取与校验。清单是唯一事实来源，其余脚本都从这里拿站点信息。
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const KINDS = ['portal', 'upstream', 'own'];
const TRACKS = ['release', 'branch'];
const COMMON = ['id', 'title', 'desc', 'subdomain', 'pagesProject', 'kind', 'license', 'homepage'];

function need(site, obj, field, label = field) {
  if (obj == null || typeof obj[field] !== 'string' || obj[field].trim() === '') {
    throw new Error(`sites.json: 站点 ${site.id ?? '(无 id)'} 缺少字段 ${label}`);
  }
}

export function validateSites(sites) {
  if (!Array.isArray(sites) || sites.length === 0) throw new Error('sites.json: sites 必须是非空数组');
  const seen = { id: new Set(), subdomain: new Set(), pagesProject: new Set() };
  for (const s of sites) {
    for (const f of COMMON) need(s, s, f);
    if (!KINDS.includes(s.kind)) throw new Error(`sites.json: 站点 ${s.id} 的 kind=${s.kind} 不在 ${KINDS.join('|')} 里`);
    for (const key of Object.keys(seen)) {
      if (seen[key].has(s[key])) throw new Error(`sites.json: ${key} 重复：${s[key]}`);
      seen[key].add(s[key]);
    }
    if (s.kind === 'upstream') {
      need(s, s.upstream, 'repo', 'upstream.repo');
      need(s, s.upstream, 'track', 'upstream.track');
      if (!TRACKS.includes(s.upstream.track)) {
        throw new Error(`sites.json: 站点 ${s.id} 的 upstream.track=${s.upstream.track} 不在 ${TRACKS.join('|')} 里`);
      }
      if (s.upstream.pin != null) need(s, s.upstream, 'pin', 'upstream.pin');
      for (const f of ['node', 'install', 'cmd', 'out']) need(s, s.build, f, `build.${f}`);
    }
    if (s.build?.drop != null && !(Array.isArray(s.build.drop) && s.build.drop.every((g) => typeof g === 'string' && g))) {
      throw new Error(`sites.json: 站点 ${s.id} 的 build.drop 必须是非空字符串数组`);
    }
    if (s.kind === 'own') {
      for (const f of ['node', 'cmd', 'out']) need(s, s.build, f, `build.${f}`);
    }
  }
  return sites;
}

export function loadSites(file = path.join(ROOT, 'sites.json')) {
  return validateSites(JSON.parse(readFileSync(file, 'utf8')).sites);
}

export function getSite(id, sites = loadSites()) {
  const s = sites.find((x) => x.id === id);
  if (!s) throw new Error(`sites.json 里没有站点 ${id}`);
  return s;
}

/** 需要逐站构建、部署的站点（门户页单独处理）。 */
export function buildableSites(sites = loadSites()) {
  return sites.filter((s) => s.kind !== 'portal');
}
