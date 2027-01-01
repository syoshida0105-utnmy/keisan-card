(() => {
  'use strict';
  const bank = window.KeisanProblemBank;
  const MODES = {
    1: { name: 'たし算 その1', short: '① たし算', count: 45 },
    2: { name: 'ひき算 その1', short: '② ひき算', count: 45 },
    3: { name: 'たし算 その2', short: '③ たし算', count: 36 },
    4: { name: 'ひき算 その2', short: '④ ひき算', count: 36 }
  };
  const STORAGE_KEY = 'shimaenaga-keisan-records-v1';
  const DEBUG_STORAGE_KEY = 'shimaenaga-keisan-debug-records-v1';
  const DEBUG_PASSWORD = '3104';
  const $ = (id) => document.getElementById(id);
  const screens = ['home-screen', 'quiz-screen', 'result-screen', 'records-screen', 'record-detail-screen'];
  let state = null;
  let feedbackTimer = null;
  let clockTimer = null;

  function showScreen(id) {
    screens.forEach(screen => $(screen).classList.toggle('active', screen === id));
    window.scrollTo({ top: 0, behavior: 'instant' });
  }
  function readRecords() {
    try {
      const value = JSON.parse(localStorage.getItem(STORAGE_KEY) || '{"best":{},"history":[]}');
      return { best: value.best || {}, history: Array.isArray(value.history) ? value.history : [] };
    } catch (_) { return { best: {}, history: [] }; }
  }
  function saveRecords(records) { localStorage.setItem(STORAGE_KEY, JSON.stringify(records)); }
  function readDebugRecords() { try { const value = JSON.parse(localStorage.getItem(DEBUG_STORAGE_KEY) || '[]'); return Array.isArray(value) ? value : []; } catch (_) { return []; } }
  function formatTime(ms) {
    const seconds = Math.floor(ms / 1000);
    const minutes = Math.floor(seconds / 60);
    const rest = seconds % 60;
    if (minutes >= 100) return String(minutes).padStart(3, '0') + ':' + String(rest).padStart(2, '0');
    return String(minutes).padStart(2, '0') + ':' + String(rest).padStart(2, '0');
  }
  function currentElapsed() { return state ? Math.max(0, Date.now() - state.startedAt) : 0; }
  function setFeedback(kind, message) {
    const el = $('feedback');
    el.className = 'feedback' + (kind ? ' ' + kind : '');
    el.textContent = message || '　';
  }
  function updateClock() {
    if (state) $('elapsed').textContent = 'けいかじかん　' + formatTime(currentElapsed());
  }
  function startClock() {
    clearInterval(clockTimer);
    clockTimer = setInterval(updateClock, 250);
  }
  let debugMode = false;
  let showingDebugRecords = false;
  let logoTapCount = 0;
  let logoTapTimer = null;
  let debugUnlocked = false;
  function startMode(mode) {
    clearTimeout(feedbackTimer);
    clearInterval(clockTimer);
    const all = bank.makeProblems(mode);
    state = {
      mode,
      debug: debugMode,
      problems: bank.shuffle(all),
      index: 0,
      mistakes: 0,
      firstTryCorrect: 0,
      attemptsForCurrent: 0,
      wrongProblems: {},
      startedAt: Date.now(),
      locked: false
    };
    $('quiz-mode-label').textContent = MODES[mode].short + (state.debug ? ' 【デバッグ】' : '');
    $('debug-complete').hidden = !state.debug;
    setFeedback('', '');
    showScreen('quiz-screen');
    renderQuestion();
    startClock();
  }
  function renderQuestion() {
    if (!state) return;
    const problem = state.problems[state.index];
    $('question-title');
    $('quiz-title').textContent = `${problem.a} ${problem.op} ${problem.b} ＝ ？`;
    $('progress-label').textContent = `${state.index + 1} / ${state.problems.length}もん`;
    $('progress-fill').style.width = `${(state.index / state.problems.length) * 100}%`;
    let answers;
    if (state.mode === 1) answers = Array.from({ length: 10 }, (_, i) => i + 1); // 1〜10
    else if (state.mode === 3) answers = Array.from({ length: 9 }, (_, i) => i + 11); // 11〜19
    else answers = Array.from({ length: 9 }, (_, i) => i + 1); // 1〜9
    const grid = $('answer-grid');
    grid.replaceChildren();
    grid.classList.toggle('mode-one-grid', state.mode === 1);
    answers.forEach(answer => {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'answer-button';
      button.textContent = String(answer);
      button.dataset.answer = String(answer);
      button.setAttribute('aria-label', `答え ${answer}`);
      button.addEventListener('click', () => chooseAnswer(answer));
      grid.appendChild(button);
    });
    setFeedback('', '');
    updateClock();
  }
  function chooseAnswer(answer) {
    if (!state || state.locked) return;
    const problem = state.problems[state.index];
    if (answer !== problem.answer) {
      state.mistakes++;
      state.attemptsForCurrent++;
      const problemKey = `${problem.a}${problem.op}${problem.b}`;
      if (!state.wrongProblems[problemKey]) state.wrongProblems[problemKey] = { a: problem.a, op: problem.op, b: problem.b, answer: problem.answer, attempts: 0, wrongAnswers: [] };
      state.wrongProblems[problemKey].attempts++;
      if (!Array.isArray(state.wrongProblems[problemKey].wrongAnswers)) state.wrongProblems[problemKey].wrongAnswers = [];
      state.wrongProblems[problemKey].wrongAnswers.push(answer);
      setFeedback('wrong', `❌ おしい！「${answer}」をえらんだよ。もういちど！`);
      return;
    }
    if (state.attemptsForCurrent === 0) state.firstTryCorrect++;
    state.locked = true;
    setFeedback('correct', '⭕ せいかい！');
    [...$('answer-grid').querySelectorAll('button')].forEach(button => { button.disabled = true; });
    feedbackTimer = setTimeout(() => {
      state.index++;
      state.attemptsForCurrent = 0;
      state.locked = false;
      if (state.index >= state.problems.length) finishMode();
      else renderQuestion();
    }, 620);
  }
  function finishMode() {
    clearInterval(clockTimer);
    clearTimeout(feedbackTimer);
    const elapsedMs = state.debug ? null : currentElapsed();
    const total = state.problems.length;
    const accuracy = Math.round((state.firstTryCorrect / total) * 100);
    const record = {
      debug: !!state.debug,
      mode: state.mode,
      elapsedMs,
      accuracy,
      mistakes: state.mistakes,
      wrongProblems: Object.values(state.wrongProblems),
      wrongProblemCount: Object.keys(state.wrongProblems).length,
      total,
      date: new Date().toISOString()
    };
    let isBest = false;
    // Both modes use the same record object and mistake-capture pipeline.
    // Debug records are isolated in their own store and never affect normal bests.
    if (state.debug) {
      const debugRecords = readDebugRecords();
      debugRecords.unshift(record);
      localStorage.setItem(DEBUG_STORAGE_KEY, JSON.stringify(debugRecords.slice(0, 100)));
    } else {
      const records = readRecords();
      const oldBest = records.best[state.mode];
      isBest = !oldBest || elapsedMs < oldBest.elapsedMs || (elapsedMs === oldBest.elapsedMs && accuracy > oldBest.accuracy);
      if (isBest) records.best[state.mode] = record;
      records.history.unshift(record);
      records.history = records.history.slice(0, 100);
      saveRecords(records);
    }
    $('progress-fill').style.width = '100%';
    $('result-time').textContent = state.debug ? '記録なし' : formatTime(elapsedMs);
    $('result-accuracy').textContent = accuracy + '%';
    $('result-mistakes').textContent = state.mistakes + '回';
    $('result-count').textContent = total + '問';
    $('best-message').textContent = state.debug ? 'デバッグ記録に保存しました。通常の記録・ベスト記録には反映されません。'  : (isBest ? '🎉 この計算の最高記録を更新！' : 'さいごまで よくがんばったね！');
    showScreen('result-screen');
  }
  function renderRecords() {
    const records = readRecords();
    const debugRecords = readDebugRecords();
    $('records-view-toggle').hidden = !debugUnlocked;
    $('records-view-toggle').textContent = showingDebugRecords ? '通常の記録を見る' : `デバッグ記録を見る（${debugRecords.length}）`;
    $('best-list').hidden = showingDebugRecords;
    $('clear-records').textContent = showingDebugRecords ? 'デバッグ記録を けす' : 'きろくを けす';
    $('best-list').replaceChildren();
    Object.keys(MODES).forEach(key => {
      const best = records.best[key];
      const row = document.createElement('div');
      row.className = 'best-row';
      const no = document.createElement('span'); no.className = 'best-no'; no.textContent = key;
      const name = document.createElement('span'); name.className = 'best-name';
      const title = document.createElement('span'); title.textContent = MODES[key].name;
      const sub = document.createElement('small'); sub.textContent = best ? `正答率 ${best.accuracy}% ・まちがい ${best.mistakes}回` : 'まだチャレンジしていません';
      name.append(title, sub);
      const value = document.createElement('strong'); value.className = 'best-value'; value.textContent = best ? formatTime(best.elapsedMs) : '--:--';
      row.append(no, name, value); $('best-list').appendChild(row);
    });
    $('history-list').replaceChildren();
    const history = showingDebugRecords ? debugRecords : records.history;
    if (!history.length) {
      const empty = document.createElement('div'); empty.className = 'empty-records'; empty.textContent = 'まだ記録がないよ。まずは1回チャレンジしてみよう！'; $('history-list').appendChild(empty);
    } else {
      history.slice(0, 20).forEach(item => {
        const row = document.createElement('button'); row.type = 'button'; row.className = 'history-row';
        const info = document.createElement('div');
        const title = document.createElement('strong'); title.textContent = MODES[item.mode].name;
        const date = document.createElement('small'); date.textContent = new Date(item.date).toLocaleString('ja-JP', { year: 'numeric', month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit' });
        const missed = document.createElement('span'); missed.className = 'history-mistakes';
        missed.textContent = Number.isInteger(item.wrongProblemCount) ? `まちがえた問題 ${item.wrongProblemCount}問` : 'まちがえた問題数：旧記録のため不明';
        info.append(title, date, missed);
        const time = document.createElement('span'); time.className = 'history-time'; time.textContent = `${item.debug ? 'デバッグ' : formatTime(item.elapsedMs)}　${item.accuracy}%　›`;
        row.append(info, time); row.addEventListener('click', () => renderRecordDetail(item)); $('history-list').appendChild(row);
      });
    }
  }
  function renderRecordDetail(item) {
    const summary = $('detail-summary');
    summary.replaceChildren();
    [
      ['かかった時間', item.debug || item.elapsedMs == null ? '記録なし' : formatTime(item.elapsedMs)],
      ['正答率', `${item.accuracy}%`],
      ['まちがえた問題', Number.isInteger(item.wrongProblemCount) ? `${item.wrongProblemCount}問` : '不明']
    ].forEach(([label, value]) => {
      const cell = document.createElement('div');
      const strong = document.createElement('strong'); strong.textContent = value;
      const span = document.createElement('span'); span.textContent = label;
      cell.append(strong, span); summary.appendChild(cell);
    });
    $('detail-mistake-count').textContent = 'この回のまちがい';
    const list = $('detail-mistakes'); list.replaceChildren();
    if (!Array.isArray(item.wrongProblems)) {
      const note = document.createElement('div'); note.className = 'empty-records';
      note.textContent = 'この記録は以前のバージョンで保存されたため、まちがえた問題の詳細は残っていません。';
      list.appendChild(note);
    } else if (!item.wrongProblems.length) {
      const note = document.createElement('div'); note.className = 'detail-empty'; note.textContent = 'すばらしい！まちがえた問題はなかったよ。';
      list.appendChild(note);
    } else {
      item.wrongProblems.forEach(problem => {
        const row = document.createElement('div'); row.className = 'detail-mistake-row';
        const expression = document.createElement('strong'); expression.textContent = `${problem.a} ${problem.op} ${problem.b} ＝ ？`;
        const answers = document.createElement('span');
        const wrongAnswers = Array.isArray(problem.wrongAnswers) ? problem.wrongAnswers : [];
        answers.textContent = wrongAnswers.length
          ? `選んだ答え：${wrongAnswers.join('・')} ／ 正解：${problem.answer}`
          : `正解：${problem.answer}`;
        row.append(expression, answers); list.appendChild(row);
      });
    }
    showScreen('record-detail-screen');
  }

  $('records-view-toggle').addEventListener('click', () => { showingDebugRecords = !showingDebugRecords; renderRecords(); });
  $('debug-complete').addEventListener('click', () => {
    if (!state || !state.debug || state.locked) return;
    clearTimeout(feedbackTimer);
    state.firstTryCorrect += state.problems.length - state.index;
    state.index = state.problems.length;
    state.attemptsForCurrent = 0;
    state.locked = false;
    setFeedback('correct', 'デバッグ：のこりの問題を正解にしました');
    finishMode();
  });
  document.querySelectorAll('.mode-card').forEach(button => button.addEventListener('click', () => startMode(Number(button.dataset.mode))));
  $('records-open').addEventListener('click', () => { renderRecords(); showScreen('records-screen'); });
  $('records-back').addEventListener('click', () => showScreen('home-screen'));
  $('detail-back').addEventListener('click', () => { renderRecords(); showScreen('records-screen'); });
  $('quit-quiz').addEventListener('click', () => {
    if (confirm('このチャレンジをやめてホームにもどる？ 記録は保存されません。')) {
      clearInterval(clockTimer); clearTimeout(feedbackTimer); state = null; showScreen('home-screen');
    }
  });
  $('retry-mode').addEventListener('click', () => startMode(state.mode));
  $('home-from-result').addEventListener('click', () => { state = null; showScreen('home-screen'); });
  $('clear-records').addEventListener('click', () => {
    if (showingDebugRecords) { if (confirm('デバッグ記録をすべて消す？')) localStorage.removeItem(DEBUG_STORAGE_KEY); }
    else if (confirm('保存した最高記録と履歴をすべて消す？')) localStorage.removeItem(STORAGE_KEY);
    renderRecords();
  });

  // Hidden developer entry: tap the small brand bird five times within 10 seconds.
  $('debug-entry').addEventListener('click', event => {
    event.preventDefault();
    logoTapCount++;
    clearTimeout(logoTapTimer);
    logoTapTimer = setTimeout(() => { logoTapCount = 0; }, 10000);
    if (logoTapCount >= 5) {
      logoTapCount = 0; clearTimeout(logoTapTimer);
      const entered = window.prompt('デバッグ用パスワード');
      if (entered === DEBUG_PASSWORD) {
        debugUnlocked = true; debugMode = true; showingDebugRecords = true;
        alert('デバッグモードを有効にしました。記録画面からデバッグ記録を確認できます。');
      } else if (entered !== null) alert('パスワードが違います。');
    }
  });
  if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
    window.addEventListener('load', () => navigator.serviceWorker.register('./sw.js').catch(() => {}));
  }
})();
