/* Problem bank. CommonJS export is included so the bank can be verified with Node.js. */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  if (root) root.KeisanProblemBank = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';
  function makeProblems(mode) {
    const problems = [];
    const add = (a, op, b) => problems.push({ a, op, b, answer: op === '+' ? a + b : a - b });
    if (mode === 1) {
      for (let a = 1; a <= 9; a++) for (let b = 1; b <= 9; b++) if (a + b <= 10) add(a, '+', b);
    } else if (mode === 2) {
      for (let a = 1; a <= 9; a++) for (let b = 1; b <= 9; b++) if (a - b >= 1 && a - b <= 9) add(a, '−', b);
      for (let b = 1; b <= 9; b++) add(10, '−', b);
    } else if (mode === 3) {
      for (let a = 1; a <= 9; a++) for (let b = 1; b <= 9; b++) if (a + b >= 11 && a + b <= 19) add(a, '+', b);
      for (let n = 1; n <= 9; n++) { add(10, '+', n); add(n, '+', 10); }
    } else if (mode === 4) {
      for (let a = 11; a <= 18; a++) for (let b = 1; b <= 9; b++) if (a - b >= 1 && a - b <= 9) add(a, '−', b);
    } else {
      throw new Error('Unknown mode: ' + mode);
    }
    return problems;
  }
  function shuffle(items, random) {
    const result = items.slice();
    const rand = random || Math.random;
    for (let i = result.length - 1; i > 0; i--) {
      const j = Math.floor(rand() * (i + 1));
      [result[i], result[j]] = [result[j], result[i]];
    }
    return result;
  }
  return { makeProblems, shuffle };
});
