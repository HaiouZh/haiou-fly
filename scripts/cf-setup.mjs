#!/usr/bin/env node
// 一次性接线：为 sites.json 每一项建 Pages 项目、绑自定义域名、建 DNS CNAME。已存在就跳过，可重复跑。
// 需要环境变量 CLOUDFLARE_API_TOKEN（Pages 编辑 + haiou.fly 的 DNS 编辑）和 CLOUDFLARE_ACCOUNT_ID。不打印令牌。
import { loadSites } from './lib/sites.mjs';

const ZONE = 'haiou.fly';
const token = process.env.CLOUDFLARE_API_TOKEN;
const account = process.env.CLOUDFLARE_ACCOUNT_ID;
if (!token || !account) {
  console.error('需要环境变量 CLOUDFLARE_API_TOKEN 和 CLOUDFLARE_ACCOUNT_ID');
  process.exit(2);
}

async function cf(method, path, body) {
  const res = await fetch(`https://api.cloudflare.com/client/v4${path}`, {
    method,
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
    body: body ? JSON.stringify(body) : undefined,
  });
  const data = await res.json().catch(() => ({}));
  return { status: res.status, ok: res.ok && data.success !== false, data };
}

function fail(what, r) {
  const msg = (r.data.errors ?? []).map((e) => `${e.code} ${e.message}`).join('; ') || `HTTP ${r.status}`;
  throw new Error(`${what} 失败：${msg}`);
}

async function main() {
  const zones = await cf('GET', `/zones?name=${ZONE}`);
  if (!zones.ok || !zones.data.result?.length) fail(`查找 zone ${ZONE}`, zones);
  const zoneId = zones.data.result[0].id;

  for (const site of loadSites()) {
    const name = site.pagesProject;
    const host = site.subdomain;
    console.log(`\n== ${site.id}：${name} → ${host}`);

    const proj = await cf('GET', `/accounts/${account}/pages/projects/${name}`);
    if (proj.ok) console.log('· Pages 项目已存在');
    else if (proj.status === 404) {
      const r = await cf('POST', `/accounts/${account}/pages/projects`, { name, production_branch: 'main' });
      if (!r.ok) fail(`创建 Pages 项目 ${name}`, r);
      console.log('✓ 创建 Pages 项目');
    } else fail(`查询 Pages 项目 ${name}`, proj);

    const domains = await cf('GET', `/accounts/${account}/pages/projects/${name}/domains`);
    if (!domains.ok) fail(`查询 ${name} 的自定义域名`, domains);
    if (domains.data.result.some((d) => d.name === host)) console.log('· 自定义域名已绑定');
    else {
      const r = await cf('POST', `/accounts/${account}/pages/projects/${name}/domains`, { name: host });
      if (!r.ok) fail(`绑定 ${host}`, r);
      console.log('✓ 绑定自定义域名');
    }

    const target = `${name}.pages.dev`;
    const recs = await cf('GET', `/zones/${zoneId}/dns_records?name=${host}`);
    if (!recs.ok) fail(`查询 ${host} 的 DNS`, recs);
    const existing = recs.data.result;
    if (existing.some((r) => r.type === 'CNAME' && r.content === target)) console.log('· DNS CNAME 已存在');
    else if (existing.length) {
      console.log(`⚠ ${host} 已有别的记录（${existing.map((r) => `${r.type} ${r.content}`).join(', ')}），不动它，请人工处理`);
    } else {
      const r = await cf('POST', `/zones/${zoneId}/dns_records`, { type: 'CNAME', name: host, content: target, proxied: true, comment: 'haiou-fly cf-setup' });
      if (!r.ok) fail(`创建 ${host} 的 CNAME`, r);
      console.log(`✓ DNS CNAME → ${target}`);
    }
  }
  console.log('\n完成。自定义域名的证书由 Cloudflare 自动签发，通常几分钟内生效。');
}

main().catch((e) => { console.error(`\n✖ ${e.message}`); process.exit(1); });
