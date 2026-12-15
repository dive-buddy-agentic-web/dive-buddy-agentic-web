// The practice arena: four drills a diver can run before they get in the water.
//
//   1. Pre-dive buddy check — put the five BWRAF steps in order.
//   2. Buoyancy and safety stop — a live depth, air and ascent-rate drill.
//   3. Emergency and hand signals — six situations, each with its own picture.
//   4. Score card — 70 points passes each course.
//
// The drawing and the numbers stay apart: the drills' rules are plain functions at the top
// of this file, so a test can check them, and Practice paints what those functions return.
// Nothing leaves the browser: the scores are kept in this browser's storage.

import { BWRAF } from './reference.js';

/** The four drills, as the tab row shows them. */
export const DRILLS = [
  { id: 'bwraf', name: 'Buddy check', hint: 'BWRAF, in order', icon: '✓' },
  { id: 'buoyancy', name: 'Buoyancy', hint: 'Down, hold, stop', icon: '≈' },
  { id: 'signals', name: 'Emergency', hint: 'Six situations', icon: '!' },
  { id: 'card', name: 'Scores', hint: '70 passes', icon: '★' },
];

/** The score a course needs to pass. */
export const PASS_MARK = 70;

/** Where the scores are kept in this browser. */
const STORAGE_KEY = 'divebuddy.practice.v1';

/**
 * One line on each BWRAF letter, for the ordering drill. The page's own BWRAF carries the
 * long version, so the two can never disagree about what a letter covers.
 */
export const BWRAF_HINTS = {
  B: 'BCD fills and dumps',
  W: 'Belt on, release clear',
  R: 'Every buckle done up',
  A: 'Valve open, both regs breathe',
  F: 'Mask, fins, signals agreed',
};

/** A small picture for each BWRAF letter, on a 48 by 48 box. */
const LETTER_ART = {
  B: `<svg viewBox="0 0 48 48" aria-hidden="true" class="letter-art">
      <path d="M13 14h22l-2 24H15z" fill="#25525c" stroke="#8fd0dc" stroke-width="1.8"/>
      <path d="M9 20h5v10H9z" fill="#8fd0dc"/><path d="M14 24h7" stroke="#8fd0dc" stroke-width="2"/>
      <circle cx="24" cy="33" r="3.4" fill="#f0b13b"/></svg>`,
  W: `<svg viewBox="0 0 48 48" aria-hidden="true" class="letter-art">
      <rect x="6" y="20" width="36" height="9" rx="3" fill="#1d4650" stroke="#8fd0dc" stroke-width="1.8"/>
      <rect x="10" y="15" width="7" height="8" rx="2" fill="#f0b13b"/>
      <rect x="19" y="15" width="7" height="8" rx="2" fill="#f0b13b"/>
      <rect x="28" y="15" width="7" height="8" rx="2" fill="#f0b13b"/>
      <rect x="19" y="22" width="10" height="6" rx="1.6" fill="#8fd0dc"/></svg>`,
  R: `<svg viewBox="0 0 48 48" aria-hidden="true" class="letter-art">
      <path d="M8 17h13a5 5 0 0 1 0 10H8" fill="none" stroke="#8fd0dc" stroke-width="2.4"/>
      <rect x="26" y="14" width="14" height="16" rx="4" fill="#1d4650" stroke="#8fd0dc" stroke-width="1.8"/>
      <path d="M30 14V9h6v5" fill="none" stroke="#f0b13b" stroke-width="2.2"/></svg>`,
  A: `<svg viewBox="0 0 48 48" aria-hidden="true" class="letter-art">
      <rect x="17" y="14" width="14" height="26" rx="6" fill="#1d4650" stroke="#8fd0dc" stroke-width="1.8"/>
      <rect x="22" y="8" width="4" height="7" rx="1.6" fill="#8fd0dc"/>
      <path d="M22 24c3-3 5 2 8-1" stroke="#8fd0dc" stroke-width="2" fill="none"/>
      <circle cx="24" cy="35" r="2.6" fill="#f0b13b"/></svg>`,
  F: `<svg viewBox="0 0 48 48" aria-hidden="true" class="letter-art">
      <rect x="8" y="17" width="32" height="16" rx="8" fill="#1d4650" stroke="#8fd0dc" stroke-width="1.8"/>
      <rect x="13" y="21" width="10" height="8" rx="3" fill="#8fd0dc"/>
      <rect x="25" y="21" width="10" height="8" rx="3" fill="#8fd0dc"/>
      <path d="M8 24H3m37 0h5" stroke="#8fd0dc" stroke-width="2"/></svg>`,
};

