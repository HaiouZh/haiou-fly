#!/usr/bin/env node
// 中国传统色（zerosoul/chinese-colors）的构建前补丁：node patches/zhongguose/apply.mjs <上游目录>
// 目的：去掉上游作者的 Google 广告（他的 AdSense 账号）、Google 统计、他的 ICP 备案号。
// 保留：作者的署名链接（dongdongpark）、「今日诗词」功能（会请求 v2.jinrishici.com 取一句诗，不带个人信息）。
import { makePatcher, runIfMain } from '../lib.mjs';

export function applyZhongguosePatch(dir, { log = console.log } = {}) {
  const P = makePatcher(dir, log);

  P.edit('index.html', /\s*<script\s[^>]*?src="https:\/\/pagead2\.googlesyndication\.com[^"]*"[^>]*>\s*<\/script>/, '');
  P.edit('index.html', /\s*<script async src="https:\/\/www\.googletagmanager\.com[^"]*"><\/script>\s*<script>[\s\S]*?gtag\('config'[^)]*\);\s*<\/script>/, '');
  P.overwrite('src/components/ICP.jsx', '// haiou.fly 补丁：上游的 ICP 备案号属于它自己的站点，本站不显示。\nexport default function ICP() {\n  return null;\n}\n');

  P.assertNoLeftovers(['index.html', 'src'], [
    [/googlesyndication|adsbygoogle/, '仍有 Google 广告'],
    [/googletagmanager|gtag\(/, '仍有 Google 统计'],
    [/beian\.miit|ICP备/, '仍有上游的备案号'],
  ]);
  log('中国传统色补丁完成');
}

runIfMain(import.meta.url, (dir) => applyZhongguosePatch(dir));
