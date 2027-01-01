const assert = require('node:assert/strict');
const { makeProblems } = require('./problem-bank.js');
const expected = { 1: 45, 2: 45, 3: 36, 4: 36 };
for (const [mode, count] of Object.entries(expected)) {
  const list = makeProblems(Number(mode));
  assert.equal(list.length, count, `mode ${mode} count`);
  const keys = list.map(p => `${p.a}${p.op}${p.b}`);
  assert.equal(new Set(keys).size, count, `mode ${mode} has no duplicate expressions`);
  for (const p of list) {
    assert.equal(p.answer, p.op === '+' ? p.a + p.b : p.a - p.b);
    if (mode === '1') assert.ok(p.op === '+' && p.answer <= 10);
    if (mode === '2') assert.ok(p.op === '−' && p.answer >= 1 && p.answer <= 9);
    if (mode === '3') assert.ok(p.op === '+' && p.answer >= 11 && p.answer <= 18 && p.a <= 9 && p.b <= 9);
    if (mode === '4') assert.ok(p.op === '−' && p.answer >= 1 && p.answer <= 9 && p.a >= 11 && p.a <= 18);
  }
}
const mode1 = makeProblems(1).map(p => `${p.a}+${p.b}`);
assert.ok(mode1.includes('4+6') && mode1.includes('6+4'));
const mode3 = makeProblems(3).map(p => `${p.a}+${p.b}`);
assert.ok(mode3.includes('8+9') && mode3.includes('9+8'));
assert.ok(!mode3.some(p => p.includes('10')));
const mode4 = makeProblems(4).map(p => `${p.a}-${p.b}`);
assert.ok(mode4.includes('11-2') && mode4.includes('17-8') && mode4.includes('17-9') && mode4.includes('18-9'));
console.log('PASS: ①45問 ②45問 ③36問 ④36問、重複なし・条件OK・逆順足し算OK');
