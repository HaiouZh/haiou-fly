// 上传前的产物检查：Cloudflare Pages 免费版每站最多 20,000 个文件、单文件最大 25 MiB。
// 文件数留 1,000 的余量，超了直接判失败、不上传。
import { readdirSync, statSync } from 'node:fs';
import path from 'node:path';

export const MAX_FILES = 19000;
export const MAX_BYTES = 25 * 1024 * 1024;

export function checkOutput(dir, { maxFiles = MAX_FILES, maxBytes = MAX_BYTES } = {}) {
  let files = 0;
  let largest = { path: null, bytes: -1 };
  for (const ent of readdirSync(dir, { recursive: true, withFileTypes: true })) {
    if (!ent.isFile()) continue;
    files++;
    const p = path.join(ent.parentPath, ent.name);
    const bytes = statSync(p).size;
    if (bytes > largest.bytes) largest = { path: path.relative(dir, p), bytes };
  }
  if (files === 0) throw new Error(`产物目录 ${dir} 里没有文件`);
  if (files > maxFiles) throw new Error(`产物文件数 ${files} 超过上限 ${maxFiles}`);
  if (largest.bytes > maxBytes) {
    throw new Error(`产物里 ${largest.path} 有 ${largest.bytes} 字节，超过单文件上限 ${maxBytes}`);
  }
  return { files, largest };
}
