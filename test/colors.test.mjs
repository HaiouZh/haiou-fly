import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseHex, nearest } from '../own/colors/src/color.js';

test('parseHex 接受 3 位、6 位、带不带 #、大小写、首尾空白', () => {
  assert.equal(parseHex('#FFF'), '#ffffff');
  assert.equal(parseHex('fff'), '#ffffff');
  assert.equal(parseHex('  #1a2B3c '), '#1a2b3c');
});

test('parseHex 非法输入返回 null', () => {
  assert.equal(parseHex('zzz'), null);
  assert.equal(parseHex('#12345'), null);
  assert.equal(parseHex(''), null);
  assert.equal(parseHex('#ggg'), null);
});

test('nearest 取 RGB 距离最近的命名色', () => {
  const colors = [{ name: 'Red', hex: '#ff0000' }, { name: 'Blue', hex: '#0000ff' }];
  assert.equal(nearest('#fe0101', colors).name, 'Red');
  assert.equal(nearest('#0000ff', colors).distance, 0);
});
