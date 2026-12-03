/* Game-piece artwork: the user's own chibi creature image, in two colourways and three moods.
   assets/creature-p{1,2}[-happy|-sad].png are generated from assets/creature.png. */
(function (root) {
  'use strict';

  function artSrc(player, mood) {
    var suffix = mood === 'happy' || mood === 'sad' ? '-' + mood : '';
    return 'assets/creature-p' + (player === 2 ? 2 : 1) + suffix + '.png';
  }

  /** Puts the piece for `player` with `mood` ('normal' | 'happy' | 'sad') into `el`,
      reusing an existing <img> so running animations aren't restarted. */
  function setCreature(el, player, mood) {
    var src = artSrc(player, mood);
    var img = el.querySelector('img.creature');
    if (!img) {
      img = document.createElement('img');
      img.className = 'creature';
      img.alt = '';
      img.draggable = false;
      el.appendChild(img);
    }
    if (img.getAttribute('src') !== src) img.setAttribute('src', src);
  }

  // Preload every variant so faces switch instantly when a game ends.
  [1, 2].forEach(function (p) {
    ['normal', 'happy', 'sad'].forEach(function (m) { new Image().src = artSrc(p, m); });
  });

  root.setCreature = setCreature;
})(window);
