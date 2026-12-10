// 颜色解析与最近色查找，浏览器与 Node 通用。

/** 把用户输入规整成 "#rrggbb"（小写）；接受 3/6 位十六进制、可带 #、可有首尾空白。非法返回 null。 */
export function parseHex(input) {
  const s = String(input ?? '').trim().replace(/^#/, '');
  if (/^[0-9a-f]{3}$/i.test(s)) return '#' + [...s].map((c) => c + c).join('').toLowerCase();
  if (/^[0-9a-f]{6}$/i.test(s)) return '#' + s.toLowerCase();
  return null;
}

export function hexToRgb(hex) {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

/** 按 RGB 欧氏距离找最接近的命名色。colors 的 hex 必须已是 "#rrggbb"。 */
export function nearest(hex, colors) {
  const [r, g, b] = hexToRgb(hex);
  let best = null;
  for (const c of colors) {
    const [r2, g2, b2] = hexToRgb(c.hex);
    const d = Math.hypot(r - r2, g - g2, b - b2);
    if (!best || d < best.distance) best = { name: c.name, hex: c.hex, distance: d };
  }
  return best;
}
