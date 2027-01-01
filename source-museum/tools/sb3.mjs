// A tiny Scratch 3 project builder shared by the exhibits: write scripts as code, get a .sb3.
//
//   const p = createProject();
//   p.globals('score', 'level'); p.lists('robot x'); p.broadcasts('turn');
//   const s = p.target();                       // the stage's block builder
//   s.script(s.whenFlag(), [s.set('score', 0)]);
//   await p.write(file, { stage: { builder: s, costumes: [...] }, sprites: [...] });
import JSZip from 'jszip';
import { createHash } from 'node:crypto';
import { writeFileSync } from 'node:fs';

export function createProject() {
  let uid = 0;
  const newId = (p) => `${p}${(++uid).toString(36)}`;
  const globals = {}, lists = {}, broadcasts = {}, listValues = {};
  const assets = {};

  function target(locals = {}) {
    const blocks = {};
    const localIds = Object.fromEntries(Object.keys(locals).map((k) => [k, newId('v')]));
    const varRef = (name) => [name, localIds[name] ?? globals[name] ?? (() => { throw new Error(`no variable ${name}`); })()];
    const listRef = (name) => [name, lists[name] ?? (() => { throw new Error(`no list ${name}`); })()];

    function block(opcode, { inputs = {}, fields = {}, shadow = false, mutation } = {}) {
      const id = newId('b');
      const b = { opcode, next: null, parent: null, inputs: {}, fields, shadow, topLevel: false };
      if (mutation) b.mutation = mutation;
      blocks[id] = b;
      // a block can sit in only one place: reusing a reporter in two inputs breaks the editor
      const adopt = (child) => { if (blocks[child].parent) throw new Error(`block ${blocks[child].opcode} is used twice; build a fresh one`); blocks[child].parent = id; };
      for (const [key, val] of Object.entries(inputs)) {
        if (val == null) continue;
        if (typeof val === 'number') b.inputs[key] = [1, [4, String(val)]];
        else if (typeof val === 'string') b.inputs[key] = [1, [10, val]];
        else if (val.num !== undefined) b.inputs[key] = [1, [4, String(val.num)]];
        else if (val.text !== undefined) b.inputs[key] = [1, [10, String(val.text)]];
        else if (val.color) b.inputs[key] = [1, [9, val.color]];
        else if (val.bcast) b.inputs[key] = [1, [11, val.bcast, broadcasts[val.bcast] ?? (() => { throw new Error(`no broadcast ${val.bcast}`); })()]];
        else if (val.rep && val.over) { b.inputs[key] = [3, val.rep, val.over]; adopt(val.rep); adopt(val.over); }
        else if (val.rep) { b.inputs[key] = [3, val.rep, val.slot === 'text' ? [10, ''] : [4, '0']]; adopt(val.rep); }
        else if (val.bool) { b.inputs[key] = [2, val.bool]; adopt(val.bool); }
        else if (val.sub !== undefined) { if (val.sub) { b.inputs[key] = [2, val.sub]; blocks[val.sub].parent = id; } }
        else if (val.menu) { b.inputs[key] = [1, val.menu]; adopt(val.menu); }
        else throw new Error(`bad input ${key}`);
      }
      return id;
    }
    // literals vs reporters: block ids are strings too, so a string is a reporter only if it is a block
    const num = (x) => (typeof x === 'number' ? { num: x } : { rep: x, slot: 'num' });
    const txt = (x) => (typeof x === 'string' && blocks[x] ? { rep: x, slot: 'text' } : { text: x });
    function seq(ids) {
      const list = ids.flat().filter(Boolean);
      for (let k = 0; k + 1 < list.length; k++) { blocks[list[k]].next = list[k + 1]; blocks[list[k + 1]].parent = list[k]; }
      return list[0] ?? null;
    }
    // two columns; each script goes under the shorter one, sized by its command count
    const columns = [{ x: 40, y: 40 }, { x: 980, y: 40 }];
    let counted = 0;
    const isCommand = (b) => !b.shadow && !/^(operator_|data_variable|data_itemoflist|data_lengthoflist|data_listcontainsitem|sensing_timer|sensing_mouse|sensing_answer|sensing_keypressed|data_itemnumoflist|note|looks_costumenumbername|operator_)/.test(b.opcode);
    function script(hatId, body) {
      const ids = Object.keys(blocks);
      const commands = ids.slice(counted).filter((id) => isCommand(blocks[id])).length;
      counted = ids.length;
      const col = columns[0].y <= columns[1].y ? columns[0] : columns[1];
      Object.assign(blocks[hatId], { topLevel: true, x: col.x, y: col.y });
      col.y += 90 + commands * 50;
      seq([hatId, ...body]);
    }
    const menu = (opcode, field, value) => block(opcode, { shadow: true, fields: { [field]: [value, null] } });

    return {
      blocks, localIds, script, block,
      v: (name) => block('data_variable', { fields: { VARIABLE: varRef(name) } }),
      item: (list, index) => block('data_itemoflist', { inputs: { INDEX: num(index) }, fields: { LIST: listRef(list) } }),
      len: (list) => block('data_lengthoflist', { fields: { LIST: listRef(list) } }),
      add: (x, y) => block('operator_add', { inputs: { NUM1: num(x), NUM2: num(y) } }),
      sub: (x, y) => block('operator_subtract', { inputs: { NUM1: num(x), NUM2: num(y) } }),
      mul: (x, y) => block('operator_multiply', { inputs: { NUM1: num(x), NUM2: num(y) } }),
      div: (x, y) => block('operator_divide', { inputs: { NUM1: num(x), NUM2: num(y) } }),
      mod: (x, y) => block('operator_mod', { inputs: { NUM1: num(x), NUM2: num(y) } }),
      mathop: (op, x) => block('operator_mathop', { inputs: { NUM: num(x) }, fields: { OPERATOR: [op, null] } }),
      join: (x, y) => block('operator_join', { inputs: { STRING1: txt(x), STRING2: txt(y) } }),
      rand: (lo, hi) => block('operator_random', { inputs: { FROM: num(lo), TO: num(hi) } }),
      eq: (x, y) => block('operator_equals', { inputs: { OPERAND1: txt(x), OPERAND2: txt(y) } }),
      lt: (x, y) => block('operator_lt', { inputs: { OPERAND1: txt(x), OPERAND2: txt(y) } }),
      gt: (x, y) => block('operator_gt', { inputs: { OPERAND1: txt(x), OPERAND2: txt(y) } }),
      and: (x, y) => block('operator_and', { inputs: { OPERAND1: { bool: x }, OPERAND2: { bool: y } } }),
      or: (x, y) => block('operator_or', { inputs: { OPERAND1: { bool: x }, OPERAND2: { bool: y } } }),
      not: (x) => block('operator_not', { inputs: { OPERAND: { bool: x } } }),
      set: (name, x) => block('data_setvariableto', { inputs: { VALUE: txt(x) }, fields: { VARIABLE: varRef(name) } }),
      change: (name, x) => block('data_changevariableby', { inputs: { VALUE: num(x) }, fields: { VARIABLE: varRef(name) } }),
      addTo: (list, x) => block('data_addtolist', { inputs: { ITEM: txt(x) }, fields: { LIST: listRef(list) } }),
      deleteAt: (list, index) => block('data_deleteoflist', { inputs: { INDEX: num(index) }, fields: { LIST: listRef(list) } }),
      replace: (list, index, x) => block('data_replaceitemoflist', { inputs: { INDEX: num(index), ITEM: txt(x) }, fields: { LIST: listRef(list) } }),
      clear: (list) => block('data_deletealloflist', { fields: { LIST: listRef(list) } }),
      if: (cond, body) => block('control_if', { inputs: { CONDITION: { bool: cond }, SUBSTACK: { sub: seq(body) } } }),
      ifElse: (cond, yes, no) => block('control_if_else', { inputs: { CONDITION: { bool: cond }, SUBSTACK: { sub: seq(yes) }, SUBSTACK2: { sub: seq(no) } } }),
      repeat: (times, body) => block('control_repeat', { inputs: { TIMES: num(times), SUBSTACK: { sub: seq(body) } } }),
      repeatUntil: (cond, body) => block('control_repeat_until', { inputs: { CONDITION: { bool: cond }, SUBSTACK: { sub: seq(body) } } }),
      forever: (body) => block('control_forever', { inputs: { SUBSTACK: { sub: seq(body) } } }),
      wait: (secs) => block('control_wait', { inputs: { DURATION: num(secs) } }),
      broadcast: (name) => block('event_broadcast', { inputs: { BROADCAST_INPUT: { bcast: name } } }),
      broadcastWait: (name) => block('event_broadcastandwait', { inputs: { BROADCAST_INPUT: { bcast: name } } }),
      whenFlag: () => block('event_whenflagclicked'),
      whenKey: (key) => block('event_whenkeypressed', { fields: { KEY_OPTION: [key, null] } }),
      whenReceive: (name) => block('event_whenbroadcastreceived', { fields: { BROADCAST_OPTION: [name, broadcasts[name]] } }),
      whenClone: () => block('control_start_as_clone'),
      whenStageClicked: () => block('event_whenstageclicked'),
      // "My Blocks" without inputs: define('draw cell') is a hat for script(), call('draw cell') runs it.
      // warp = "run without screen refresh", so a drawing routine finishes inside one frame.
      define: (name, warp = true) => {
        const mutation = { tagName: 'mutation', children: [], proccode: name, argumentids: '[]', argumentnames: '[]', argumentdefaults: '[]', warp: String(warp) };
        return block('procedures_definition', { inputs: { custom_block: { menu: block('procedures_prototype', { shadow: true, mutation }) } } });
      },
      call: (name, warp = true) => block('procedures_call', { mutation: { tagName: 'mutation', children: [], proccode: name, argumentids: '[]', warp: String(warp) } }),
      // text: ask a question and read the answer, take letters out of a word
      ask: (question) => block('sensing_askandwait', { inputs: { QUESTION: txt(question) } }),
      answer: () => block('sensing_answer'),
      letterOf: (i, text) => block('operator_letter_of', { inputs: { LETTER: num(i), STRING: txt(text) } }),
      lengthOf: (text) => block('operator_length', { inputs: { STRING: txt(text) } }),
      contains: (text, part) => block('operator_contains', { inputs: { STRING1: txt(text), STRING2: txt(part) } }),
      round: (x) => block('operator_round', { inputs: { NUM: num(x) } }),
      listContains: (list, x) => block('data_listcontainsitem', { inputs: { ITEM: txt(x) }, fields: { LIST: listRef(list) } }),
      indexOf: (list, x) => block('data_itemnumoflist', { inputs: { ITEM: txt(x) }, fields: { LIST: listRef(list) } }),
      insertAt: (list, index, x) => block('data_insertatlist', { inputs: { INDEX: num(index), ITEM: txt(x) }, fields: { LIST: listRef(list) } }),
      think: (msg) => block('looks_think', { inputs: { MESSAGE: txt(msg) } }),
      setSize: (n) => block('looks_setsizeto', { inputs: { SIZE: num(n) } }),
      setGhost: (n) => block('looks_seteffectto', { inputs: { VALUE: num(n) }, fields: { EFFECT: ['GHOST', null] } }),
      setColorEffect: (n) => block('looks_seteffectto', { inputs: { VALUE: num(n) }, fields: { EFFECT: ['COLOR', null] } }),
      clearEffects: () => block('looks_cleargraphiceffects'),
      keyPressed: (key) => block('sensing_keypressed', { inputs: { KEY_OPTION: { menu: menu('sensing_keyoptions', 'KEY_OPTION', key) } } }),
      playNote: (note, beats) => block('music_playNoteForBeats', { inputs: { NOTE: { menu: block('note', { shadow: true, fields: { NOTE: [String(note), null] } }) }, BEATS: num(beats) } }),
      restBeats: (beats) => block('music_restForBeats', { inputs: { BEATS: num(beats) } }),
      setTempo: (bpm) => block('music_setTempo', { inputs: { TEMPO: num(bpm) } }),
      mouseX: () => block('sensing_mousex'),
      mouseY: () => block('sensing_mousey'),
      gotoXY: (x, y) => block('motion_gotoxy', { inputs: { X: num(x), Y: num(y) } }),
      show: () => block('looks_show'),
      hide: () => block('looks_hide'),
      front: () => block('looks_gotofrontback', { fields: { FRONT_BACK: ['front', null] } }),
      say: (msg) => block('looks_say', { inputs: { MESSAGE: txt(msg) } }),
      costume: (name) => block('looks_switchcostumeto', { inputs: { COSTUME: { menu: menu('looks_costume', 'COSTUME', name) } } }),
      // switch to costume number n (a reporter dropped over the costume menu)
      costumeNumber: (n) => block('looks_switchcostumeto', { inputs: { COSTUME: { rep: typeof n === 'number' ? block('operator_add', { inputs: { NUM1: { num: n }, NUM2: { num: 0 } } }) : n, over: menu('looks_costume', 'COSTUME', '') } } }),
      clone: () => block('control_create_clone_of', { inputs: { CLONE_OPTION: { menu: menu('control_create_clone_of_menu', 'CLONE_OPTION', '_myself_') } } }),
      deleteClone: () => block('control_delete_this_clone'),
      stopThis: () => block('control_stop', { fields: { STOP_OPTION: ['this script', null] }, mutation: { tagName: 'mutation', children: [], hasnext: 'false' } }),
      timer: () => block('sensing_timer'),
      resetTimer: () => block('sensing_resettimer'),
      stamp: () => block('pen_stamp'),
      clearPen: () => block('pen_clear'),
      penDown: () => block('pen_penDown'),
      penUp: () => block('pen_penUp'),
      penColor: (hex) => block('pen_setPenColorToColor', { inputs: { COLOR: { color: hex } } }),
      penSize: (n) => block('pen_setPenSizeTo', { inputs: { SIZE: num(n) } }),
      num, txt, seq,
    };
  }

  function costume(name, svgText, cx, cy) {
    const data = Buffer.from(svgText, 'utf8');
    const assetId = createHash('md5').update(data).digest('hex');
    assets[`${assetId}.svg`] = data;
    return { name, dataFormat: 'svg', assetId, md5ext: `${assetId}.svg`, rotationCenterX: cx, rotationCenterY: cy };
  }

  const vars = (ids) => Object.fromEntries(Object.entries(ids).map(([name, id]) => [id, [name, 0]]));
  async function write(file, { stage, sprites, monitors = [], extensions = [], agent }) {
    const project = {
      targets: [
        {
          isStage: true, name: 'Stage', variables: vars(globals), lists: Object.fromEntries(Object.entries(lists).map(([n, id]) => [id, [n, listValues[n] ?? []]])),
          broadcasts: Object.fromEntries(Object.entries(broadcasts).map(([n, id]) => [id, n])), blocks: stage.builder.blocks, comments: {},
          currentCostume: 0, costumes: stage.costumes, sounds: [], volume: 100, layerOrder: 0,
          tempo: 60, videoTransparency: 50, videoState: 'on', textToSpeechLanguage: null,
        },
        ...sprites.map((s, k) => ({
          isStage: false, name: s.name, variables: vars(s.builder.localIds), lists: {}, broadcasts: {}, blocks: s.builder.blocks, comments: {},
          currentCostume: 0, costumes: s.costumes, sounds: [], volume: 100, layerOrder: k + 1,
          visible: s.visible ?? true, x: 0, y: 0, size: 100, direction: 90, draggable: false, rotationStyle: s.rotationStyle ?? "don't rotate",
        })),
      ],
      // side by side along the top, each as wide as its name (about 7 px a letter) plus its value box
      monitors: monitors.map((name, k) => ({
        id: globals[name], mode: 'default', opcode: 'data_variable', params: { VARIABLE: name }, spriteName: null,
        value: 0, width: 0, height: 0, x: 5 + monitors.slice(0, k).reduce((sum, m) => sum + m.length * 7 + 62, 0), y: 5,
        visible: true, sliderMin: 0, sliderMax: 100, isDiscrete: true,
      })),
      extensions,
      meta: { semver: '3.0.0', vm: '4.8.115', agent: agent ?? 'BSDGames source museum' },
    };
    const zip = new JSZip();
    zip.file('project.json', JSON.stringify(project));
    for (const [name, data] of Object.entries(assets)) zip.file(name, data);
    const out = await zip.generateAsync({ type: 'nodebuffer', compression: 'DEFLATE' });
    writeFileSync(file, out);
    writeFileSync(file.replace(/\.sb3$/, '.project.json'), JSON.stringify(project, null, 1));
    return { project, bytes: out.length };
  }

  return {
    globals: (...names) => { for (const n of names) globals[n] = newId('v'); },
    lists: (...names) => { for (const n of names) lists[n] = newId('l'); },
    // a list saved with the project already filled in, like one typed in by hand (for big tables)
    listValues: (name, values) => { if (!lists[name]) lists[name] = newId('l'); listValues[name] = values.map((x) => (typeof x === 'number' ? x : String(x))); },
    broadcasts: (...names) => { for (const n of names) broadcasts[n] = newId('m'); },
    target, costume, write,
  };
}

// shared look: the board and its grid
export const svg = (w, h, body) => `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">${body}</svg>`;
export function boardSvg(cols, rows, cell, { bg = '#141d2e', line = '#2b3a55' } = {}) {
  let grid = '';
  for (let c = 0; c <= cols; c++) grid += `<line x1="${c * cell}" y1="0" x2="${c * cell}" y2="${rows * cell}" stroke="${line}" stroke-width="1"/>`;
  for (let r = 0; r <= rows; r++) grid += `<line x1="0" y1="${r * cell}" x2="${cols * cell}" y2="${r * cell}" stroke="${line}" stroke-width="1"/>`;
  return svg(480, 360, `<rect width="480" height="360" fill="${bg}"/>${grid}`);
}
