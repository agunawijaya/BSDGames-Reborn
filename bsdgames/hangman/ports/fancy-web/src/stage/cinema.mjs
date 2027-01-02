// Joins the game to the stage: each room fills the whole window, and every miss cuts to
// the next picture. Where WebGL 2 is missing, the drawn room in the page stays as it was.
import { crypt } from './crypt.mjs';
import { hold } from './hold.mjs';
import { lab } from './lab.mjs';
import { tomb } from './tomb.mjs';
import { voidship } from './void.mjs';
import { Stage } from './engine.mjs';

const ROOMS = { pirate: hold, lab, temple: tomb, crypt, void: voidship };
const MORNING = 7;

export function joinStage(root) {
  const game = globalThis.__gallows;
  const body = document.body;
  let stage = null;
  let calm = false;
  let paused = false;

  function raise() {
    const canvas = document.createElement('canvas');
    canvas.className = 'stage-view';
    canvas.setAttribute('aria-hidden', 'true');
    body.prepend(canvas);
    stage = globalThis.__stage = new Stage(canvas); // also within reach of the tests
    const keys = document.getElementById('story');
    stage.covered = () => innerHeight - keys.getBoundingClientRect().top;
    settle();
    requestAnimationFrame(function turn(ms) {
      stage.tick(ms / 1000);
      requestAnimationFrame(turn);
    });
  }

  function settle() {
    if (!stage) return;
    stage.still = calm;
    stage.held = paused;
  }

  async function enter(theme) {
    const room = ROOMS[theme];
    if (!room || root.dataset.noStage) return leave();
    body.classList.add('cinema');
    if (stage?.room === room) return stage.show(0, { cut: false });
    body.classList.add('cinema-loading');
    try {
      if (!stage) raise();
      const opening = stage.open(room);
      stage.ready = opening;
      await whenShown(stage, room);
      if (stage.room === room) body.classList.remove('cinema-loading');
      await opening;
    } catch (error) {
      console.warn('The stage could not open; the drawn room stays.', error);
      root.dataset.noStage = 'true';
      leave();
    }
  }

  function leave() {
    body.classList.remove('cinema', 'cinema-loading');
    stage?.close();
  }

  document.addEventListener('gallows:start', ({ detail }) => enter(detail.theme));
  document.addEventListener('gallows:guess', ({ detail }) => {
    if (!body.classList.contains('cinema')) return;
    if (detail.solved) stage.show(MORNING);
    else if (!detail.hit) stage.show(game.errors);
  });
  if (game) enter(game.theme);

  return {
    setMotion(reduced, held) {
      calm = reduced;
      paused = held;
      settle();
    },
    get stage() {
      return stage;
    },
  };
}

/** Resolves when the room's first picture is on the canvas; fails if it cannot be. */
function whenShown(stage, room) {
  return new Promise((done, fail) => {
    stage.ready.catch(fail);
    (function look() {
      if (stage.room !== room || stage.onStage.length) done();
      else setTimeout(look, 40);
    })();
  });
}
