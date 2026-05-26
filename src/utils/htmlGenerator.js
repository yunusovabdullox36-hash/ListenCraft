import { toStudentQuestions, toAnswerKey, encodeAnswerKey } from './questionExport.js';

const escapeHtml = (value = '') =>
  String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');

const normalize = (value = '') => String(value).trim().toLowerCase();

export const generateHTML = (test, options = {}) => {
  const {
    title = 'ListenCraft Test',
    instructions = '',
    questions = [],
    settings = {},
    audioName = '',
  } = test;

  const { audioDataUri = null } = options;
  const hasEmbeddedAudio = Boolean(audioDataUri);
  const audioSrc = hasEmbeddedAudio ? audioDataUri : escapeHtml(audioName);

  const safeTitle = escapeHtml(title);
  const safeInstructions = escapeHtml(instructions);
  const safeAudioName = escapeHtml(audioName);
  const studentQuestions = toStudentQuestions(questions);
  const studentQuestionsJSON = JSON.stringify(studentQuestions);
  const encodedAnswerKey = encodeAnswerKey(toAnswerKey(questions));
  const settingsJSON = JSON.stringify(settings);
  const totalPoints = questions.reduce((sum, question) => sum + (parseInt(question.points, 10) || 0), 0);

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${safeTitle} - ListenCraft Test</title>
  <style>
    :root {
      --primary: #3d7fff;
      --primary-dark: #1e3260;
      --bg: #070c1a;
      --card: #142040;
      --border: #1e3260;
      --text: #e2ecff;
      --secondary: #7a9cc8;
      --success: #00d68f;
      --error: #ff4757;
    }
    * { box-sizing: border-box; }
    body {
      margin: 0;
      padding: 20px;
      background: var(--bg);
      color: var(--text);
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Arial, sans-serif;
      line-height: 1.6;
    }
    .container { width: 100%; max-width: 820px; margin: 0 auto; }
    .header {
      margin-bottom: 24px;
      padding: 32px 24px;
      border-radius: 18px;
      background: linear-gradient(135deg, var(--primary), var(--primary-dark));
      text-align: center;
    }
    h1 { margin: 0; font-size: clamp(1.25rem, 4vw, 1.75rem); word-break: break-word; }
    .stats { display: flex; flex-wrap: wrap; justify-content: center; gap: 10px 18px; margin-top: 12px; font-weight: 700; font-size: clamp(0.8rem, 2.5vw, 1rem); }
    .panel, .question-card, #results {
      margin-bottom: 18px;
      padding: 22px;
      border: 1px solid var(--border);
      border-radius: 16px;
      background: var(--card);
    }
    .label { display: block; margin-bottom: 8px; color: var(--primary); font-size: 12px; font-weight: 800; text-transform: uppercase; }
    audio { width: 100%; }
    .question-header { display: flex; justify-content: space-between; margin-bottom: 14px; color: var(--secondary); font-size: 13px; font-weight: 800; }
    .question-text { margin-bottom: 16px; color: #fff; font-size: 18px; font-weight: 700; }
    .option {
      display: flex;
      align-items: center;
      gap: 12px;
      width: 100%;
      margin-bottom: 10px;
      padding: 14px;
      border: 1.5px solid var(--border);
      border-radius: 12px;
      background: rgba(255,255,255,0.03);
      color: var(--text);
      cursor: pointer;
      text-align: left;
    }
    .option.selected { border-color: var(--primary); background: var(--primary); color: #fff; }
    .option-letter {
      width: 30px;
      height: 30px;
      border-radius: 15px;
      background: rgba(255,255,255,0.12);
      display: inline-flex;
      align-items: center;
      justify-content: center;
      font-weight: 800;
    }
    input, textarea, select {
      width: 100%;
      padding: 14px;
      border: 1.5px solid var(--border);
      border-radius: 12px;
      background: #0a1229;
      color: var(--text);
      font-size: 16px;
    }
    .btn {
      width: 100%;
      padding: 16px 20px;
      border: 0;
      border-radius: 12px;
      background: var(--primary);
      color: #fff;
      font-size: 17px;
      font-weight: 800;
      cursor: pointer;
    }
    .timer {
      position: sticky;
      top: 12px;
      z-index: 10;
      width: max-content;
      margin-left: auto;
      margin-bottom: 12px;
      padding: 10px 16px;
      border-radius: 999px;
      background: var(--error);
      color: #fff;
      font-family: monospace;
      font-size: 18px;
      font-weight: 800;
    }
    .match-row, .order-item { display: grid; grid-template-columns: 1fr auto 1fr; gap: 12px; align-items: center; margin-bottom: 12px; }
    .order-item { grid-template-columns: 64px 1fr; }
    #results { display: none; text-align: center; }
    .score-value { font-size: 52px; font-weight: 900; }
    @media (max-width: 560px) {
      body { padding: 12px; }
      .header { padding: 24px 16px; }
      .panel, .question-card { padding: 16px; }
      .question-text { font-size: 16px; }
      .match-row { grid-template-columns: 1fr; }
      .match-row > *:nth-child(2) { display: none; }
      .order-item { grid-template-columns: 52px 1fr; }
    }
    @media (min-width: 900px) {
      body { padding: 28px; }
    }
  </style>
</head>
<body>
  <div class="container">
    <div id="timer-display" class="timer" style="display:none">00:00</div>

    <div class="header">
      <h1>${safeTitle}</h1>
      <div class="stats">
        <span>${questions.length} questions</span>
        <span>${totalPoints} points</span>
      </div>
    </div>

    ${safeInstructions ? `<div class="panel"><span class="label">Instructions</span>${safeInstructions}</div>` : ''}

    ${safeAudioName || hasEmbeddedAudio ? `<div class="panel" id="audio-panel">
      <span class="label">Audio material</span>
      <audio controls id="main-audio" preload="metadata">
        <source src="${audioSrc}" type="audio/mpeg">
        Your browser does not support the audio element.
      </audio>
      ${hasEmbeddedAudio ? '' : `<p style="color: var(--secondary); font-size: 13px;">Place the audio file (${safeAudioName}) in the same folder as this HTML, or re-export from ListenCraft to embed audio.</p>`}
    </div>` : ''}

    <div id="questions-list"></div>
    <button class="btn" id="submit-btn" onclick="gradeQuiz()">Submit Test</button>

    <div id="results">
      <div class="score-value" id="score-display">0%</div>
      <h2 id="score-msg">Result</h2>
      <p id="detailed-score" style="color: var(--secondary);"></p>
      <button class="btn" onclick="location.reload()">Try Again</button>
    </div>
  </div>

  <script>
    const questions = ${studentQuestionsJSON};
    const settings = ${settingsJSON};
    const answers = {};
    let timeLeft = settings.timer ? Math.max(1, Number(settings.timeLimit || 1)) * 60 : null;

    function loadAnswerKey() {
      const raw = atob('${encodedAnswerKey}');
      const json = decodeURIComponent(escape(raw));
      return JSON.parse(json);
    }
    const answerKey = loadAnswerKey();

    function escapeHtml(value) {
      return String(value ?? '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
    }

    function normalize(value) {
      return String(value ?? '').trim().toLowerCase();
    }

    function hashValue(value) {
      const str = 'listencraft_grade_v1' + String(value ?? '');
      let h1 = 0x811c9dc5;
      let h2 = 0x01000193;
      for (let i = 0; i < str.length; i += 1) {
        const ch = str.charCodeAt(i);
        h1 = Math.imul(h1 ^ ch, 0x01000193);
        h2 = Math.imul(h2 ^ ch, 0x01000193);
      }
      return (h1 >>> 0).toString(36) + (h2 >>> 0).toString(36);
    }

    function orderSubmissionHash(answerObj) {
      const ranked = Object.entries(answerObj || {})
        .filter(([, rank]) => rank > 0)
        .sort((a, b) => Number(a[1]) - Number(b[1]))
        .map(([item]) => item);
      return hashValue(ranked.join('\\u001f'));
    }

    function setAnswer(index, value) {
      answers[index] = value;
    }

    function renderQuestions() {
      const list = document.getElementById('questions-list');
      list.innerHTML = '';

      questions.forEach((q, i) => {
        const card = document.createElement('section');
        card.className = 'question-card';
        let html = \`
          <div class="question-header">
            <span>Question \${i + 1}</span>
            <span>\${escapeHtml(q.points || 0)} points</span>
          </div>
          <div class="question-text">\${escapeHtml(q.text)}</div>
        \`;

        if (q.type === 'MCQ') {
          html += (q.options || []).map((opt, j) => \`
            <button class="option" type="button" id="q\${i}-opt\${j}" onclick="selectMCQ(\${i}, \${j})">
              <span class="option-letter">\${String.fromCharCode(65 + j)}</span>
              <span>\${escapeHtml(opt)}</span>
            </button>
          \`).join('');
        } else if (q.type === 'T/F') {
          html += \`
            <button class="option" type="button" id="q\${i}-true" onclick="selectTF(\${i}, true)">TRUE</button>
            <button class="option" type="button" id="q\${i}-false" onclick="selectTF(\${i}, false)">FALSE</button>
          \`;
        } else if (q.type === 'Fill' || q.type === 'Short') {
          html += \`<input type="text" placeholder="Type your answer" oninput="setAnswer(\${i}, this.value)">\`;
        } else if (q.type === 'Match') {
          const choices = q.choices || [];
          html += (q.pairs || []).map((pair, j) => \`
            <div class="match-row">
              <div>\${escapeHtml(pair.left)}</div>
              <div>-></div>
              <select onchange="updateMatch(\${i}, \${j}, this.value)">
                <option value="">Select</option>
                \${choices.map((choice) => \`<option value="\${escapeHtml(choice)}">\${escapeHtml(choice)}</option>\`).join('')}
              </select>
            </div>
          \`).join('');
        } else if (q.type === 'Order') {
          html += (q.items || []).map((item) => \`
            <div class="order-item">
              <input type="number" min="1" max="\${q.items.length}" placeholder="#" oninput="updateOrder(\${i}, '\${encodeURIComponent(item)}', this.value)">
              <div>\${escapeHtml(item)}</div>
            </div>
          \`).join('');
        }

        card.innerHTML = html;
        list.appendChild(card);
      });
    }

    function selectMCQ(qIndex, optionIndex) {
      questions[qIndex].options.forEach((_, index) => {
        document.getElementById(\`q\${qIndex}-opt\${index}\`).classList.remove('selected');
      });
      document.getElementById(\`q\${qIndex}-opt\${optionIndex}\`).classList.add('selected');
      setAnswer(qIndex, optionIndex);
    }

    function selectTF(qIndex, value) {
      document.getElementById(\`q\${qIndex}-true\`).classList.toggle('selected', value);
      document.getElementById(\`q\${qIndex}-false\`).classList.toggle('selected', !value);
      setAnswer(qIndex, value);
    }

    function updateMatch(qIndex, pairIndex, value) {
      if (!answers[qIndex]) answers[qIndex] = {};
      answers[qIndex][pairIndex] = value;
    }

    function updateOrder(qIndex, itemText, rank) {
      if (!answers[qIndex]) answers[qIndex] = {};
      answers[qIndex][decodeURIComponent(itemText)] = Number(rank);
    }

    function gradeQuiz() {
      let earnedPoints = 0;
      let correctCount = 0;
      let totalPoints = 0;

      questions.forEach((q, index) => {
        const points = parseInt(q.points, 10) || 0;
        const key = answerKey[index] || {};
        totalPoints += points;
        let isCorrect = false;

        if (key.t === 'MCQ') {
          isCorrect = hashValue(answers[index]) === key.h;
        } else if (key.t === 'TF') {
          isCorrect = hashValue(answers[index]) === key.h;
        } else if (key.t === 'Fill' || key.t === 'Short') {
          isCorrect = hashValue(normalize(answers[index])) === key.h;
        } else if (key.t === 'Match') {
          isCorrect = (key.h || []).every((expected, pairIndex) => hashValue(answers[index]?.[pairIndex]) === expected);
        } else if (key.t === 'Order') {
          isCorrect = orderSubmissionHash(answers[index]) === key.h;
        }

        if (isCorrect) {
          earnedPoints += points;
          correctCount += 1;
        }
      });

      const percent = totalPoints > 0 ? Math.round((earnedPoints / totalPoints) * 100) : 0;
      document.getElementById('questions-list').style.display = 'none';
      document.getElementById('submit-btn').style.display = 'none';
      document.getElementById('timer-display').style.display = 'none';
      document.querySelector('.header').style.display = 'none';
      document.querySelectorAll('.panel').forEach((panel) => panel.style.display = 'none');
      document.getElementById('results').style.display = 'block';
      document.getElementById('score-display').innerText = percent + '%';
      document.getElementById('detailed-score').innerText = \`Correct answers: \${correctCount} / \${questions.length} | Score: \${earnedPoints} / \${totalPoints}\`;
      document.getElementById('score-msg').innerText = percent >= 80 ? 'Excellent result!' : percent >= 60 ? 'Good result!' : 'Keep practicing!';

      const audio = document.getElementById('main-audio');
      if (audio) audio.pause();
    }

    if (settings.timer) {
      const timerDisplay = document.getElementById('timer-display');
      timerDisplay.style.display = 'block';
      const tick = setInterval(() => {
        const minutes = Math.floor(timeLeft / 60);
        const seconds = timeLeft % 60;
        timerDisplay.innerText = \`\${String(minutes).padStart(2, '0')}:\${String(seconds).padStart(2, '0')}\`;
        timeLeft -= 1;
        if (timeLeft < 0) {
          clearInterval(tick);
          gradeQuiz();
        }
      }, 1000);
    }

    renderQuestions();
  </script>
</body>
</html>`;
};