/** The big picture for each situation, on a 160 by 110 box. */
const SITUATION_ART = {
  thumb: `<svg viewBox="0 0 160 110" aria-hidden="true" class="situation-art">
      <circle cx="80" cy="55" r="46" fill="#0d3a45" opacity="0.55"/>
      <rect x="62" y="66" width="38" height="34" rx="12" fill="#f3d3b3" stroke="#b9855c" stroke-width="2"/>
      <rect x="56" y="44" width="46" height="28" rx="13" fill="#f3d3b3" stroke="#b9855c" stroke-width="2"/>
      <path d="M73 50v16M85 50v16M97 50v16" stroke="#cf9c76" stroke-width="1.7" stroke-linecap="round"/>
      <rect x="45" y="16" width="17" height="35" rx="8.5" fill="#f3d3b3" stroke="#b9855c" stroke-width="2" transform="rotate(-8 53 33)"/>
      <path d="M49 30h9" stroke="#cf9c76" stroke-width="1.6" stroke-linecap="round"/>
      <path d="M124 74V30m0 0-8 9m8-9 8 9" stroke="#22d3ee" stroke-width="3" fill="none" stroke-linecap="round"/></svg>`,
  ok: `<svg viewBox="0 0 160 110" aria-hidden="true" class="situation-art">
      <circle cx="80" cy="55" r="46" fill="#0d3a45" opacity="0.55"/>
      <rect x="46" y="60" width="46" height="40" rx="12" fill="#f3d3b3" stroke="#b9855c" stroke-width="2"/>
      <circle cx="64" cy="44" r="14" fill="none" stroke="#f3d3b3" stroke-width="8"/>
      <circle cx="64" cy="44" r="14" fill="none" stroke="#b9855c" stroke-width="2"/>
      <rect x="84" y="30" width="10" height="26" rx="5" fill="#f3d3b3" stroke="#b9855c" stroke-width="2"/>
      <rect x="97" y="34" width="10" height="22" rx="5" fill="#f3d3b3" stroke="#b9855c" stroke-width="2"/>
      <rect x="110" y="39" width="10" height="17" rx="5" fill="#f3d3b3" stroke="#b9855c" stroke-width="2"/>
      <path d="M28 96h104" stroke="#2b6b7a" stroke-width="2" stroke-dasharray="4 5"/></svg>`,
  throat: `<svg viewBox="0 0 160 110" aria-hidden="true" class="situation-art">
      <circle cx="80" cy="55" r="46" fill="#0d3a45" opacity="0.55"/>
      <circle cx="74" cy="38" r="19" fill="#f3d3b3" stroke="#b9855c" stroke-width="2"/>
      <rect x="64" y="54" width="20" height="34" rx="8" fill="#f3d3b3" stroke="#b9855c" stroke-width="2"/>
      <rect x="52" y="30" width="40" height="14" rx="7" fill="#0d3a45" stroke="#8fd0dc" stroke-width="2"/>
      <rect x="92" y="58" width="46" height="13" rx="6.5" fill="#f3d3b3" stroke="#b9855c" stroke-width="2" transform="rotate(-12 92 58)"/>
      <path d="M44 64h86" stroke="#ff7b6b" stroke-width="4" stroke-linecap="round"/>
      <text x="96" y="100" font-size="13" fill="#ffb3a8" font-family="inherit">no air</text></svg>`,
  gauge: `<svg viewBox="0 0 160 110" aria-hidden="true" class="situation-art">
      <circle cx="78" cy="56" r="38" fill="#0d3a45" stroke="#8fd0dc" stroke-width="3"/>
      <path d="M78 56 L48 74 A38 38 0 0 1 44 46 Z" fill="#ff7b6b" opacity="0.35"/>
      <path d="M78 56 L78 22" stroke="#22d3ee" stroke-width="4" stroke-linecap="round"/>
      <path d="M78 56 L96 82" stroke="#8fd0dc" stroke-width="2" stroke-dasharray="3 3"/>
      <circle cx="78" cy="56" r="4" fill="#8fd0dc"/>
      <text x="78" y="52" font-size="17" font-weight="bold" fill="#ffffff" text-anchor="middle" font-family="inherit">50</text>
      <text x="78" y="70" font-size="10" fill="#8fd0dc" text-anchor="middle" font-family="inherit">bar</text>
      <text x="128" y="26" font-size="11" fill="#ffb3a8" font-family="inherit">reserve</text></svg>`,
  ear: `<svg viewBox="0 0 160 110" aria-hidden="true" class="situation-art">
      <circle cx="80" cy="55" r="46" fill="#0d3a45" opacity="0.55"/>
      <path d="M70 24c16 0 26 12 26 26 0 10-5 15-5 22 0 6 4 8 4 14 0 6-5 11-13 11-9 0-14-6-14-12" fill="#f3d3b3" stroke="#b9855c" stroke-width="2"/>
      <path d="M72 44c6-4 12 0 10 6-2 5-8 4-8 10" fill="none" stroke="#b9855c" stroke-width="2"/>
      <path d="M40 78c4-4 8 4 12 0s8 4 12 0" fill="none" stroke="#ff7b6b" stroke-width="2.4"/>
      <path d="M118 78V34m0 0-7 8m7-8 7 8" stroke="#22d3ee" stroke-width="3" fill="none" stroke-linecap="round"/>
      <text x="118" y="98" font-size="11" fill="#8fd0dc" text-anchor="middle" font-family="inherit">up a little</text></svg>`,
  current: `<svg viewBox="0 0 160 110" aria-hidden="true" class="situation-art">
      <circle cx="80" cy="55" r="46" fill="#0d3a45" opacity="0.55"/>
      <path d="M14 34h56m0 0-9-6m9 6-9 6" stroke="#8fd0dc" stroke-width="3" fill="none" stroke-linecap="round"/>
      <path d="M20 52h66m0 0-9-6m9 6-9 6" stroke="#8fd0dc" stroke-width="3" fill="none" stroke-linecap="round"/>
      <path d="M30 70h50m0 0-8-5m8 5-8 5" stroke="#8fd0dc" stroke-width="2.4" fill="none" stroke-linecap="round"/>
      <ellipse cx="104" cy="62" rx="20" ry="9" fill="#1d4650" stroke="#f0b13b" stroke-width="2"/>
      <circle cx="126" cy="60" r="6" fill="#f3d3b3"/>
      <path d="M86 62 74 56l3 7-3 7z" fill="#8fd0dc"/>
      <path d="M96 92c10-4 20-4 30 0" stroke="#2b6b7a" stroke-width="3" fill="none"/></svg>`,
};

