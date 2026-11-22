/**
 * formula-submit.test.js — 按下公式視窗「計算」之後的行為（2026-11-22 建立，v3.12.1）
 *
 * 防的是：計算失敗卻關掉視窗、畫面留著上一題答案，使用者把舊數字當成這題的答案。
 * 跑的是 index.html 裡的 submitFormula()，只把 DOM 換成最小替身。
 */
'use strict';

const { test } = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const vm = require('node:vm');
const { load, extractFunction, INDEX_PATH } = require('./extract.js');

const api = load();

function submit(id, values) {
  const f = api.builtInFormulas.find(x => x.id === id);
  const els = { modalError: { textContent: '' } };
  for (const [k, v] of Object.entries(values)) els[`var_${k}`] = { value: String(v) };
  const ctx = {
    window: { currentFormulaId: id, currentFormulaExpr: f.expr, currentFormulaVars: f.vars, currentFormulaName: f.name },
    document: { getElementById: key => els[key] },
    evaluateFormula: api.evaluateFormula,
    currentDisplay: '11587.289363806956',
    displayFormula: { textContent: '上一題' },
    savedFormulas: [],
    shown: null,
    closed: false,
    formulaModal: {},
    localStorage: { setItem() {} },
    renderSaved() {},
    alert() {},
  };
  ctx.updateDisplay = () => { ctx.shown = ctx.currentDisplay; };
  ctx.closeModal = () => { ctx.closed = true; };
  vm.runInNewContext(`${extractFunction(fs.readFileSync(INDEX_PATH, 'utf8'), 'function submitFormula()')}\nsubmitFormula();`, ctx);
  return { ...ctx, error: els.modalError.textContent };
}

test('失敗時不留上一題答案', () => {
  const r = submit(47, { P: 50, E: 0 });
  assert.strictEqual(r.shown, 'Error');
  assert.strictEqual(r.displayFormula.textContent, '本益比 P/E');
});

test('失敗時視窗不關、顯示原因、不寫入歷史', () => {
  const r = submit(47, { P: 50, E: 0 });
  assert.strictEqual(r.closed, false);
  assert.match(r.error, /無法計算/);
  assert.strictEqual(r.savedFormulas.length, 0);
});

test('成功時顯示新答案、清掉錯誤、關閉視窗、寫入歷史', () => {
  const r = submit(47, { P: 60, E: 4 });
  assert.strictEqual(r.shown, '15');
  assert.strictEqual(r.error, '');
  assert.strictEqual(r.closed, true);
  assert.strictEqual(r.savedFormulas.length, 1);
});

test('0% 房貸顯示本金除以期數，不是上一題答案', () => {
  assert.strictEqual(submit(40, { P: 2400000, r: 0, n: 120 }).shown, '20000');
});
