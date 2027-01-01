// Colossal Cave Adventure — Command Parser
import { VOCABULARY, OBJECTS } from './data.js';

export class AdventureParser {
  constructor() {
    this.directions = {
      n: 'north', north: 'north',
      s: 'south', south: 'south',
      e: 'east', east: 'east',
      w: 'west', west: 'west',
      ne: 'ne', nw: 'nw', se: 'se', sw: 'sw',
      u: 'up', up: 'up',
      d: 'down', down: 'down',
      in: 'in', inside: 'in', enter: 'in',
      out: 'out', outside: 'out', exit: 'out', leave: 'out',
      climb: 'climb', crawl: 'crawl', jump: 'jump', cross: 'cross',
      road: 'road', hill: 'hill', valley: 'valley', forest: 'forest',
      stream: 'stream', gully: 'gully', rock: 'rock', bed: 'bed',
      depression: 'depression', grate: 'grate', cobbles: 'cobbles',
      debris: 'debris', canyon: 'canyon', passage: 'passage',
      stairs: 'stairs', staircase: 'staircase', fissure: 'fissure',
      hall: 'hall', building: 'building', pit: 'pit'
    };
  }

  truncate5(word) {
    return word ? word.slice(0, 5).toLowerCase() : '';
  }

  normalize(rawInput) {
    if (!rawInput) return '';
    return rawInput
      .toLowerCase()
      .trim()
      .replace(/^(the|a|an)\s+/g, '')
      .replace(/\s+(the|a|an)\s+/g, ' ')
      .replace(/[.,!?;:]/g, '');
  }

  parse(inputStr) {
    const raw = (inputStr || '').trim();
    const clean = this.normalize(raw);
    if (!clean) return { valid: false, error: 'Empty command' };

    const words = clean.split(/\s+/);
    const w1 = words[0];
    const w2 = words[1] || '';

    // 1. Single-word Magic Invocations
    if (w1 === 'xyzzy' || w1 === 'plugh' || w1 === 'plover') {
      return { valid: true, type: 'magic', verb: w1, raw };
    }

    // 2. Pure Spatial Directions
    if (this.directions[w1] && words.length === 1) {
      return { valid: true, type: 'movement', direction: this.directions[w1], raw };
    }

    // 3. Movement with prefix: 'go north', 'walk east'
    if ((w1 === 'go' || w1 === 'walk' || w1 === 'run' || w1 === 'move' || w1 === 'head') && this.directions[w2]) {
      return { valid: true, type: 'movement', direction: this.directions[w2], raw };
    }

    // 4. Resolve Verb by matching against VOCABULARY or 5-letter truncation
    let matchedVerb = null;
    for (const [verbKey, synonyms] of Object.entries(VOCABULARY)) {
      if (synonyms.some(s => s === w1 || this.truncate5(s) === this.truncate5(w1))) {
        matchedVerb = verbKey;
        break;
      }
    }

    // Multi-word verb phrases e.g. "turn on lamp", "turn off lantern"
    if (w1 === 'turn') {
      if (w2 === 'on') return { valid: true, type: 'action', verb: 'light', noun: words[2] || 'lamp', raw };
      if (w2 === 'off') return { valid: true, type: 'action', verb: 'extinguish', noun: words[2] || 'lamp', raw };
    }

    // 5. Resolve Noun
    let matchedNoun = null;
    const candidateNounStr = words.slice(1).join(' ');

    if (candidateNounStr) {
      for (const [objKey, objDef] of Object.entries(OBJECTS)) {
        const checkKeys = [objDef.id, objDef.shortName, objDef.name.toLowerCase()];
        if (checkKeys.some(k => candidateNounStr.includes(k) || this.truncate5(k) === this.truncate5(w2))) {
          matchedNoun = objKey;
          break;
        }
      }
      if (!matchedNoun && w2) {
        matchedNoun = w2;
      }
    }

    if (matchedVerb) {
      return {
        valid: true,
        type: 'action',
        verb: matchedVerb,
        noun: matchedNoun,
        raw
      };
    }

    // Fallback: Check if first word is a direction in context
    if (this.directions[w1]) {
      return { valid: true, type: 'movement', direction: this.directions[w1], raw };
    }

    return {
      valid: false,
      type: 'unknown',
      raw,
      error: `I do not understand the word "${w1}".`
    };
  }
}