/**
 * The six situations of the emergency drill: what the buddy shows, what to do, and the one
 * line that explains it. The answer sits at a different place each time.
 */
export const SITUATIONS = [
  {
    tag: 'Hand signal',
    art: 'thumb',
    question: 'Your buddy makes a fist with the thumb up. What is it?',
    options: ['Go up', 'All good', 'Check my air', 'Look at me'],
    answer: 0,
    feedback: 'Thumb up means go up — never "nice dive". OK is a circle with thumb and forefinger.',
  },
  {
    tag: 'Hand signal',
    art: 'ok',
    question: 'A circle with thumb and forefinger, three fingers up. What is it?',
    options: ['Go down', 'Something is wrong', 'All good', 'Out of air'],
    answer: 2,
    feedback: 'That is OK. Always answer a buddy who gives you one.',
  },
  {
    tag: 'Hand signal',
    art: 'throat',
    question: 'Your buddy draws a flat hand across the throat. What do you do?',
    options: ['Wait and watch', 'Pass your octopus now', 'Signal stop', 'Go deeper'],
    answer: 1,
    feedback: 'Out of air. Give your octopus at once and ascend together, slowly.',
  },
  {
    tag: 'Emergency',
    art: 'gauge',
    question: 'At 15 m the gauge reads 50 bar. First move?',
    options: ['Signal your buddy and start up', 'Five more minutes', 'Drop weights and shoot up', 'Take the reg out to look'],
    answer: 0,
    feedback: '50 bar is the reserve. Tell your buddy, ascend under 9 m per minute, stop at 5 m.',
  },
  {
    tag: 'Emergency',
    art: 'ear',
    question: 'At 6 m one ear hurts and will not clear. What do you do?',
    options: ['Force it and keep going', 'Stop, rise a little, equalise gently', 'Hold your breath and push down', 'Fill your mask to equalise'],
    answer: 1,
    feedback: 'Pain means stop. Rise a metre, equalise gently, then descend again or turn the dive.',
  },
  {
    tag: 'Emergency',
    art: 'current',
    question: 'A strong current pushes you off the reef. Best move?',
    options: ['Swim straight into it', 'Float up and wait', 'Cross it to calmer water', 'Empty the BCD and lie down'],
    answer: 2,
    feedback: 'Cross the current at a right angle or hold the reef. Never swim head-on into it.',
  },
];

/**
 * Build a fresh buoyancy drill.
 *
 * One tick of the drill is two seconds of dive time, so depth moves in metres and the
 * ascent rate reads in metres per minute.
 *
 * :return: The drill's state.
 */
export function newSimulation() {
  return {
    depth: 0.4,
    rate: 9,
    lift: 0,
    air: 200,
    score: 100,
    stage: 1,
    hold: 0,
    lastEq: 0,
    needEq: false,
    ticks: 0,
    message: 'Ready when you are: sink to the band and equalise.',
    tone: 'note',
    finished: false,
  };
}

/**
 * Apply one of the drill's three buttons.
 *
 * :param state: The drill's state.
 * :param action: "inflate", "deflate" or "eq".
 * :return: The same state, changed.
 */
export function simAction(state, action) {
  if (!state || state.finished) {
    return state;
  }
  if (action === 'inflate') {
    state.lift = Math.max(-24, state.lift - 6);
    state.air = Math.max(0, state.air - 1);
  } else if (action === 'deflate') {
    state.lift = Math.min(24, state.lift + 6);
  } else if (action === 'eq') {
    state.needEq = false;
    state.lastEq = state.depth;
    state.message = 'Ears cleared.';
    state.tone = 'good';
  }
  return state;
}

