/* Pure tic-tac-toe rules. No DOM access; functions never mutate their inputs. */
(function (root) {
  'use strict';

  var LINES = [
    [0, 1, 2], [3, 4, 5], [6, 7, 8], // rows
    [0, 3, 6], [1, 4, 7], [2, 5, 8], // columns
    [0, 4, 8], [2, 4, 6]             // diagonals
  ];

  function createGame() {
    return { board: Array(9).fill(null), current: 1, history: [] };
  }

  function getWinner(board) {
    for (var i = 0; i < LINES.length; i++) {
      var a = LINES[i][0], b = LINES[i][1], c = LINES[i][2];
      if (board[a] !== null && board[a] === board[b] && board[a] === board[c]) {
        return { player: board[a], line: LINES[i].slice() };
      }
    }
    return null;
  }

  function isDraw(board) {
    return board.every(function (cell) { return cell !== null; }) && getWinner(board) === null;
  }

  function getStatus(state) {
    if (getWinner(state.board)) return 'won';
    if (isDraw(state.board)) return 'draw';
    return 'playing';
  }

  function playMove(state, index) {
    if (!Number.isInteger(index) || index < 0 || index > 8) return state;
    if (state.board[index] !== null) return state;
    if (getStatus(state) !== 'playing') return state;

    var board = state.board.slice();
    board[index] = state.current;
    return {
      board: board,
      current: state.current === 1 ? 2 : 1,
      history: state.history.concat([index])
    };
  }

  function undo(state) {
    if (state.history.length === 0) return state;
    var last = state.history[state.history.length - 1];
    var board = state.board.slice();
    var player = board[last];
    board[last] = null;
    return {
      board: board,
      current: player,
      history: state.history.slice(0, -1)
    };
  }

  // ---------- Computer player ----------

  function emptyCells(board) {
    var out = [];
    for (var i = 0; i < 9; i++) if (board[i] === null) out.push(i);
    return out;
  }

  function pick(list, random) {
    return list[Math.min(list.length - 1, Math.floor(random() * list.length))];
  }

  /** Squares where `player` would complete a line right now. */
  function winningMoves(board, player) {
    return emptyCells(board).filter(function (i) {
      var b = board.slice(); b[i] = player;
      var w = getWinner(b);
      return w !== null && w.player === player;
    });
  }

  /** Minimax score for the position from `me`'s point of view (faster wins score higher). */
  function minimax(board, toMove, me, depth, memo) {
    var key = board.map(function (c) { return c === null ? '-' : c; }).join('') + toMove;
    if (key in memo) return memo[key] - depth;
    var w = getWinner(board);
    var score;
    if (w) score = w.player === me ? 10 : -10;
    else if (board.indexOf(null) === -1) score = 0;
    else {
      var other = toMove === 1 ? 2 : 1;
      var best = toMove === me ? -Infinity : Infinity;
      emptyCells(board).forEach(function (i) {
        var b = board.slice(); b[i] = toMove;
        var s = minimax(b, other, me, 1, memo);
        best = toMove === me ? Math.max(best, s) : Math.min(best, s);
      });
      score = best;
    }
    // Store relative to this node so the memo is reusable at any depth.
    memo[key] = score;
    return score - depth;
  }

  /** Every square that is optimal for `player` (perfect play). */
  function bestMoves(board, player) {
    var other = player === 1 ? 2 : 1;
    var memo = {};
    var best = -Infinity, moves = [];
    emptyCells(board).forEach(function (i) {
      var b = board.slice(); b[i] = player;
      var s = minimax(b, other, player, 1, memo);
      if (s > best) { best = s; moves = [i]; }
      else if (s === best) moves.push(i);
    });
    return moves;
  }

  /**
   * Chooses a square for `player`.
   *  - easy:   mostly random, but takes an immediate win half the time
   *  - medium: wins if it can, blocks if it must, otherwise random (with a fondness for the centre)
   *  - hard:   perfect play (unbeatable)
   * `random` is a () => [0, 1) function so tests can make choices repeatable.
   * Returns -1 when the board is full or the game is over.
   */
  function chooseMove(board, player, difficulty, random) {
    random = random || Math.random;
    var empty = emptyCells(board);
    if (empty.length === 0 || getWinner(board)) return -1;
    var other = player === 1 ? 2 : 1;

    if (difficulty === 'hard') return pick(bestMoves(board, player), random);

    var wins = winningMoves(board, player);
    if (difficulty === 'easy') {
      if (wins.length && random() < 0.5) return pick(wins, random);
      return pick(empty, random);
    }

    // medium
    if (wins.length) return pick(wins, random);
    var blocks = winningMoves(board, other);
    if (blocks.length) return pick(blocks, random);
    if (board[4] === null && random() < 0.6) return 4;
    return pick(empty, random);
  }

  root.TicTacToe = {
    LINES: LINES,
    createGame: createGame,
    getWinner: getWinner,
    isDraw: isDraw,
    getStatus: getStatus,
    playMove: playMove,
    undo: undo,
    chooseMove: chooseMove
  };
})(typeof window !== 'undefined' ? window : globalThis);
