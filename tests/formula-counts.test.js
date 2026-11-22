/**
 * formula-counts.test.js — 對外宣稱的條數必須等於程式裡的實際條數（2026-11-22 建立，v3.12.1）
 *
 * 防的是：改了 tier 或加了公式，付費頁與文件仍寫舊數字
 * （v3.10.3 把 #79 改回 Free 後文案沒同步，v3.12.0 又在錯的數字上往上加）。
 */
'use strict';

const { test } = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const { load, INDEX_PATH } = require('./extract.js');

const { builtInFormulas } = load();
const html = fs.readFileSync(INDEX_PATH, 'utf8');
const total = builtInFormulas.length;
const pro = builtInFormulas.filter(f => f.tier === 'pro').length;
const free = total - pro;

const CLAIMS = [
  ['總數：meta／說明', /內建 (\d+) 條公式/g, total],
  ['總數：FAQ', /解鎖全部 (\d+) 條公式/g, total],
  ['總數：使用指南', /共 <strong>(\d+) 條公式/g, total],
  ['總數：路線圖', /目前 (\d+) 條，目標/g, total],
  ['Free：Pricing', /(\d+) 條基礎公式/g, free],
  ['Free：FAQ', /(\d+) 條公式與單位匯率換算/g, free],
  ['Pro：Pricing 標題', /(\d+) 條進階公式/g, pro],
  ['Pro：Pricing 方案', /(\d+) 條 Pro 公式/g, pro],
];

for (const [label, re, expected] of CLAIMS) {
  test(`index.html ${label}`, () => {
    const found = [...html.matchAll(re)].map(m => Number(m[1]));
    assert.ok(found.length > 0, '找不到這句文案：改了措辭就要一併更新這個測試');
    for (const n of found) assert.strictEqual(n, expected);
  });
}

// README 最上面那一筆代表現況；往下是歷史紀錄，不檢查
for (const file of ['README.md', 'README_EN.md']) {
  test(`${file} 最新一筆的 Free / Pro`, () => {
    const m = fs.readFileSync(path.join(__dirname, '..', file), 'utf8').match(/Free (\d+) \/ Pro (\d+)/);
    assert.ok(m, '找不到 Free N / Pro N');
    assert.strictEqual(`${m[1]}/${m[2]}`, `${free}/${pro}`);
  });
}

test('Pro 公式清單沒有被意外改動（免費文章承諾與付費牆依賴它）', () => {
  const expected = [
    24, 26, 27, 28, 34, 35, 36, 38, 42, 43, 44, 48, 49, 50, 56, 57, 58, 59, 60, 61, 62,
    78, 80, 83, 84, 85, 86, 94, 95, 96, 97, 100, 103, 104, 105, 106, 107, 108, 109, 110,
    113, 114, 116, 121,
  ];
  const actual = builtInFormulas.filter(f => f.tier === 'pro').map(f => f.id).sort((a, b) => a - b);
  assert.strictEqual(actual.join(','), expected.join(','));
});