/**
 * Advance the buoyancy drill by one tick.
 *
 * The three stages are: sink to 12–14 m, hold there, then rise and hold the 5 m stop.
 * A needed equalisation and an ascent faster than 9 m per minute both cost points.
 *
 * :param state: The drill's state.
 * :return: The same state, changed.
 */
export function stepSimulation(state) {
  if (!state || state.finished) {
    return state;
  }
  state.ticks += 1;
  // A diver sinks a little on their own, more as the water presses in, so the drill needs
  // a nudge of air now and then to hold a depth.
  const target = state.lift + (state.depth > 8 ? 3 : 1.2);
  state.rate = state.rate * 0.7 + target * 0.3;
  state.depth = Math.max(0, Math.min(20, state.depth + state.rate / 30));
  state.air = Math.max(0, state.air - 0.35);

  // Ears need clearing every 3 m going down.
  if (state.stage === 1 && state.depth - state.lastEq > 3.5 && !state.needEq) {
    state.needEq = true;
    state.message = 'Ears squeezing — equalise now.';
    state.tone = 'warn';
  }
  if (state.needEq) {
    if (state.ticks % 10 === 0) {
      state.score = Math.max(0, state.score - 4);
    }
  }

  const ascending = state.rate < 0;
  const ascentRate = ascending ? Math.round(-state.rate) : 0;
  if (ascentRate > 9) {
    state.message = `Too fast: ${ascentRate} m per minute. Add air slowly.`;
    state.tone = 'bad';
    if (state.ticks % 5 === 0) {
      state.score = Math.max(0, state.score - 5);
    }
  } else if (!state.needEq && state.message.startsWith('Too fast')) {
    state.message = 'Good ascent rate.';
    state.tone = 'good';
  }

  if (state.stage === 1 && state.depth >= 12 && state.depth <= 14.5 && !state.needEq) {
    state.stage = 2;
    state.hold = 0;
    state.message = 'Band reached. Hold it for 5 seconds.';
    state.tone = 'good';
  } else if (state.stage === 2) {
    if (state.depth >= 11.8 && state.depth <= 14.5) {
      state.hold += 1;
      if (state.hold >= 3) {
        state.stage = 3;
        state.hold = 0;
        state.message = 'Now rise slowly to the 5 m stop.';
        state.tone = 'good';
      }
    } else {
      state.hold = 0;
      state.message = 'Stay inside the 12–14 m band.';
      state.tone = 'warn';
    }
  } else if (state.stage === 3) {
    if (state.depth >= 4.2 && state.depth <= 6.2) {
      state.hold += 1;
      if (state.hold >= 3) {
        state.finished = true;
        state.message = `Safety stop done. ${Math.round(state.score)} points.`;
        state.tone = 'good';
      }
    } else if (state.depth < 2) {
      state.hold = 0;
      state.score = Math.max(0, state.score - 3);
      state.message = 'You skipped the 5 m stop. Go back down to it.';
      state.tone = 'bad';
    } else {
      state.hold = 0;
    }
  }

  if (state.air <= 0 && !state.finished) {
    state.finished = true;
    state.score = Math.max(0, state.score - 20);
    state.message = 'Out of air — plan to surface with 50 bar left.';
    state.tone = 'bad';
  }
  return state;
}

/**
 * Mark the ordering drill: each wrong pick costs 15 points, and 50 is the floor.
 *
 * :param wrong: How many picks were out of order.
 * :return: The score out of 100.
 */
export function orderingScore(wrong) {
  return Math.max(50, 100 - Math.max(0, Number(wrong) || 0) * 15);
}

/**
 * Mark the situations drill: the share answered right, out of 100.
 *
 * :param right: How many were answered right.
 * :param total: How many there were.
 * :return: The score out of 100.
 */
export function situationsScore(right, total) {
  if (!total) {
    return 0;
  }
  return Math.round((Math.max(0, Number(right) || 0) / total) * 100);
}

/**
 * Read the scores this browser kept.
 *
 * :return: One score per course, 0 when there is none.
 */
function loadScores() {
  const empty = { bwraf: 0, buoyancy: 0, signals: 0 };
  try {
    if (typeof localStorage === 'undefined') {
      return empty;
    }
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}');
    const read = {};
    for (const id of Object.keys(empty)) {
      const value = Number(saved[id]);
      read[id] = Number.isFinite(value) ? Math.max(0, Math.min(100, Math.round(value))) : 0;
    }
    return read;
  } catch (error) {
    return empty;
  }
}

/**
 * The four drills, and the drawing and the clock that run them.
 */
export class Practice {
  /** The scores, one per course, out of 100. */
  static scores = loadScores();

  /** Which drill the arena shows. */
  static drill = 'bwraf';

  /** The buoyancy drill's state, or null when it has not started. */
  static sim = null;

  /** The buoyancy drill's clock. */
  static timer = null;

