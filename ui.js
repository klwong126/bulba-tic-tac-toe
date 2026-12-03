/* DOM rendering, input handling, scores, names and the computer opponent's turn.
   All game rules (and the computer's move choice) live in game.js. */
(function () {
  'use strict';
  var T = window.TicTacToe;

  var DEFAULT_NAMES = { 1: 'Player 1', 2: 'Player 2' };
  var AI = 2;                 // the computer always plays the pink creature
  var AI_DELAY = 550;         // ms of "thinking" before the computer moves
  var STORE = 'bulba-ttt-settings';
  var OLD_STORE = 'seedling-ttt-settings'; // pre-rename key, still read so saved settings carry over

  var state = T.createGame();
  var scores = { 1: 0, 2: 0, draw: 0 };
  var mode = 'pvp';           // 'pvp' | 'ai'
  var difficulty = 'medium';  // 'easy' | 'medium' | 'hard'
  var aiTimer = null;
  var savedName2 = DEFAULT_NAMES[2];
  var focusIndex = 4;         // roving-tabindex position (start in the centre)
  var lastPlaced = null;      // index to animate on next render

  var $ = function (id) { return document.getElementById(id); };
  var boardEl = $('board');
  var nameInputs = { 1: $('name-1'), 2: $('name-2') };
  var modeButtons = [].slice.call(document.querySelectorAll('[data-mode]'));
  var cells = [];

  // ---------- helpers ----------
  function playerName(p) {
    if (mode === 'ai' && p === AI) return 'Computer';
    var v = nameInputs[p].value.trim();
    return v || DEFAULT_NAMES[p];
  }
  function isAiTurn() {
    return mode === 'ai' && state.current === AI && T.getStatus(state) === 'playing';
  }
  function cancelAi() {
    if (aiTimer !== null) { clearTimeout(aiTimer); aiTimer = null; }
  }
  function saveSettings() {
    try { localStorage.setItem(STORE, JSON.stringify({ mode: mode, difficulty: difficulty })); } catch (e) { /* private mode */ }
  }
  function loadSettings() {
    try {
      var s = JSON.parse(localStorage.getItem(STORE) || localStorage.getItem(OLD_STORE) || '{}');
      if (s.mode === 'pvp' || s.mode === 'ai') mode = s.mode;
      if (['easy', 'medium', 'hard'].indexOf(s.difficulty) !== -1) difficulty = s.difficulty;
    } catch (e) { /* ignore */ }
  }

  function buildBoard() {
    for (var r = 0; r < 3; r++) {
      var row = document.createElement('div');
      row.setAttribute('role', 'row');
      for (var c = 0; c < 3; c++) {
        var btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'cell';
        btn.setAttribute('role', 'gridcell');
        btn.dataset.index = String(r * 3 + c);
        row.appendChild(btn);
        cells.push(btn);
      }
      boardEl.appendChild(row);
    }
  }

  // ---------- rendering ----------
  function render() {
    var status = T.getStatus(state);
    var winner = T.getWinner(state.board);
    var winLine = winner ? winner.line : [];
    var thinking = aiTimer !== null;
    var humanCanPlay = status === 'playing' && !isAiTurn();

    // After a win the winner's creatures look happy and the loser's look sad.
    function moodFor(player) {
      if (!winner) return 'normal';
      return player === winner.player ? 'happy' : 'sad';
    }

    boardEl.classList.toggle('turn-p1', state.current === 1);
    boardEl.classList.toggle('turn-p2', state.current === 2);
    boardEl.classList.toggle('locked', !humanCanPlay);

    cells.forEach(function (cell, i) {
      var owner = state.board[i];
      var r = Math.floor(i / 3) + 1, c = (i % 3) + 1;

      cell.classList.toggle('p1', owner === 1);
      cell.classList.toggle('p2', owner === 2);
      cell.classList.toggle('win', winLine.indexOf(i) !== -1);
      cell.classList.toggle('pop', i === lastPlaced);

      if (owner) window.setCreature(cell, owner, moodFor(owner));
      else if (cell.firstChild) cell.textContent = '';

      var locked = owner !== null || !humanCanPlay;
      cell.setAttribute('aria-disabled', locked ? 'true' : 'false');
      cell.setAttribute('aria-label',
        'Row ' + r + ', column ' + c + ', ' + (owner ? playerName(owner) : 'empty'));
      cell.tabIndex = i === focusIndex ? 0 : -1;
    });
    lastPlaced = null;

    // Status line
    var statusEl = $('status');
    var icon = $('status-icon');
    var text = $('status-text');
    statusEl.classList.remove('p1', 'p2', 'over', 'thinking', 'draw');
    if (status === 'won') {
      var aiWon = mode === 'ai' && winner.player === AI;
      text.textContent = aiWon ? 'Computer wins this round!' : playerName(winner.player) + ' wins! 🎉';
      window.setCreature(icon, winner.player, 'happy');
      statusEl.classList.add('p' + winner.player, 'over');
    } else if (status === 'draw') {
      text.textContent = "It's a draw: the garden is full!";
      icon.textContent = '';
      statusEl.classList.add('over', 'draw');
    } else {
      text.textContent = thinking ? 'Computer is thinking' : playerName(state.current) + "'s turn";
      window.setCreature(icon, state.current, 'normal');
      statusEl.classList.add('p' + state.current);
      if (thinking) statusEl.classList.add('thinking');
    }

    // Player cards: mood avatars, active-turn highlight, computer name
    window.setCreature(document.querySelector('.avatar.p1'), 1, moodFor(1));
    window.setCreature(document.querySelector('.avatar.p2'), 2, moodFor(2));
    $('card-1').classList.toggle('active', status === 'playing' && state.current === 1);
    $('card-2').classList.toggle('active', status === 'playing' && state.current === 2);
    $('card-1').classList.toggle('winner', !!winner && winner.player === 1);
    $('card-2').classList.toggle('winner', !!winner && winner.player === 2);

    // Scores
    $('score-1').textContent = String(scores[1]);
    $('score-2').textContent = String(scores[2]);
    $('score-draw').textContent = String(scores.draw);

    // Mode controls
    modeButtons.forEach(function (b) { b.setAttribute('aria-checked', b.dataset.mode === mode ? 'true' : 'false'); });
    $('difficulty-wrap').hidden = mode !== 'ai';
    $('difficulty').value = difficulty;
    document.body.classList.toggle('mode-ai', mode === 'ai');

    // Buttons: undo only mid-game (a counted result can never be undone)
    $('undo').disabled = state.history.length === 0 || status !== 'playing';
    var over = status !== 'playing';
    $('new-game-label').textContent = over ? 'Play again' : 'New game';
    $('new-game').classList.toggle('attention', over);
  }

  // ---------- game flow ----------
  function applyMove(index) {
    var before = T.getStatus(state);
    var next = T.playMove(state, index);
    if (next === state) return false; // invalid move: nothing changes
    state = next;
    lastPlaced = index;

    var after = T.getStatus(state);
    if (before === 'playing' && after !== 'playing') {
      if (after === 'won') scores[T.getWinner(state.board).player] += 1;
      else scores.draw += 1;
    }
    return true;
  }

  function update() {
    if (isAiTurn() && aiTimer === null) {
      aiTimer = setTimeout(function () {
        aiTimer = null;
        applyMove(T.chooseMove(state.board, AI, difficulty));
        update();
      }, AI_DELAY);
    }
    render();
  }

  function humanPlay(index) {
    if (isAiTurn()) return;
    if (applyMove(index)) update();
  }

  function newGame() {
    cancelAi();
    state = T.createGame();
    update();
  }

  function undoMove() {
    if (T.getStatus(state) !== 'playing' || state.history.length === 0) return;
    if (mode === 'ai') {
      if (aiTimer !== null) {
        // Computer hasn't replied yet: take back just the human's move.
        cancelAi();
        state = T.undo(state);
      } else {
        // Take back the computer's reply and the human's move before it.
        state = T.undo(state);
        if (state.current === AI) state = T.undo(state);
      }
    } else {
      state = T.undo(state);
    }
    update();
  }

  function setMode(next) {
    if (next === mode) return;
    if (next === 'ai') {
      savedName2 = nameInputs[2].value;
      nameInputs[2].value = 'Computer';
    } else {
      nameInputs[2].value = savedName2 || DEFAULT_NAMES[2];
    }
    nameInputs[2].readOnly = next === 'ai';
    mode = next;
    scores = { 1: 0, 2: 0, draw: 0 }; // a different match-up starts a fresh tally
    saveSettings();
    newGame();
  }

  function moveFocus(i) {
    focusIndex = i;
    cells.forEach(function (cell, j) { cell.tabIndex = j === i ? 0 : -1; });
    cells[i].focus();
  }

  // ---------- events ----------
  boardEl.addEventListener('click', function (e) {
    var cell = e.target.closest('.cell');
    if (!cell) return;
    var i = Number(cell.dataset.index);
    focusIndex = i;
    humanPlay(i);
  });

  boardEl.addEventListener('keydown', function (e) {
    var cell = e.target.closest('.cell');
    if (!cell) return;
    var i = Number(cell.dataset.index);
    var r = Math.floor(i / 3), c = i % 3;
    switch (e.key) {
      case 'ArrowUp':    if (r > 0) moveFocus(i - 3); break;
      case 'ArrowDown':  if (r < 2) moveFocus(i + 3); break;
      case 'ArrowLeft':  if (c > 0) moveFocus(i - 1); break;
      case 'ArrowRight': if (c < 2) moveFocus(i + 1); break;
      case 'Home':       moveFocus(r * 3); break;
      case 'End':        moveFocus(r * 3 + 2); break;
      default: return; // Enter/Space fall through to the button's native click
    }
    e.preventDefault();
  });

  document.addEventListener('keydown', function (e) {
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    var tag = e.target.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
    var key = e.key.toLowerCase();
    if (key === 'n') { e.preventDefault(); newGame(); }
    else if (key === 'u') { e.preventDefault(); undoMove(); }
  });

  modeButtons.forEach(function (b) {
    b.addEventListener('click', function () { setMode(b.dataset.mode); });
  });
  $('difficulty').addEventListener('change', function (e) {
    difficulty = e.target.value;
    saveSettings();
    newGame();
  });

  $('new-game').addEventListener('click', newGame);
  $('undo').addEventListener('click', undoMove);
  $('reset-scores').addEventListener('click', function () {
    scores = { 1: 0, 2: 0, draw: 0 };
    render();
  });

  [1, 2].forEach(function (p) {
    nameInputs[p].addEventListener('input', render);
    nameInputs[p].addEventListener('blur', function () {
      if (!nameInputs[p].value.trim()) nameInputs[p].value = DEFAULT_NAMES[p];
      render();
    });
    nameInputs[p].addEventListener('keydown', function (e) {
      if (e.key === 'Enter') nameInputs[p].blur();
    });
  });

  // ---------- start ----------
  buildBoard();
  loadSettings();
  if (mode === 'ai') {
    nameInputs[2].value = 'Computer';
    nameInputs[2].readOnly = true;
  }
  update();
})();
