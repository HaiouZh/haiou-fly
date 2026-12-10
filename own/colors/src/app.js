import { parseHex, hexToRgb, nearest } from './color.js';

const PAGE_SIZE = 200;
const $ = (id) => document.getElementById(id);
const state = { all: [], list: [], page: 0 };

function swatch(hex, cls = 'swatch') {
  const el = document.createElement('span');
  el.className = cls;
  el.style.background = hex; // 色块颜色是数据本身，不是界面配色
  return el;
}

function item(c) {
  const li = document.createElement('li');
  const btn = document.createElement('button');
  btn.type = 'button';
  btn.className = 'chip';
  btn.append(swatch(c.hex));
  const name = document.createElement('span');
  name.className = 'name';
  name.textContent = c.name;
  const hex = document.createElement('span');
  hex.className = 'hex ds-num';
  hex.textContent = c.hex;
  btn.append(name, hex);
  btn.addEventListener('click', () => openDetail(c));
  li.append(btn);
  return li;
}

function render() {
  const pages = Math.max(1, Math.ceil(state.list.length / PAGE_SIZE));
  state.page = Math.min(state.page, pages - 1);
  const slice = state.list.slice(state.page * PAGE_SIZE, (state.page + 1) * PAGE_SIZE);
  $('grid').replaceChildren(...slice.map(item));
  $('status').textContent = state.list.length === state.all.length
    ? `共 ${state.all.length} 个`
    : `找到 ${state.list.length} 个`;
  $('page').textContent = `${state.page + 1} / ${pages}`;
  $('prev').disabled = state.page === 0;
  $('next').disabled = state.page >= pages - 1;
}

function search() {
  const q = $('q').value.trim().toLowerCase();
  state.list = q ? state.all.filter((c) => c.name.toLowerCase().includes(q)) : state.all;
  state.page = 0;
  render();
}

function findNear() {
  const box = $('near');
  const raw = $('hex').value;
  if (raw.trim() === '') { box.hidden = true; return; }
  const hex = parseHex(raw);
  box.hidden = false;
  if (!hex) {
    box.replaceChildren(Object.assign(document.createElement('p'), {
      className: 'ds-banner ds-banner--warn',
      textContent: '这不是有效的颜色值。请输入 3 位或 6 位十六进制，比如 #3a7bd5 或 3a7。',
    }));
    return;
  }
  const n = nearest(hex, state.all);
  const yours = document.createElement('div');
  yours.className = 'near-col';
  yours.append(swatch(hex, 'swatch-md'), Object.assign(document.createElement('span'), { className: 'ds-text-caption', textContent: `你输入的 ${hex}` }));
  const found = document.createElement('div');
  found.className = 'near-col';
  const b = document.createElement('button');
  b.type = 'button';
  b.className = 'chip';
  b.append(swatch(n.hex, 'swatch-md'), Object.assign(document.createElement('span'), { className: 'name', textContent: n.name }));
  b.addEventListener('click', () => openDetail(n));
  found.append(b, Object.assign(document.createElement('span'), {
    className: 'ds-text-caption',
    textContent: n.distance === 0 ? `${n.hex}，完全一致` : `${n.hex}，RGB 距离 ${n.distance.toFixed(1)}`,
  }));
  box.replaceChildren(yours, found);
}

function openDetail(c) {
  $('d-swatch').style.background = c.hex;
  $('d-name').textContent = c.name;
  $('d-hex').textContent = c.hex;
  $('d-rgb').textContent = hexToRgb(c.hex).join(', ');
  $('d-copy').textContent = '复制 HEX';
  $('detail').showModal();
}

async function main() {
  const res = await fetch('colors.json');
  const data = await res.json();
  state.all = data.colors;
  state.list = state.all;
  $('total').textContent = state.all.length.toLocaleString('zh-CN');
  $('ver').textContent = data.version;
  render();
  let t;
  $('q').addEventListener('input', () => { clearTimeout(t); t = setTimeout(search, 120); });
  $('hex').addEventListener('input', findNear);
  $('prev').addEventListener('click', () => { state.page--; render(); scrollTo(0, 0); });
  $('next').addEventListener('click', () => { state.page++; render(); scrollTo(0, 0); });
  $('d-close').addEventListener('click', () => $('detail').close());
  $('d-copy').addEventListener('click', async () => {
    try { await navigator.clipboard.writeText($('d-hex').textContent); $('d-copy').textContent = '已复制'; }
    catch { $('d-copy').textContent = '复制失败，请手动选中'; }
  });
}

main().catch((e) => { $('status').textContent = `数据加载失败：${e.message}`; });