  /** The ordering drill's progress: how far in, and how many wrong. */
  static order = { index: 0, wrong: 0, cards: [] };

  /** The situations drill's progress. */
  static quiz = { index: 0, right: 0 };

  /** True once the page's own buttons are wired. */
  static mounted = false;

  /**
   * Give the scores, with the total and which courses pass.
   *
   * :return: The report the page and the assistant both read.
   */
  static report() {
    const courses = DRILLS.filter((drill) => drill.id !== 'card').map((drill) => ({
      id: drill.id,
      name: drill.name,
      score: Practice.scores[drill.id] || 0,
      passed: (Practice.scores[drill.id] || 0) >= PASS_MARK,
    }));
    const total = courses.reduce((sum, course) => sum + course.score, 0);
    return {
      courses: courses,
      total: total,
      outOf: courses.length * 100,
      passMark: PASS_MARK,
      passed: courses.filter((course) => course.passed).length,
      allPassed: courses.every((course) => course.passed),
      drill: Practice.drill,
      note: 'Practice scores are kept in this browser only, one best score per drill. They are a dry-land drill, not a certification.',
    };
  }

  /**
   * Keep a score when it beats the one before.
   *
   * :param course: "bwraf", "buoyancy" or "signals".
   * :param score: The score out of 100.
   * :return: The report after the change.
   */
  static record(course, score) {
    const value = Math.max(0, Math.min(100, Math.round(Number(score) || 0)));
    if (value > (Practice.scores[course] || 0)) {
      Practice.scores[course] = value;
      Practice.save();
    }
    return Practice.report();
  }

