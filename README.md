# Bulba Tic-Tac-Toe

A cosy tic-tac-toe with chibi creature pieces. Play with a friend on one device, or against the computer.

**[▶ Play it](https://klwong126.github.io/bulba-tic-tac-toe/)**

![Bulba Tic-Tac-Toe](docs/screenshot.png)

## Features

- **2 Players** on one device, or **vs Computer** on Easy, Medium or Hard (Hard never loses)
- Editable player names and a running score of wins and draws
- Undo, new game and reset scores
- The winner's creature cheers and the loser's sulks
- Fits a phone screen, and works with a keyboard

**Keys:** arrow keys to move around the board, Enter / Space to play, N for a new game, U to undo.

## Playing locally

No build step and no dependencies. Open `index.html` in a browser.

To run the rules tests, open `tests.html`.

## Files

| File | What it does |
|---|---|
| `index.html`, `style.css` | Page and theme |
| `game.js` | Game rules and the computer player |
| `ui.js` | Board, input, scores and settings |
| `creatures.js` | Player pieces and their moods |
| `assets/` | Creature artwork |
| `tests.html`, `tests.js` | Tests for `game.js` |
