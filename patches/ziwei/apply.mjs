#!/usr/bin/env node
// 紫微斗数（Renhuai123/ziwei-doushu）的构建前补丁：node patches/ziwei/apply.mjs <上游目录>
// 目的：静态导出、去掉依赖服务端的搜索页、去掉上游站点的条款页、换成本站隐私说明、去掉统计。
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { makePatcher, runIfMain } from '../lib.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));
export const SITE_URL = 'https://ziwei.haiou.fly';

export function applyZiweiPatch(dir, { log = console.log } = {}) {
  const P = makePatcher(dir, log);

  // 1. 静态导出
  P.edit('next.config.js', 'const nextConfig = {', "const nextConfig = {\n  output: 'export',\n  images: { unoptimized: true },");

  // 2. 古籍搜索页依赖服务端 searchParams，静态导出会报错：删页面，搜索框改成不渲染
  P.removeDir('app/library/search');
  P.overwrite('app/library/LibrarySearch.tsx', '// haiou.fly 补丁：静态站没有搜索结果页，搜索框不渲染。\nexport default function LibrarySearch() {\n  return null;\n}\n');

  // 3. 条款页写的是上游自己的站点：删页面和入口
  P.removeDir('app/terms');
  P.edit('app/page.tsx', /<a href="\/terms"[^>]*>服务条款<\/a>\s*\{' · '\}\s*/, '');
  P.edit('app/sitemap.ts', /^.*\$\{BASE_URL\}\/terms.*\r?\n/m, '');

  // 4. 隐私页换成本站说明
  P.overwrite('app/privacy/page.tsx', readFileSync(path.join(here, 'privacy-page.tsx'), 'utf8'));

  // 5. 去掉统计（上游有就必须去干净）
  if (/@vercel\/(analytics|speed-insights)/.test(P.read('app/layout.tsx'))) {
    P.edit('app/layout.tsx', /^import \{ Analytics \} from '@vercel\/analytics\/next';\r?\n/m, '');
    P.edit('app/layout.tsx', /^import \{ SpeedInsights \} from '@vercel\/speed-insights\/next';\r?\n/m, '');
    P.edit('app/layout.tsx', /^\s*<Analytics \/>\r?\n/m, '');
    P.edit('app/layout.tsx', /^\s*<SpeedInsights \/>\r?\n/m, '');
  }
  // 上游写死的 Bing 站长验证码属于它自己的站点
  P.edit('app/layout.tsx', "'808FFC6023A2C359B375DD860FEDA856'", "''", { optional: true });

  // 6. 站点地址（sitemap、canonical、robots 都读它）
  P.write('.env.production.local', `NEXT_PUBLIC_SITE_URL=${SITE_URL}\n`);

  // 7. 收尾断言
  P.assertNoLeftovers(['app', 'components', 'lib'], [
    [/\/library\/search/, '仍引用 /library/search'],
    [/href=["'{`]+\/terms|\$\{BASE_URL\}\/terms/, '仍引用 /terms'],
    [/@vercel\/analytics|@vercel\/speed-insights|googletagmanager|gtag\(|hm\.baidu\.com|umami|plausible\.io|clarity\.ms/, '仍有统计脚本'],
  ]);
  log('紫微斗数补丁完成');
}

runIfMain(import.meta.url, (dir) => applyZiweiPatch(dir));