  /**
   * Write the scores to this browser.
   */
  static save() {
    try {
      if (typeof localStorage !== 'undefined') {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(Practice.scores));
      }
    } catch (error) {
      // Private browsing refuses: the scores then last this page only.
    }
  }

  /**
   * Forget every score and start the drills again.
   *
   * :return: The report after the reset.
   */
  static resetScores() {
    Practice.scores = { bwraf: 0, buoyancy: 0, signals: 0 };
    try {
      if (typeof localStorage !== 'undefined') {
        localStorage.removeItem(STORAGE_KEY);
      }
    } catch (error) {
      // Nothing to remove when storage is closed.
    }
    return Practice.report();
  }

  /**
   * Open one drill, as the tab row and the assistant both do.
   *
   * :param id: The drill's id, or "" for whichever is open.
   * :return: {ok: true, drill, report} or {ok: false, reason}.
   */
  static open(id) {
    const wanted = String(id || '').trim();
    if (wanted && !DRILLS.some((drill) => drill.id === wanted)) {
      return {
        ok: false,
        field: 'drill',
        reason: `"${wanted}" is not a drill here. The drills are ${DRILLS.map((drill) => drill.id).join(', ')}.`,
      };
    }
    if (wanted) {
      Practice.select(wanted);
    }
    const panel = typeof document === 'undefined' ? null : document.querySelector('#arena');
    if (panel && typeof panel.scrollIntoView === 'function') {
      panel.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
    return { ok: true, drill: Practice.drill, report: Practice.report() };
  }

  /**
   * Wire the arena's own buttons, once.
   */
  static mount() {
    if (Practice.mounted || typeof document === 'undefined') {
      return;
    }
    const find = (id) => document.querySelector(`#${id}`);
    if (!find('practice-tabs')) {
      return;
    }
    for (const drill of DRILLS) {
      const tab = find(`practice-tab-${drill.id}`);
      if (tab) {
        tab.addEventListener('click', () => Practice.select(drill.id));
      }
    }
    find('bwraf-choices')?.addEventListener('click', (event) => {
      const pick = event?.target?.closest?.('[data-pick]');
      if (pick) {
        Practice.pickOrder(Number(pick.dataset.pick));
      }
    });
    find('bwraf-reset')?.addEventListener('click', () => Practice.startOrder());
    find('scenario-options')?.addEventListener('click', (event) => {
      const pick = event?.target?.closest?.('[data-answer]');
      if (pick) {
        Practice.answerSituation(Number(pick.dataset.answer));
      }
    });
    find('scenario-next')?.addEventListener('click', () => Practice.nextSituation());
    find('scenario-restart')?.addEventListener('click', () => Practice.startQuiz());
    find('sim-start')?.addEventListener('click', () => Practice.startSim());
    find('sim-inflate')?.addEventListener('click', () => Practice.press('inflate'));
    find('sim-eq')?.addEventListener('click', () => Practice.press('eq'));
    find('sim-deflate')?.addEventListener('click', () => Practice.press('deflate'));
    find('practice-reset')?.addEventListener('click', () => {
      Practice.stopSim();
      Practice.resetScores();
      Practice.startOrder();
      Practice.startQuiz();
      Practice.paintCard();
      Practice.paintTotal();
    });
    Practice.mounted = true;
    Practice.startOrder();
    Practice.startQuiz();
    Practice.paintCard();
    Practice.paintTotal();
    Practice.select(Practice.drill);
  }

  /**
   * Show one drill and hide the others.
   *
   * :param id: The drill's id.
   */
  static select(id) {
    Practice.drill = id;
    Practice.stopSim();
    if (typeof document === 'undefined') {
      return;
    }
    for (const drill of DRILLS) {
      const tab = document.querySelector(`#practice-tab-${drill.id}`);
      if (tab) {
        tab.setAttribute('class', drill.id === id ? 'arena-tab is-active' : 'arena-tab');
        tab.setAttribute('aria-selected', drill.id === id ? 'true' : 'false');
      }
      const panel = document.querySelector(`#drill-${drill.id}`);
      if (panel) {
        panel.hidden = drill.id !== id;
      }
    }
    if (id === 'card') {
      Practice.paintCard();
    }
    if (id === 'buoyancy') {
      Practice.paintSim();
    }
  }

  /* ---------- Drill 1: the BWRAF order ---------- */

  /**
   * Start the ordering drill again, with the five steps shuffled.
   */
  static startOrder() {
    const order = BWRAF.map((item) => item.key);
    const cards = order
      .map((key) => ({ key: key, sort: Math.random() }))
      .sort((first, second) => first.sort - second.sort)
      .map((card) => card.key);
    Practice.order = { index: 0, wrong: 0, cards: cards };
    Practice.paintOrder();
  }

  /**
   * Take one card in the ordering drill.
   *
   * :param cardIndex: The card's place in the shuffled row.
   */
  static pickOrder(cardIndex) {
    const card = Practice.order.cards[cardIndex];
    const expected = BWRAF[Practice.order.index]?.key;
    if (!card || !expected) {
      return;
    }
    if (Practice.order.index >= BWRAF.length) {
      return;
    }
    if (card === expected) {
      Practice.order.index += 1;
      if (Practice.order.index === BWRAF.length) {
        Practice.record('bwraf', orderingScore(Practice.order.wrong));
        Practice.paintTotal();
      }
      Practice.paintOrder();
    } else {
      Practice.order.wrong += 1;
      Practice.paintOrder(`Not yet. Step ${Practice.order.index + 1} is ${expected}.`);
    }
  }

  /**
   * Draw the ordering drill: the slots filled so far, and the shuffled cards.
   *
   * :param note: A line to show under the cards, or "" for none.
   */
  static paintOrder(note) {
    if (typeof document === 'undefined') {
      return;
    }
    const slots = document.querySelector('#bwraf-slots');
    if (slots) {
      slots.innerHTML = BWRAF.map((item, index) => {
        const done = index < Practice.order.index;
        return `<div class="slot${done ? ' is-filled' : ''}">${done
          ? `<b>${item.key}</b><span>${item.name}</span>`
          : `<b>${index + 1}</b><span>?</span>`}</div>`;
      }).join('');
    }
    const choices = document.querySelector('#bwraf-choices');
    if (choices) {
      const finished = Practice.order.index >= BWRAF.length;
      choices.innerHTML = Practice.order.cards.map((key, index) => {
        const item = BWRAF.find((entry) => entry.key === key);
        const used = BWRAF.findIndex((entry) => entry.key === key) < Practice.order.index;
        return `<button type="button" class="order-card${used ? ' is-used' : ''}" data-pick="${index}"${used || finished ? ' disabled' : ''}>
          <span class="order-icon">${LETTER_ART[key] || ''}</span>
          <span class="order-text"><strong>${item.name}</strong><small>${BWRAF_HINTS[key]}</small></span>
        </button>`;
      }).join('');
    }
    const feedback = document.querySelector('#bwraf-feedback');
    if (feedback) {
      if (Practice.order.index >= BWRAF.length) {
        const score = Practice.scores.bwraf || 0;
        feedback.setAttribute('class', 'arena-feedback is-good');
        feedback.innerHTML = `<b>${score} points</b> · order right after ${Practice.order.wrong} slip${Practice.order.wrong === 1 ? '' : 's'}. ${score >= PASS_MARK ? 'Course passed.' : 'Under 70 — run it again.'}`;
      } else if (note) {
        feedback.setAttribute('class', 'arena-feedback is-bad');
        feedback.textContent = note;
      } else {
        feedback.setAttribute('class', 'arena-feedback');
        feedback.textContent = `Next: step ${Practice.order.index + 1}.`;
      }
    }
    const reset = document.querySelector('#bwraf-reset');
    if (reset) {
      reset.hidden = Practice.order.index < BWRAF.length;
    }
  }

  /* ---------- Drill 2: buoyancy and the safety stop ---------- */

  /**
   * Start the buoyancy drill and its clock.
   */
  static startSim() {
    Practice.stopSim();
    Practice.sim = newSimulation();
    Practice.select('buoyancy');
    Practice.paintSim();
    const start = document.querySelector('#sim-start');
    if (start) {
      start.hidden = true;
    }
    const controls = document.querySelector('#sim-controls');
    if (controls) {
      controls.hidden = false;
    }
    Practice.timer = setInterval(() => Practice.tick(), 200);
  }

  /**
   * Stop the buoyancy drill's clock.
   */
  static stopSim() {
    if (Practice.timer) {
      clearInterval(Practice.timer);
      Practice.timer = null;
    }
  }

  /**
   * Advance the buoyancy drill by one tick and draw it.
   */
  static tick() {
    if (!Practice.sim) {
      return;
    }
    stepSimulation(Practice.sim);
    Practice.paintSim();
    if (Practice.sim.finished) {
      Practice.stopSim();
      const result = Practice.record('buoyancy', Practice.sim.score);
      Practice.paintTotal();
      Practice.sim.report = result;
    }
  }

  /**
   * Press one of the buoyancy drill's three buttons.
   *
   * :param action: "inflate", "eq" or "deflate".
   */
  static press(action) {
    if (!Practice.sim || Practice.sim.finished) {
      return;
    }
    simAction(Practice.sim, action);
    Practice.paintSim();
  }

  /**
   * Draw the buoyancy drill: the numbers, the diver's place and the one line of advice.
   */
  static paintSim() {
    if (typeof document === 'undefined') {
      return;
    }
    const state = Practice.sim || newSimulation();
    const depth = document.querySelector('#sim-depth');
    if (depth) {
      depth.textContent = `${state.depth.toFixed(1)} m`;
    }
    const ascent = Math.round(-state.rate);
    const rate = document.querySelector('#sim-rate');
    if (rate) {
      rate.textContent = state.rate < 0 ? `${ascent} ↑` : state.rate > 0 ? `${Math.round(state.rate)} ↓` : '0';
      rate.setAttribute('class', state.rate < 0 && ascent > 9 ? 'is-bad' : state.rate < 0 && ascent > 6 ? 'is-warn' : '');
    }
    const score = document.querySelector('#sim-score');
    if (score) {
      score.textContent = String(Math.round(state.score));
    }
    const alert = document.querySelector('#sim-alert');
    if (alert) {
      alert.textContent = state.message;
      alert.setAttribute('class', `sim-alert is-${state.tone || 'note'}`);
    }
    // The depth gauge: the arc fills as the diver sinks, and the needle swings with it.
    const depthArc = document.querySelector('#sim-depth-arc');
    if (depthArc) {
      // Inline style, because the stylesheet's own dash offset would win over an attribute.
      depthArc.style.strokeDashoffset = String(Math.round(264 * (1 - state.depth / 20)));
    }
    const depthNeedle = document.querySelector('#sim-depth-needle');
    if (depthNeedle) {
      depthNeedle.style.transform = `rotate(${(-135 + (state.depth / 20) * 270).toFixed(1)}deg)`;
    }
    const depthText = document.querySelector('#sim-depth-text');
    if (depthText) {
      depthText.textContent = state.depth.toFixed(1);
    }
    const depthGauge = document.querySelector('#sim-depth-gauge');
    if (depthGauge) {
      depthGauge.setAttribute('aria-label', `Depth ${state.depth.toFixed(1)} metres`);
    }
    // The air gauge is a countdown: a full ring at 200 bar, empty at 0.
    const airArc = document.querySelector('#sim-air-arc');
    if (airArc) {
      airArc.style.strokeDashoffset = String(Math.round(264 * (1 - state.air / 200)));
    }
    const airText = document.querySelector('#sim-air-text');
    if (airText) {
      airText.textContent = String(Math.round(state.air));
    }
    const airGauge = document.querySelector('#sim-air-gauge');
    if (airGauge) {
      airGauge.setAttribute('aria-label', `Air ${Math.round(state.air)} bar`);
    }
    const diver = document.querySelector('#sim-diver');
    if (diver) {
      diver.style.top = `${10 + (state.depth / 20) * 80}%`;
    }
    const target = document.querySelector('#sim-target');
    if (target) {
      target.hidden = state.stage !== 1 && state.stage !== 2;
      target.textContent = state.stage === 2 ? `Hold ${Math.min(3, state.hold)}/3 s` : '12–14 m band';
    }
    const eq = document.querySelector('#sim-eq');
    if (eq) {
      eq.setAttribute('class', state.needEq ? 'sim-button eq is-pulsing' : 'sim-button eq');
    }
    const start = document.querySelector('#sim-start');
    if (start && state.finished) {
      start.hidden = false;
    }
    const controls = document.querySelector('#sim-controls');
    if (controls && state.finished) {
      controls.hidden = true;
    }
  }

  /* ---------- Drill 3: emergency and hand signals ---------- */

  /**
   * Start the situations drill again.
   */
  static startQuiz() {
    Practice.quiz = { index: 0, right: 0 };
    Practice.paintSituation();
  }

  /**
   * Answer the situation on screen.
   *
   * :param optionIndex: The option the visitor chose.
   */
  static answerSituation(optionIndex) {
    const situation = SITUATIONS[Practice.quiz.index];
    if (!situation || Practice.quiz.answered) {
      return;
    }
    Practice.quiz.answered = true;
    const right = optionIndex === situation.answer;
    if (right) {
      Practice.quiz.right += 1;
    }
    Practice.paintSituation({ picked: optionIndex, right: right });
  }

  /**
   * Move to the next situation, or mark the drill when they are done.
   */
  static nextSituation() {
    Practice.quiz.index += 1;
    Practice.quiz.answered = false;
    if (Practice.quiz.index >= SITUATIONS.length) {
      Practice.record('signals', situationsScore(Practice.quiz.right, SITUATIONS.length));
      Practice.paintTotal();
    }
    Practice.paintSituation();
  }

  /**
   * Draw the situation on screen, with its picture and four short options.
   *
   * :param answer: {picked, right} once the visitor has answered, or nothing before.
   */
  static paintSituation(answer) {
    if (typeof document === 'undefined') {
      return;
    }
    const tag = document.querySelector('#scenario-tag');
    const art = document.querySelector('#scenario-art');
    const question = document.querySelector('#scenario-question');
    const options = document.querySelector('#scenario-options');
    const feedback = document.querySelector('#scenario-feedback');
    const next = document.querySelector('#scenario-next');
    const situation = SITUATIONS[Practice.quiz.index];
    if (!situation) {
      if (tag) {
        tag.textContent = 'Done';
      }
      if (art) {
        art.innerHTML = '';
      }
      if (question) {
        question.textContent = 'All six situations done.';
      }
      if (options) {
        options.innerHTML = '';
      }
      if (feedback) {
        const score = Practice.scores.signals || 0;
        feedback.setAttribute('class', 'arena-feedback is-good');
        feedback.innerHTML = `<b>${score} points</b> · ${Practice.quiz.right}/${SITUATIONS.length} right. ${score >= PASS_MARK ? 'Course passed.' : 'Under 70 — run it again.'}`;
      }
      if (next) {
        next.hidden = true;
      }
      const restart = document.querySelector('#scenario-restart');
      if (restart) {
        restart.hidden = false;
      }
      return;
    }
    if (tag) {
      tag.textContent = `${situation.tag} ${Practice.quiz.index + 1}/${SITUATIONS.length}`;
    }
    if (art) {
      art.innerHTML = SITUATION_ART[situation.art] || '';
    }
    if (question) {
      question.textContent = situation.question;
    }
    if (options) {
      options.innerHTML = situation.options.map((option, index) => {
        let state = '';
        if (answer) {
          if (index === situation.answer) {
            state = ' is-right';
          } else if (index === answer.picked) {
            state = ' is-wrong';
          }
        }
        return `<button type="button" class="order-card option${state}" data-answer="${index}"${answer ? ' disabled' : ''}>${option}</button>`;
      }).join('');
    }
    if (feedback) {
      if (answer) {
        feedback.setAttribute('class', `arena-feedback ${answer.right ? 'is-good' : 'is-bad'}`);
        feedback.innerHTML = `<b>${answer.right ? 'Right' : 'Not quite'}</b> — ${situation.feedback}`;
      } else {
        feedback.setAttribute('class', 'arena-feedback');
        feedback.textContent = 'Pick one.';
      }
    }
    if (next) {
      next.hidden = !answer;
    }
    const restart = document.querySelector('#scenario-restart');
    if (restart) {
      restart.hidden = true;
    }
  }

  /* ---------- Drill 4: the score card ---------- */

  /**
   * Draw the three course badges and the total.
   */
  static paintCard() {
    if (typeof document === 'undefined') {
      return;
    }
    const report = Practice.report();
    const rows = document.querySelector('#badge-rows');
    if (rows) {
      const icons = { bwraf: '✓', buoyancy: '≈', signals: '!' };
      rows.innerHTML = report.courses.map((course) => `<div class="badge-row${course.passed ? ' is-passed' : ''}">
        <span class="badge-icon">${icons[course.id] || '·'}</span>
        <span class="badge-text"><strong>${course.name}</strong><small>${course.score ? `${course.score} points` : 'not run yet'}</small></span>
        <span class="badge-state">${course.passed ? 'Passed' : '70 to pass'}</span>
      </div>`).join('');
    }
    const message = document.querySelector('#license-message');
    if (message) {
      message.setAttribute('class', report.allPassed ? 'license is-passed' : 'license');
      message.textContent = report.allPassed
        ? 'All three passed. You know the check, the ascent and the signals.'
        : `Two badges done? Keep going — ${report.passed} of 3 passed.`;
    }
    Practice.paintTotal();
  }

  /**
   * Draw the total beside the tabs.
   */
  static paintTotal() {
    if (typeof document === 'undefined') {
      return;
    }
    const report = Practice.report();
    const total = document.querySelector('#practice-total');
    if (total) {
      total.textContent = `${report.total} / ${report.outOf}`;
    }
  }
}
