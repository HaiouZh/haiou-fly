// 门户页的版本信息合并：本次构建成功的站用新版本，失败的站保留上一次线上的版本，清单里已删的站去掉。

export function mergeVersions(previous, fresh, ids) {
  const keep = new Set(ids);
  const out = {};
  for (const [id, ver] of Object.entries(previous ?? {})) if (keep.has(id)) out[id] = ver;
  for (const ver of fresh) if (keep.has(ver.id)) out[ver.id] = ver;
  return out;
}
