(() => {
  'use strict';
  const bank = window.KeisanProblemBank;
  const MODES = {
    1: { name: 'たし算 その1', short: '① たし算', count: 45 },
    2: { name: 'ひき算 その1', short: '② ひき算', count: 45 },
    3: { name: 'たし算 その2', short: '③ たし算', count: 54 },
    4: { name: 'ひき算 その2', short: '④ ひき算', count: 36 }
  };
  const STORAGE_KEY = 'shimaenaga-keisan-records-v1';
  const $ = (id) => document.getElementById(id);
  const screens = ['home-screen', 'quiz-screen', 'result-screen', 'records-screen'];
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
  function startMode(mode) {
    clearTimeout(feedbackTimer);
    clearInterval(clockTimer);
    const all = bank.makeProblems(mode);
    state = {
      mode,
      problems: bank.shuffle(all),
      index: 0,
      mistakes: 0,
      firstTryCorrect: 0,
      attemptsForCurrent: 0,
      startedAt: Date.now(),
      locked: false
    };
    $('quiz-mode-label').textContent = MODES[mode].short;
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
    if (state.mode === 1) answers = Array.from({ length: 9 }, (_, i) => i + 2); // 2〜10
    else if (state.mode === 3) answers = Array.from({ length: 9 }, (_, i) => i + 11); // 11〜19
    else answers = Array.from({ length: 9 }, (_, i) => i + 1); // 1〜9
    const grid = $('answer-grid');
    grid.replaceChildren();
    answers.forEach(answer => {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'answer-button';
      button.textContent = String(answer);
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
      setFeedback('wrong', '❌ おしい！ もういちど');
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
    const elapsedMs = currentElapsed();
    const total = state.problems.length;
    const accuracy = Math.round((state.firstTryCorrect / total) * 100);
    const record = {
      mode: state.mode,
      elapsedMs,
      accuracy,
      mistakes: state.mistakes,
      total,
      date: new Date().toISOString()
    };
    const records = readRecords();
    const oldBest = records.best[state.mode];
    const isBest = !oldBest || elapsedMs < oldBest.elapsedMs || (elapsedMs === oldBest.elapsedMs && accuracy > oldBest.accuracy);
    if (isBest) records.best[state.mode] = record;
    records.history.unshift(record);
    records.history = records.history.slice(0, 100);
    saveRecords(records);
    $('progress-fill').style.width = '100%';
    $('result-time').textContent = formatTime(elapsedMs);
    $('result-accuracy').textContent = accuracy + '%';
    $('result-mistakes').textContent = state.mistakes + '回';
    $('result-count').textContent = total + '問';
    $('best-message').textContent = isBest ? '🎉 この計算の最高記録を更新！' : 'さいごまで よくがんばったね！';
    showScreen('result-screen');
  }
  function renderRecords() {
    const records = readRecords();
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
    if (!records.history.length) {
      const empty = document.createElement('div'); empty.className = 'empty-records'; empty.textContent = 'まだ記録がないよ。まずは1回チャレンジしてみよう！'; $('history-list').appendChild(empty);
    } else {
      records.history.slice(0, 20).forEach(item => {
        const row = document.createElement('div'); row.className = 'history-row';
        const info = document.createElement('div');
        const title = document.createElement('strong'); title.textContent = MODES[item.mode].name;
        const date = document.createElement('small'); date.textContent = new Date(item.date).toLocaleString('ja-JP', { year: 'numeric', month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit' });
        info.append(title, date);
        const time = document.createElement('span'); time.className = 'history-time'; time.textContent = `${formatTime(item.elapsedMs)}　${item.accuracy}%`;
        row.append(info, time); $('history-list').appendChild(row);
      });
    }
  }
  document.querySelectorAll('.mode-card').forEach(button => button.addEventListener('click', () => startMode(Number(button.dataset.mode))));
  $('records-open').addEventListener('click', () => { renderRecords(); showScreen('records-screen'); });
  $('records-back').addEventListener('click', () => showScreen('home-screen'));
  $('quit-quiz').addEventListener('click', () => {
    if (confirm('このチャレンジをやめてホームにもどる？ 記録は保存されません。')) {
      clearInterval(clockTimer); clearTimeout(feedbackTimer); state = null; showScreen('home-screen');
    }
  });
  $('retry-mode').addEventListener('click', () => startMode(state.mode));
  $('home-from-result').addEventListener('click', () => { state = null; showScreen('home-screen'); });
  $('clear-records').addEventListener('click', () => {
    if (confirm('保存した最高記録と履歴をすべて消す？')) { localStorage.removeItem(STORAGE_KEY); renderRecords(); }
  });
  if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
    window.addEventListener('load', () => navigator.serviceWorker.register('./sw.js').catch(() => {}));
  }
})();
