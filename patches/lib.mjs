// 各上游补丁共用的小工具。规矩：必需的改动找不到锚点就抛错——宁可构建失败、线上停在旧版，也不产出缺了补丁的站。
import { existsSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export function makePatcher(dir, log = console.log) {
  const p = (rel) => path.join(dir, rel);
  const read = (rel) => {
    if (!existsSync(p(rel))) throw new Error(`补丁锚点缺失：找不到文件 ${rel}`);
    return readFileSync(p(rel), 'utf8');
  };
  return {
    read,
    write(rel, content) { writeFileSync(p(rel), content); log(`✓ 写入 ${rel}`); },
    edit(rel, pattern, replacement, { optional = false } = {}) {
      const src = read(rel);
      const hit = typeof pattern === 'string' ? src.includes(pattern) : pattern.test(src);
      if (pattern instanceof RegExp) pattern.lastIndex = 0; // 带 g 的正则 test 后会留下 lastIndex
      if (!hit) {
        if (optional) return log(`· 跳过（可选）：${rel} 里没有 ${pattern}`);
        throw new Error(`补丁锚点缺失：${rel} 里找不到 ${pattern}`);
      }
      writeFileSync(p(rel), src.replace(pattern, replacement));
      log(`✓ ${rel}`);
    },
    removeDir(rel) {
      if (!existsSync(p(rel))) throw new Error(`补丁锚点缺失：找不到目录 ${rel}`);
      rmSync(p(rel), { recursive: true, force: true });
      log(`✓ 删除 ${rel}`);
    },
    overwrite(rel, content) {
      read(rel); // 文件必须存在，确认上游结构没变
      writeFileSync(p(rel), content);
      log(`✓ 覆盖 ${rel}`);
    },
    /** 在给定目录与文件里找残留；checks 是 [[正则, 说明], ...]。有残留就抛错，列出全部命中。 */
    assertNoLeftovers(roots, checks, exts = /\.(tsx?|jsx?|html)$/) {
      const hits = [];
      const visit = (file) => {
        const src = readFileSync(file, 'utf8');
        for (const [re, what] of checks) if (re.test(src)) hits.push(`${path.relative(dir, file)}：${what}`);
      };
      for (const root of roots) {
        const abs = p(root);
        if (!existsSync(abs)) continue;
        if (!statSync(abs).isDirectory()) { visit(abs); continue; }
        for (const ent of readdirSync(abs, { recursive: true, withFileTypes: true })) {
          if (ent.isFile() && exts.test(ent.name)) visit(path.join(ent.parentPath, ent.name));
        }
      }
      if (hits.length) throw new Error(`补丁后仍有残留：\n  ${hits.join('\n  ')}`);
    },
  };
}

/** 让补丁脚本既能被 import（测试），也能直接 `node apply.mjs <目录>` 运行。 */
export function runIfMain(metaUrl, apply) {
  if (!process.argv[1] || path.resolve(process.argv[1]) !== fileURLToPath(metaUrl)) return;
  const dir = process.argv[2];
  if (!dir) { console.error('用法：node <补丁>/apply.mjs <上游目录>'); process.exit(2); }
  try { apply(path.resolve(dir)); } catch (e) { console.error(`✖ ${e.message}`); process.exit(1); }
}
