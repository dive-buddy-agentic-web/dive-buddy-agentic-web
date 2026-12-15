// The page object behind every form on DiveBuddy AI.
//
// The page's own buttons and forms call these operations, and so do the agents through
// site-actions.js: one set of rules for both. Nothing here is rendered from anything but
// this state, so the assistant's change and the visitor's click land in the same place.

import { planDive, planFromArgs, estimateWeight, formatMinutes, NDL_TABLE, RULES } from './dive-model.js';
import { BWRAF, DIVE_TYPES, ESA_STEPS, LIMIT_ROWS, METHOD_NOTES, SITE_FACTS, SIGNALS } from './reference.js';
import { AGE_GROUPS, LEVELS, PACES, POINTS, ageGroupById, checkPost, dayFromToday, examplePosts, levelById, levelLabel, matchBuddies, paceById, pointById, readableDate } from './buddy-board.js';
import { Practice } from './practice.js';

/** The dive a plan is built from, as a visitor types it. */
const PLAN_DEFAULTS = { depthM: 18, bottomMin: 40, intervalMin: 60 };

/**
 * Escape text for the page's HTML.
 *
 * :param value: Text from the page's own data, or from a visitor.
 * :return: The text with the characters HTML reads replaced.
 */
function escapeHtml(value) {
  return String(value)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');
}

/**
 * Return today's date, worked out from the clock each time it is asked for, so a page
 * left open overnight reads the right day.
 *
 * :return: The date as YYYY-MM-DD and with its weekday.
 */
export function today() {
  const now = new Date();
  const iso = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
  const weekday = now.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' });
  return { iso: iso, readable: weekday };
}

/**
 * Read a number a visitor typed in a field.
 *
 * :param value: The field's text.
 * :return: The number, or null when the field is empty or not a number.
 */
function readNumber(value) {
  if (value === null || value === undefined || String(value).trim() === '') {
    return null;
  }
  const number = Number(value);
  return Number.isFinite(number) ? number : null;
}

/**
 * The page; one instance, created at load.
 */
export class DiveBuddyPage {
  constructor() {
    // Dives in order for today, each with the plan that was checked when it went in.
    this.plannedDives = [];
    // Bumped on every change to plannedDives, so a filed plan cannot file a stale list.
    this.version = 0;
    this.filedPlans = [];
    this.checklist = Object.fromEntries(BWRAF.map((item) => [item.key, false]));
    this.lastPlan = null;
    this.lastWeight = null;
    this.briefingType = DIVE_TYPES[0].id;
    this.feedback = { plan: '', file: '', weight: '', checklist: '', board: '' };
    // The visitor's own buddy posts. The examples ship with the page; these persist in
    // this browser only, because the site has no server.
    this.ownPosts = DiveBuddyPage.loadPosts();
    this.filters = { point: POINTS[0].id, date: '', level: '', solo: false, ageGroup: 'any', pace: 'any' };
    this.matches = null;
  }

  /**
   * Fill the static parts of the page, wire the forms, and render the state.
   */
  start() {
    this.renderStatic();
    this.renderAll();
    this.wire();
    Practice.mount();
    // Draw an example in the hero until the visitor builds one of their own.
    const example = planDive({ depthM: 18, bottomMin: 40 });
    if (example.ok) {
      this.setHtml('hero-profile', DiveBuddyPage.profileSvg(example));
    }
    const boardDate = this.el('board-date');
    if (boardDate && !boardDate.value) {
      boardDate.value = dayFromToday(7);
    }
    this.setText('hero-caption', 'An example: 18 m for 40 min. Build a plan and this strip draws yours — down, along the bottom, up to the 5 m stop, then the surface.');
  }

  /**
   * Find an element by id.
   *
   * :param id: The element's id, without "#".
   * :return: The element.
   */
  el(id) {
    return document.querySelector(`#${id}`);
  }

  /**
   * Write text into an element.
   *
   * :param id: The element's id.
   * :param text: The text to show.
   */
  setText(id, text) {
    const element = this.el(id);
    if (element) {
      element.textContent = text;
    }
  }

  /**
   * Write HTML into an element.
   *
   * :param id: The element's id.
   * :param html: The HTML, already escaped by the caller.
   */
  setHtml(id, html) {
    const element = this.el(id);
    if (element) {
      element.innerHTML = html;
    }
  }

  /**
   * Show or hide an element.
   *
   * :param id: The element's id.
   * @param visible: True to show it.
   */
  setHidden(id, visible) {
    const element = this.el(id);
    if (element) {
      element.hidden = !visible;
    }
  }

  /**
   * Render the parts of the page that never change while it is open.
   */
  renderStatic() {
    this.setHtml('limit-rows', LIMIT_ROWS.map((row) => `<tr><td>${row.depthM} m</td><td>${formatMinutes(row.ndlMin)}</td></tr>`).join(''));
    this.setText('reference-note', 'Planned against the row at or below your depth: a dive to 17 m is planned as 18 m, which is the table\'s own rule.');
    this.setText('reference-method', METHOD_NOTES.table);
    this.setHtml('signal-rows', SIGNALS.map((signal) => `<tr><td>${escapeHtml(signal.name)}</td><td>${escapeHtml(signal.how)}</td><td>${escapeHtml(signal.when)}</td></tr>`).join(''));
    this.setHtml('esa-steps', ESA_STEPS.map((step) => `<li>${escapeHtml(step)}</li>`).join(''));
    this.setHtml('dive-types', DIVE_TYPES.map((type) => `<button type="button" class="type-card" data-type="${type.id}" aria-pressed="${type.id === this.briefingType}">${escapeHtml(type.name)}</button>`).join(''));
    this.setHtml('facts-limits', SITE_FACTS.limits.map((line) => `<li>${escapeHtml(line)}</li>`).join(''));
    this.setHtml('facts-cannot', SITE_FACTS.cannot.map((line) => `<li>${escapeHtml(line)}</li>`).join(''));
    this.setText('disclaimer', SITE_FACTS.disclaimer);
    this.setText('facts-emergency', SITE_FACTS.emergency);
    this.setText('foot-method', `${METHOD_NOTES.repetitive} ${METHOD_NOTES.air}`);
    const pointOptions = POINTS.map((point) => `<option value="${point.id}">${escapeHtml(point.name)}</option>`).join('');
    this.setHtml('filter-point', pointOptions);
    this.setHtml('board-point', pointOptions);
    const levelOptions = LEVELS.map((level) => `<option value="${level.id}">${escapeHtml(levelLabel(level))}</option>`).join('');
    this.setHtml('board-level', levelOptions);
    this.setHtml('filter-level', `<option value="">Any</option>${levelOptions}`);
    const ageOptions = AGE_GROUPS.map((group) => `<option value="${group.id}">${escapeHtml(group.name)}</option>`).join('');
    this.setHtml('filter-age', ageOptions);
    this.setHtml('board-age', ageOptions);
    const paceOptions = PACES.map((pace) => `<option value="${pace.id}">${escapeHtml(pace.name)}</option>`).join('');
    this.setHtml('filter-pace', paceOptions);
    this.setHtml('board-pace', paceOptions);
    this.setText('board-caution', 'Example posts ship with this page and are not real divers. Everything stays in this browser: there is no server, so nothing here reaches another diver yet.');
    this.setHtml('board-points', POINTS.map((point) => `<li><strong>${escapeHtml(point.name)}</strong> · ${escapeHtml(point.country)} · ${escapeHtml(point.access)} · ${point.depthMinM}–${point.depthMaxM} m<em>${escapeHtml(point.note)}</em></li>`).join(''));
    this.setHtml('sample-queries', ['18 m for 40 minutes on a single tank: is that inside the limit?', 'After 24 m for 25 min this morning, what is left at 15 m after an hour?', 'How much weight for 68 kg, 5 mm wetsuit, aluminium tank, salt water?', 'Tick off R in BWRAF and tell me what it covers.', 'I am leading a drift dive tomorrow. What should the briefing cover?', 'Find me a buddy for Moalboal in two weeks. I am Open Water and plan about 18 m.', 'Find a solo buddy for Moalboal, 30s, relaxed pace. I am Advanced.', 'How am I doing on the practice drills?'].map((query) => `<li>${escapeHtml(query)}</li>`).join(''));
  }

  /**
   * Wire the page's own forms and buttons to the operations.
   */
  wire() {
    const planForm = this.el('plan-form');
    if (planForm) {
      planForm.addEventListener('submit', (event) => {
        if (event && event.preventDefault) {
          event.preventDefault();
        }
        this.buildPlanFromForm();
      });
    }
    const addButton = this.el('plan-add');
    if (addButton) {
      addButton.addEventListener('click', () => {
        this.addLastPlan();
      });
    }
    const fileForm = this.el('file-form');
    if (fileForm) {
      fileForm.addEventListener('submit', (event) => {
        if (event && event.preventDefault) {
          event.preventDefault();
        }
        this.fileFromForm();
      });
    }
    const weightForm = this.el('weight-form');
    if (weightForm) {
      weightForm.addEventListener('submit', (event) => {
        if (event && event.preventDefault) {
          event.preventDefault();
        }
        this.weightFromForm();
      });
    }
    const checklist = this.el('checklist');
    if (checklist) {
      checklist.addEventListener('change', (event) => {
        const key = event && event.target ? event.target.dataset?.key : null;
        if (key) {
          this.setChecklistItem({ key: key, checked: Boolean(event.target.checked) });
        }
      });
    }
    const boardForm = this.el('board-post-form');
    if (boardForm) {
      boardForm.addEventListener('submit', (event) => {
        if (event && event.preventDefault) {
          event.preventDefault();
        }
        this.postFromForm();
      });
    }
    const filterForm = this.el('board-filter-form');
    if (filterForm) {
      filterForm.addEventListener('submit', (event) => {
        if (event && event.preventDefault) {
          event.preventDefault();
        }
        this.showMatchesFromForm();
      });
    }
    const posts = this.el('board-posts');
    if (posts) {
      posts.addEventListener('click', (event) => {
        const id = event && event.target && event.target.dataset ? event.target.dataset.delete : null;
        if (id) {
          this.deletePost({ id: id });
        }
      });
    }
    const types = this.el('dive-types');
    if (types) {
      types.addEventListener('click', (event) => {
        const id = event && event.target && event.target.dataset ? event.target.dataset.type : null;
        if (id) {
          this.showBriefing(id);
        }
      });
    }
  }

  /**
   * Render every part of the page that follows the state.
   */
  renderAll() {
    this.renderBoard();
    this.renderDives();
    this.renderFiled();
    this.renderChecklist();
    this.renderBriefing();
    this.renderPlanResult();
    this.renderWeight();
  }

  /**
   * Read the plan form into the arguments the planner takes.
   *
   * :return: {ok: true, args} or {ok: false, reason, field} when the three previous-dive
   *   fields are not all filled or all empty.
   */
  readPlanForm() {
    const depthM = readNumber(this.el('plan-depth').value);
    const bottomMin = readNumber(this.el('plan-time').value);
    const firstDepthM = readNumber(this.el('plan-first-depth').value);
    const firstBottomMin = readNumber(this.el('plan-first-time').value);
    const intervalMin = readNumber(this.el('plan-interval').value);
    const filled = [firstDepthM, firstBottomMin, intervalMin].filter((value) => value !== null).length;
    if (filled > 0 && filled < 3) {
      const missing = firstDepthM === null ? 'first dive depth' : firstBottomMin === null ? 'first dive time' : 'surface interval';
      return { ok: false, field: 'plan-first', reason: `Fill the first dive's depth, its bottom time and the surface interval, or leave all three empty. The ${missing} is missing.` };
    }
    const args = { depthM: depthM === null ? PLAN_DEFAULTS.depthM : depthM, bottomMin: bottomMin === null ? PLAN_DEFAULTS.bottomMin : bottomMin };
    if (filled === 3) {
      args.previous = { depthM: firstDepthM, bottomMin: firstBottomMin, surfaceIntervalMin: intervalMin };
    }
    return { ok: true, args: args };
  }

  /**
   * Build the plan a visitor asked for from the form, show it, and keep it as the last plan.
   *
   * :return: The plan.
   */
  buildPlanFromForm() {
    const read = this.readPlanForm();
    if (!read.ok) {
      this.feedback.plan = read.reason;
      this.setFeedback('plan-feedback', read.reason);
      this.setText('plan-form-feedback', read.reason);
      return read;
    }
    const plan = planDive(read.args);
    this.setText('plan-form-feedback', '');
    if (!plan.ok) {
      this.feedback.plan = plan.reason;
      this.setText('plan-form-feedback', plan.reason);
      this.setText('plan-feedback', plan.reason);
      return plan;
    }
    this.lastPlan = plan;
    this.feedback.plan = '';
    this.setText('plan-feedback', '');
    this.renderPlanResult();
    return plan;
  }

  /**
   * Compute a plan without touching the page, for a question.
   *
   * :param args: depthM, bottomMin and an optional previous dive.
   * :return: The plan.
   */
  computePlan(args) {
    // The page and local rule mode pass the first dive as one object; a tool call passes
    // its three values as separate fields. Both end in one plan.
    return args && args.previous ? planDive(args) : planFromArgs(args);
  }

  /**
   * Show the last plan in the result card and draw its profile.
   */
  renderPlanResult() {
    const plan = this.lastPlan;
    this.setHidden('plan-empty', !plan);
    this.setHidden('plan-result', Boolean(plan));
    if (!plan) {
      this.setHidden('plan-add', false);
      return;
    }
    const tone = plan.status === 'over' ? 'bad' : plan.status === 'tight' ? 'warn' : 'good';
    const pill = this.el('plan-status');
    if (pill) {
      pill.textContent = plan.statusText;
      pill.className = `status-pill ${tone}`;
    }
    this.setText('plan-headline', `${plan.depthM} m for ${plan.bottomMin} min${plan.firstDive ? `, after ${plan.firstDive.depthM} m for ${plan.firstDive.bottomMin} min and a ${plan.firstDive.surfaceIntervalMin} min surface interval` : ', first dive of the day'}`);
    this.setText('plan-limit', `${formatMinutes(plan.tableLimitMin)} at ${plan.tableRowM} m${plan.rowNote ? ` · ${plan.rowNote}` : ''}`);
    this.setText('plan-rnt', plan.residualNitrogenMin ? `${formatMinutes(plan.residualNitrogenMin)} of the limit already used by the first dive` : 'None: first dive of the day');
    this.setText('plan-left', plan.status === 'over' ? `${Math.abs(plan.remainingMin)} min beyond the limit` : `${formatMinutes(plan.remainingMin)} left at this depth`);
    this.setText('plan-ascent', `${plan.profile.ascentText}, ${plan.profile.stopText}`);
    this.setText('plan-runtime', plan.profile.totalText);
    this.setText('plan-air', `${plan.air.litres} l · ${plan.air.shareText}`);
    this.setText('plan-loading', plan.loadingText);
    this.setText('plan-nofly', plan.noFlyText);
    this.setText('plan-note', plan.firstDive ? METHOD_NOTES.repetitive : plan.air.assumptionText);
    this.setHtml('plan-warnings', plan.warnings.map((warning) => `<li>${escapeHtml(warning)}</li>`).join(''));
    this.setHidden('plan-add', true);
    this.setHtml('hero-profile', DiveBuddyPage.profileSvg(plan));
    this.setText('hero-caption', `${plan.depthM} m for ${plan.bottomMin} min · ${plan.profile.totalText} in the water`);
  }

  /**
   * Draw a plan as an SVG profile: down, along the bottom, up to the stop, then the surface.
   *
   * :param plan: The plan to draw.
   * :return: The SVG as text, using the plan's own numbers.
   */
  static profileSvg(plan) {
    const width = 320;
    const height = 180;
    const pad = 18;
    const maxDepth = Math.max(20, plan.depthM + 5);
    const total = Math.max(1, plan.profile.totalMin);
    const x = (minutes) => pad + (minutes / total) * (width - pad * 2);
    const y = (depth) => pad + (depth / maxDepth) * (height - pad * 2);
    const descent = plan.depthM / RULES.descentRateMpm;
    const toStop = Math.max(0, plan.depthM - RULES.stopDepthM) / RULES.ascentRateMpm;
    const stop = plan.depthM >= 10 ? RULES.stopMin : 0;
    const last = RULES.stopDepthM / RULES.ascentRateMpm;
    const points = [
      [0, 0], [descent, plan.depthM], [descent + plan.bottomMin, plan.depthM],
      [descent + plan.bottomMin + toStop, RULES.stopDepthM],
      [descent + plan.bottomMin + toStop + stop, RULES.stopDepthM],
      [descent + plan.bottomMin + toStop + stop + last, 0],
    ];
    const line = points.map(([minutes, depth]) => `${x(minutes).toFixed(1)},${y(depth).toFixed(1)}`).join(' ');
    const stopLine = y(RULES.stopDepthM).toFixed(1);
    return `<svg viewBox="0 0 ${width} ${height}" role="presentation" class="profile-svg">
      <line x1="${pad}" y1="${pad}" x2="${width - pad}" y2="${pad}" class="profile-surface"></line>
      <line x1="${pad}" y1="${stopLine}" x2="${width - pad}" y2="${stopLine}" class="profile-stopline"></line>
      <polyline points="${line}" class="profile-line"></polyline>
      <text x="${pad}" y="${height - 4}" class="profile-label">0</text>
      <text x="${width - pad}" y="${height - 4}" class="profile-label" text-anchor="end">${Math.round(total)} min</text>
      <text x="${width - pad}" y="${(Number(stopLine) + 12).toFixed(1)}" class="profile-label" text-anchor="end">5 m stop</text>
      <text x="${pad + 2}" y="${(Number(y(plan.depthM)) + 4).toFixed(1)}" class="profile-label">${plan.depthM} m</text>
    </svg>`;
  }

  /**
   * Put the last built plan on today's list, as the site's own button does.
   *
   * :return: The operation's result.
   */
  addLastPlan() {
    if (!this.lastPlan) {
      return { ok: false, reason: 'Build a plan first.' };
    }
    const plan = this.lastPlan;
    const previous = plan.firstDive ? { depthM: plan.firstDive.depthM, bottomMin: plan.firstDive.bottomMin, surfaceIntervalMin: plan.firstDive.surfaceIntervalMin } : null;
    return this.addPlannedDive({ depthM: plan.depthM, bottomMin: plan.bottomMin, previous: previous });
  }

  /**
   * Add a dive to today's plan, checked against the limits first.
   *
   * :param args: depthM, bottomMin and the previous dive when one is planned.
   * :return: {ok: true, dives, version, added} or {ok: false, reason, field}.
   */
  addPlannedDive(args) {
    const depthM = readNumber(args.depthM);
    const bottomMin = readNumber(args.bottomMin);
    let previous = args.previous || null;
    if (!previous && this.plannedDives.length) {
      const last = this.plannedDives.at(-1);
      previous = { depthM: last.plan.depthM, bottomMin: last.plan.bottomMin, surfaceIntervalMin: readNumber(args.surfaceIntervalMin) ?? PLAN_DEFAULTS.intervalMin };
    }
    const plan = planDive({ depthM: depthM, bottomMin: bottomMin, previous: previous });
    if (!plan.ok) {
      this.setFeedback('plan-feedback', plan.reason);
      return plan;
    }
    if (plan.status === 'over') {
      const reason = `${plan.warnings[0] || `${bottomMin} min at ${depthM} m is beyond the limit.`} It is not added to today's plan.`;
      this.setFeedback('plan-feedback', reason);
      return { ok: false, field: 'bottomMin', reason: reason };
    }
    const entry = {
      number: this.plannedDives.length + 1,
      depthM: plan.depthM,
      bottomMin: plan.bottomMin,
      status: plan.status,
      totalText: plan.profile.totalText,
      limitText: `${formatMinutes(plan.tableLimitMin)} limit at ${plan.tableRowM} m`,
      leftText: `${formatMinutes(plan.remainingMin)} left`,
      residualNitrogenMin: plan.residualNitrogenMin,
      plan: plan,
    };
    this.plannedDives.push(entry);
    this.version += 1;
    this.setFeedback('plan-feedback', '');
    this.renderDives();
    this.renderFiled();
    return { ok: true, dives: this.publicDives(), version: this.version, added: DiveBuddyPage.publicDive(entry) };
  }

  /**
   * Take one dive off today's plan.
   *
   * :param args: number, the dive's place in the list, counting from 1.
   * :return: {ok: true, dives, version} or {ok: false, reason}.
   */
  removePlannedDive(args) {
    const number = readNumber(args.number);
    if (number === null || !Number.isInteger(number) || number < 1 || number > this.plannedDives.length) {
      const reason = this.plannedDives.length ? `There is no dive ${args.number} in today's plan. It has ${this.plannedDives.length}.` : 'Today\'s plan is empty, so there is nothing to remove.';
      this.setFeedback('plan-feedback', reason);
      return { ok: false, field: 'number', reason: reason };
    }
    const [removed] = this.plannedDives.splice(number - 1, 1);
    this.plannedDives.forEach((entry, index) => {
      entry.number = index + 1;
    });
    this.version += 1;
    this.setFeedback('plan-feedback', '');
    this.renderDives();
    this.renderFiled();
    return { ok: true, dives: this.publicDives(), version: this.version, removed: DiveBuddyPage.publicDive(removed) };
  }

  /**
   * Give one planned dive as plain data.
   *
   * :param entry: The planned dive.
   * :return: The dive without the full plan behind it.
   */
  static publicDive(entry) {
    return {
      number: entry.number,
      depthM: entry.depthM,
      bottomMin: entry.bottomMin,
      status: entry.status,
      totalText: entry.totalText,
      limitText: entry.limitText,
      leftText: entry.leftText,
      residualNitrogenMin: entry.residualNitrogenMin,
      warnings: entry.plan.warnings,
      noFlyText: entry.plan.noFlyText,
      airText: `${entry.plan.air.litres} l, ${entry.plan.air.shareText}`,
    };
  }

  /**
   * Give today's plan as plain data.
   *
   * :return: The dives, in order.
   */
  publicDives() {
    return this.plannedDives.map((entry) => DiveBuddyPage.publicDive(entry));
  }

  /**
   * Check a plan that is about to be filed, without changing anything. The confirmation
   * dialog calls this too, so a plan the site would refuse opens no dialog.
   *
   * :param args: diverName, optional buddyName and notes, and expectedVersion.
   * :return: {ok: true, details} or {ok: false, reason, field}.
   */
  checkFilePlan(args) {
    const name = String(args.diverName ?? '').trim();
    const buddy = String(args.buddyName ?? '').trim();
    const notes = String(args.notes ?? '').trim();
    if (!name) {
      return { ok: false, field: 'diverName', reason: 'A filed plan needs the name of the diver filing it.' };
    }
    if (name.length > 60) {
      return { ok: false, field: 'diverName', reason: 'The diver\'s name must be 60 characters or fewer.' };
    }
    if (buddy.length > 60) {
      return { ok: false, field: 'buddyName', reason: 'The buddy\'s name must be 60 characters or fewer.' };
    }
    if (notes.length > 300) {
      return { ok: false, field: 'notes', reason: 'Notes must be 300 characters or fewer.' };
    }
    if (!this.plannedDives.length) {
      return { ok: false, field: 'plan', reason: 'There is nothing in today\'s plan to file. Add a dive first.' };
    }
    const expected = readNumber(args.expectedVersion);
    if (expected === null || expected !== this.version) {
      return { ok: false, field: 'expectedVersion', reason: `Today's plan has changed since it was read (it is version ${this.version} now). Read it again and file it from the new one.` };
    }
    const depths = this.plannedDives.map((entry) => entry.depthM);
    const totalMin = this.plannedDives.reduce((sum, entry) => sum + entry.plan.profile.totalMin, 0);
    const worst = this.plannedDives.reduce((worst, entry) => (entry.status === 'over' ? entry : worst), null);
    if (worst) {
      return { ok: false, field: 'plan', reason: `Dive ${worst.number} is beyond the no-decompression limit, so the plan cannot be filed.` };
    }
    return {
      ok: true,
      details: {
        'Diver': name,
        'Buddy': buddy || 'not given',
        'Dives': this.plannedDives.map((entry) => `${entry.depthM} m · ${entry.bottomMin} min`).join(' → '),
        'Deepest': `${Math.max(...depths)} m`,
        'Total runtime': formatMinutes(totalMin),
        'Notes': notes || 'none',
        'Plan version': String(this.version),
      },
    };
  }

  /**
   * File today's plan. The visitor cannot edit or delete a filed plan on this page.
   *
   * :param args: The checked arguments.
   * :return: The receipt, or {ok: false, reason}.
   * :raises Error: Only on an unexpected failure, which the runtime reports as unknown.
   */
  fileDivePlan(args) {
    const checked = this.checkFilePlan(args);
    if (!checked.ok) {
      this.setFeedback('file-feedback', checked.reason);
      return { ok: false, field: checked.field, reason: checked.reason };
    }
    const record = {
      code: DiveBuddyPage.newCode(this.filedPlans.map((plan) => plan.code)),
      filedAt: today().readable,
      diverName: String(args.diverName).trim(),
      buddyName: String(args.buddyName ?? '').trim(),
      notes: String(args.notes ?? '').trim(),
      version: this.version,
      dives: this.plannedDives.map((entry) => ({ depthM: entry.depthM, bottomMin: entry.bottomMin, totalText: entry.totalText, leftText: entry.leftText })),
      noFlyText: this.plannedDives.at(-1).plan.noFlyText,
    };
    this.filedPlans.unshift(record);
    this.setFeedback('file-feedback', '');
    this.renderFiled();
    return {
      ok: true,
      code: record.code,
      filedAt: record.filedAt,
      dives: record.dives,
      diverName: record.diverName,
      buddyName: record.buddyName,
      notes: record.notes,
      noFlyText: record.noFlyText,
    };
  }

  /**
   * Make a plan code that is not in use.
   *
   * :param used: The codes already filed.
   * :return: A code such as "DB-7K3Q".
   */
  static newCode(used) {
    const letters = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    for (let attempt = 0; attempt < 50; attempt += 1) {
      let code = 'DB-';
      for (let index = 0; index < 4; index += 1) {
        code += letters[Math.floor(Math.random() * letters.length)];
      }
      if (!used.includes(code)) {
        return code;
      }
    }
    return `DB-${Date.now().toString(36).toUpperCase().slice(-4)}`;
  }

  /**
   * File the plan from the page's own form, as its button does.
   *
   * :return: The operation's result.
   */
  fileFromForm() {
    return this.fileDivePlan({
      diverName: this.el('file-name').value,
      buddyName: this.el('file-buddy').value,
      notes: this.el('file-notes').value,
      expectedVersion: this.version,
    });
  }

  /**
   * Tick or untick one BWRAF box.
   *
   * :param args: key, and checked.
   * :return: {ok: true, checklist, done, total} or {ok: false, reason}.
   */
  setChecklistItem(args) {
    const key = String(args.key ?? '').toUpperCase();
    if (!Object.hasOwn(this.checklist, key)) {
      this.setFeedback('checklist-feedback', `"${args.key}" is not one of the BWRAF letters: B, W, R, A or F.`);
      return { ok: false, field: 'key', reason: `"${args.key}" is not one of the BWRAF letters: B, W, R, A or F.` };
    }
    this.checklist[key] = Boolean(args.checked);
    this.setFeedback('checklist-feedback', '');
    this.renderChecklist();
    return this.checklistState();
  }

  /**
   * Give the checklist state.
   *
   * :return: The items with their state, and how many are done.
   */
  checklistState() {
    const items = BWRAF.map((item) => ({ key: item.key, name: item.name, summary: item.summary, checked: this.checklist[item.key] }));
    const done = items.filter((item) => item.checked).length;
    return { ok: true, items: items, checklist: { ...this.checklist }, done: done, total: items.length, next: items.find((item) => !item.checked)?.key ?? null };
  }

  /**
   * Estimate weight from the page's own form, as its button does.
   *
   * :return: The operation's result.
   */
  weightFromForm() {
    const result = estimateWeight({
      bodyWeightKg: readNumber(this.el('weight-body').value),
      suit: this.el('weight-suit').value,
      water: this.el('weight-water').value,
      tank: this.el('weight-tank').value,
      experience: this.el('weight-exp').value,
    });
    if (!result.ok) {
      this.setFeedback('weight-feedback', result.reason);
      return result;
    }
    this.lastWeight = { ...result, input: { bodyWeightKg: readNumber(this.el('weight-body').value), suit: this.el('weight-suit').value, water: this.el('weight-water').value, tank: this.el('weight-tank').value, experience: this.el('weight-exp').value } };
    this.setFeedback('weight-feedback', '');
    this.renderWeight();
    return result;
  }

  /**
   * Estimate weight without touching the page, for a question.
   *
   * :param args: bodyWeightKg, suit, water, tank and experience.
   * :return: The estimate.
   */
  computeWeight(args) {
    return estimateWeight(args);
  }

  /**
   * Show the briefing for one dive type.
   *
   * :param id: The dive type's id.
   * :return: {ok: true, briefing} or {ok: false, reason}.
   */
  showBriefing(id) {
    const type = DIVE_TYPES.find((entry) => entry.id === id);
    if (!type) {
      return { ok: false, field: 'diveType', reason: `"${id}" is not one of the dive types on this page.` };
    }
    this.briefingType = type.id;
    this.renderBriefing();
    return { ok: true, briefing: DiveBuddyPage.briefingOf(type) };
  }

  /**
   * Give the briefing for one dive type, without changing the page.
   *
   * :param id: The dive type's id.
   * :return: {ok: true, briefing} or {ok: false, reason}.
   */
  getBriefing(id) {
    const type = DIVE_TYPES.find((entry) => entry.id === id);
    if (!type) {
      return { ok: false, field: 'diveType', reason: `"${id}" is not a dive type here. The types are ${DIVE_TYPES.map((entry) => entry.id).join(', ')}.` };
    }
    return { ok: true, briefing: DiveBuddyPage.briefingOf(type), signals: SIGNALS, esaSteps: ESA_STEPS };
  }

  /**
   * Give a dive type's briefing as plain data.
   *
   * :param type: The dive type.
   * :return: The briefing.
   */
  static briefingOf(type) {
    return {
      id: type.id,
      name: type.name,
      summary: type.summary,
      hazards: type.hazards,
      checks: type.checks,
      signal: type.signal,
      currentRisk: type.current,
    };
  }

  /**
   * Render today's plan.
   */
  renderDives() {
    this.setHtml('today-dives', this.plannedDives.map((entry) => `<li class="dive-item">
      <span class="dive-number">${entry.number}</span>
      <span class="dive-body">
        <strong>${entry.depthM} m · ${entry.bottomMin} min</strong>
        <span class="dive-meta">${escapeHtml(entry.limitText)} · ${escapeHtml(entry.leftText)} · ${escapeHtml(entry.totalText)} in the water</span>
      </span>
      <button type="button" class="link-button" data-remove="${entry.number}">Remove</button>
    </li>`).join(''));
    this.setHidden('today-empty', this.plannedDives.length === 0);
    this.setText('plan-version', this.plannedDives.length ? `Plan version ${this.version}. The assistant reads this version before filing.` : 'No dives yet.');
    const list = this.el('today-dives');
    if (list && !list.__wired) {
      list.addEventListener('click', (event) => {
        const number = event && event.target && event.target.dataset ? event.target.dataset.remove : null;
        if (number) {
          this.removePlannedDive({ number: number });
        }
      });
      list.__wired = true;
    }
  }

  /**
   * Render the filed plans.
   */
  renderFiled() {
    this.setHtml('filed-plans', this.filedPlans.map((plan) => `<li class="filed-item">
      <div class="filed-head"><span class="filed-code">${escapeHtml(plan.code)}</span><span class="filed-when">${escapeHtml(plan.filedAt)}</span></div>
      <p class="filed-line">${escapeHtml(plan.diverName)}${plan.buddyName ? ` · buddy ${escapeHtml(plan.buddyName)}` : ''} · ${plan.dives.map((dive) => `${dive.depthM} m ${dive.bottomMin} min`).join(' → ')}</p>
      ${plan.notes ? `<p class="filed-note">${escapeHtml(plan.notes)}</p>` : ''}
      <p class="filed-note">Locked: a filed plan cannot be edited or deleted here.</p>
    </li>`).join(''));
    this.setHidden('filed-empty', this.filedPlans.length === 0);
  }

  /**
   * Render the BWRAF checklist.
   */
  renderChecklist() {
    this.setHtml('checklist', BWRAF.map((item) => {
      const checked = this.checklist[item.key];
      return `<li class="check-item${checked ? ' is-done' : ''}">
        <label>
          <input type="checkbox" data-key="${item.key}" ${checked ? 'checked' : ''}>
          <span class="check-letter">${item.key}</span>
          <span class="check-body"><strong>${escapeHtml(item.name)}</strong><span>${escapeHtml(item.summary)}</span></span>
        </label>
        <ul class="check-steps">${item.steps.map((step) => `<li>${escapeHtml(step)}</li>`).join('')}</ul>
      </li>`;
    }).join(''));
    const done = Object.values(this.checklist).filter(Boolean).length;
    this.setText('checklist-count', `${done} of ${BWRAF.length} done${done === BWRAF.length ? ' · ready to get in' : ''}`);
  }

  /**
   * Render the briefing panel for the chosen dive type.
   */
  renderBriefing() {
    const type = DIVE_TYPES.find((entry) => entry.id === this.briefingType) || DIVE_TYPES[0];
    this.setText('briefing-title', type.name);
    this.setText('briefing-summary', type.summary);
    this.setHtml('briefing-hazards', type.hazards.map((line) => `<li>${escapeHtml(line)}</li>`).join(''));
    this.setHtml('briefing-checks', type.checks.map((line) => `<li>${escapeHtml(line)}</li>`).join(''));
    this.setText('briefing-signal', `${type.signal} Current risk for this kind of dive: ${type.current}.`);
    const cards = this.el('dive-types');
    if (cards && cards.children) {
      for (const child of cards.children) {
        if (child.dataset && child.dataset.type === type.id) {
          child.setAttribute('aria-pressed', 'true');
        } else if (child.setAttribute) {
          child.setAttribute('aria-pressed', 'false');
        }
      }
    }
  }

  /**
   * Render the weight estimate.
   */
  renderWeight() {
    const weight = this.lastWeight;
    if (!weight) {
      this.setText('weight-result', '');
      this.setHtml('weight-notes', '');
      return;
    }
    this.setText('weight-result', `${weight.kilograms} kg (${weight.pounds} lb) · ${weight.breakdownText}`);
    this.setHtml('weight-notes', weight.notes.map((note) => `<li>${escapeHtml(note)}</li>`).join(''));
  }

  /**
   * Write a message under a form.
   *
   * :param id: The element's id.
   * :param text: The message, or an empty string to clear it.
   */
  setFeedback(id, text) {
    this.setText(id, text);
  }

  /**
   * Every post on the board: the examples, and the visitor's own.
   *
   * :return: The posts, soonest first.
   */
  boardPosts() {
    const posts = examplePosts().concat(this.ownPosts);
    return posts.sort((first, second) => first.date.localeCompare(second.date));
  }

  /**
   * Read the posts this browser kept.
   *
   * :return: The visitor's own posts, or an empty list when there is no storage or the
   *   record cannot be read.
   */
  static loadPosts() {
    try {
      if (typeof localStorage === 'undefined') {
        return [];
      }
      const saved = JSON.parse(localStorage.getItem('divebuddy.buddyPosts.v1') || '[]');
      return Array.isArray(saved) ? saved.filter((post) => post && post.id && post.point && post.date) : [];
    } catch (error) {
      return [];
    }
  }

  /**
   * Keep the visitor's own posts in this browser.
   */
  savePosts() {
    try {
      if (typeof localStorage !== 'undefined') {
        localStorage.setItem('divebuddy.buddyPosts.v1', JSON.stringify(this.ownPosts));
      }
    } catch (error) {
      // Private browsing and a full disk both refuse: the board then lasts this page only.
    }
  }

  /**
   * Give the board as plain data, with the points and levels to choose from.
   *
   * :return: The board.
   */
  getBoard() {
    const date = today();
    return {
      today: date,
      points: POINTS.map((point) => ({ id: point.id, name: point.name, country: point.country, access: point.access, depthMinM: point.depthMinM, depthMaxM: point.depthMaxM, note: point.note })),
      levels: LEVELS.map((level) => ({ id: level.id, name: level.name, label: levelLabel(level), rank: level.rank })),
      ageGroups: AGE_GROUPS.map((group) => ({ id: group.id, name: group.name })),
      paces: PACES.map((pace) => ({ id: pace.id, name: pace.name })),
      filters: { ...this.filters },
      posts: this.boardPosts().map((post) => DiveBuddyPage.publicPost(post)),
      ownPosts: this.ownPosts.length,
      examplePosts: examplePosts().length,
      note: 'The posts without a name of yours are examples that ship with this page. Everything here is kept in this browser: no one else can see a post yet, because this site has no server.',
    };
  }

  /**
   * Give one post as plain data.
   *
   * :param post: The post.
   * :return: The post with readable names for its point and level.
   */
  static publicPost(post) {
    const point = pointById(post.point);
    const level = levelById(post.level);
    const pace = paceById(post.pace || 'any');
    return {
      id: post.id,
      name: post.name,
      point: post.point,
      pointName: point ? point.name : post.point,
      date: post.date,
      dateReadable: readableDate(post.date),
      level: post.level,
      levelName: level ? level.name : post.level,
      levelLabel: levelLabel(level),
      solo: Boolean(post.solo),
      ageGroup: post.ageGroup || 'any',
      pace: post.pace || 'any',
      paceName: pace ? pace.name : (post.pace || 'any'),
      planDepthM: post.planDepthM,
      note: post.note,
      own: Boolean(post.own),
    };
  }

  /**
   * Draw a post's tags: solo, age group, pace and level, as small pills.
   *
   * :param data: The post, from publicPost() or a match.
   * :return: The pills as HTML, already escaped.
   */
  static tags(data) {
    const tags = [];
    if (data.solo) {
      tags.push('<span class="tag tag-solo"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="7" r="3.4" fill="currentColor"/><path d="M4.8 20c.4-4.2 3.4-6.6 7.2-6.6S18.8 15.8 19.2 20z" fill="currentColor"/></svg>Solo</span>');
    }
    if (data.ageGroup && data.ageGroup !== 'any') {
      tags.push(`<span class="tag tag-age">${escapeHtml(data.ageGroup)}</span>`);
    }
    if (data.pace && data.pace !== 'any' && data.paceName) {
      tags.push(`<span class="tag tag-pace">${escapeHtml(data.paceName)}</span>`);
    }
    if (data.levelLabel) {
      tags.push(`<span class="tag tag-level">${escapeHtml(data.levelLabel)}</span>`);
    }
    return tags.join('');
  }

  /**
   * Rank the board against a diver's point, date, level and depth.
   *
   * :param query: point, date, level and maxDepthM, any of which may be left out.
   * :return: The matches, best first.
   */
  findBuddies(query) {
    const asked = query || {};
    if (asked.point && !pointById(asked.point)) {
      return { ok: false, field: 'point', reason: `"${asked.point}" is not a point on this board.`, points: POINTS.map((point) => point.id) };
    }
    if (asked.level && !levelById(asked.level)) {
      return { ok: false, field: 'level', reason: `"${asked.level}" is not a level here. The levels are ${LEVELS.map((level) => level.id).join(', ')}.` };
    }
    if (asked.ageGroup && asked.ageGroup !== 'any' && !ageGroupById(asked.ageGroup)) {
      return { ok: false, field: 'ageGroup', reason: `"${asked.ageGroup}" is not an age group here. The groups are ${AGE_GROUPS.map((group) => group.id).join(', ')}.` };
    }
    if (asked.pace && asked.pace !== 'any' && !paceById(asked.pace)) {
      return { ok: false, field: 'pace', reason: `"${asked.pace}" is not a dive pace here. The paces are ${PACES.map((pace) => pace.id).join(', ')}.` };
    }
    if (asked.date && !/^\d{4}-\d{2}-\d{2}$/.test(String(asked.date))) {
      return { ok: false, field: 'date', reason: 'Give the date as YYYY-MM-DD.' };
    }
    if (asked.maxDepthM !== undefined && asked.maxDepthM !== null && !(Number(asked.maxDepthM) >= 5 && Number(asked.maxDepthM) <= 40)) {
      return { ok: false, field: 'maxDepthM', reason: 'The depth you plan to dive must be between 5 and 40 m.' };
    }
    return matchBuddies(this.boardPosts(), asked, today().iso);
  }

  /**
   * Post a request on the board, after the site's own check.
   *
   * :param args: point, date, level, planDepthM, note and an optional name.
   * :return: {ok: true, post, posts} or {ok: false, reason, field}.
   */
  postRequest(args) {
    const checked = checkPost(args, today().iso);
    if (!checked.ok) {
      this.setFeedback('board-feedback', checked.reason);
      return checked;
    }
    const post = {
      id: `own-${Date.now().toString(36)}-${this.ownPosts.length + 1}`,
      name: String(args.name ?? '').trim() || 'You',
      point: args.point,
      date: args.date,
      level: args.level,
      solo: Boolean(args.solo),
      ageGroup: args.ageGroup || 'any',
      pace: args.pace || 'any',
      planDepthM: Number(args.planDepthM),
      note: String(args.note).trim(),
      own: true,
    };
    this.ownPosts.push(post);
    this.savePosts();
    this.setFeedback('board-feedback', '');
    this.renderBoard();
    return { ok: true, post: DiveBuddyPage.publicPost(post), posts: this.boardPosts().map((entry) => DiveBuddyPage.publicPost(entry)) };
  }

  /**
   * Take one of the visitor's own posts off the board.
   *
   * :param args: id, the post's id from the board.
   * :return: {ok: true, posts} or {ok: false, reason}.
   */
  deletePost(args) {
    const id = String(args.id ?? '');
    const index = this.ownPosts.findIndex((post) => post.id === id);
    if (index < 0) {
      const reason = examplePosts().some((post) => post.id === id)
        ? `"${id}" is an example that ships with the page, so it cannot be removed. Only your own posts can.`
        : this.ownPosts.length
          ? `"${id}" is not one of your posts. Only your own posts can be removed.`
          : 'You have no posts on the board, so there is nothing to remove.';
      this.setFeedback('board-feedback', reason);
      return { ok: false, field: 'id', reason: reason };
    }
    const [removed] = this.ownPosts.splice(index, 1);
    this.savePosts();
    this.renderBoard();
    return { ok: true, removed: DiveBuddyPage.publicPost(removed), posts: this.boardPosts().map((entry) => DiveBuddyPage.publicPost(entry)) };
  }

  /**
   * Post from the page's own form, as its button does.
   *
   * :return: The operation's result.
   */
  postFromForm() {
    return this.postRequest({
      name: this.el('board-name').value,
      point: this.el('board-point').value,
      date: this.el('board-date').value,
      level: this.el('board-level').value,
      solo: Boolean(this.el('board-solo')?.checked),
      ageGroup: this.el('board-age')?.value || 'any',
      pace: this.el('board-pace')?.value || 'any',
      planDepthM: readNumber(this.el('board-depth').value),
      note: this.el('board-note').value,
    });
  }

  /**
   * Show the matches for the filters on the page.
   *
   * :return: The match result.
   */
  showMatchesFromForm() {
    const query = {
      point: this.el('filter-point').value,
      date: this.el('filter-date').value || undefined,
      level: this.el('filter-level').value || undefined,
      solo: Boolean(this.el('filter-solo')?.checked) || undefined,
      ageGroup: this.el('filter-age')?.value || 'any',
      pace: this.el('filter-pace')?.value || 'any',
      maxDepthM: readNumber(this.el('filter-depth').value) ?? undefined,
    };
    this.filters = {
      point: query.point,
      date: query.date || '',
      level: query.level || '',
      solo: Boolean(query.solo),
      ageGroup: query.ageGroup,
      pace: query.pace,
    };
    const result = this.findBuddies(query);
    this.matches = result;
    this.renderMatches();
    return result;
  }

  /**
   * Render the board: the post list and the matches.
   */
  renderBoard() {
    const posts = this.boardPosts();
    this.setHtml('board-posts', posts.map((post) => {
      const data = DiveBuddyPage.publicPost(post);
      return `<li class="post${data.own ? ' is-own' : ''}">
        <div class="post-head">
          <span class="post-name">${escapeHtml(data.name)}${data.own ? ' · yours' : ' · example'}</span>
          <span class="post-date">${escapeHtml(data.dateReadable)}</span>
        </div>
        <p class="post-line"><strong>${escapeHtml(data.pointName)}</strong> · about ${data.planDepthM} m</p>
        <p class="post-tags">${DiveBuddyPage.tags(data)}</p>
        <p class="post-note">${escapeHtml(data.note)}</p>
        ${data.own ? `<button type="button" class="link-button" data-delete="${escapeHtml(data.id)}">Remove my post</button>` : ''}
      </li>`;
    }).join(''));
    this.setText('board-count', `${posts.length} posts on the board · ${this.ownPosts.length} of them yours`);
    this.renderMatches();
  }

  /**
   * Render the matches the filters found.
   */
  renderMatches() {
    const result = this.matches;
    if (!result || !result.ok) {
      this.setHtml('match-results', '');
      this.setText('match-note', result && result.reason ? result.reason : '');
      return;
    }
    this.setHtml('match-results', result.matches.map((match) => `<li class="match">
      <div class="match-head"><span class="match-name">${escapeHtml(match.name)}</span><span class="match-score">${match.score} points of fit</span></div>
      <p class="post-line"><strong>${escapeHtml(match.pointName)}</strong> · ${escapeHtml(match.dateReadable)} · about ${match.planDepthM} m</p>
      <p class="post-tags">${DiveBuddyPage.tags(match)}</p>
      <p class="post-note">${escapeHtml(match.note)}</p>
      <p class="match-why">${match.reasons.map((reason) => escapeHtml(reason)).join(' · ')}</p>
    </li>`).join(''));
    this.setText('match-note', result.note);
  }

  /**
   * Give the practice arena's scores, as the safety briefer reads them.
   *
   * :return: The practice report.
   */
  practiceReport() {
    return Practice.report();
  }

  /**
   * Open one of the practice drills on the page.
   *
   * :param id: The drill's id, from DRILLS.
   * :return: {ok: true, drill, report} or {ok: false, reason}.
   */
  openPractice(id) {
    return Practice.open(id);
  }

  /**
   * Give the whole page as plain data, which is what the assistant reads.
   *
   * :return: The state.
   */
  getState() {
    const date = today();
    const checklist = this.checklistState();
    return {
      today: date,
      planner: {
        defaults: { depthM: PLAN_DEFAULTS.depthM, bottomMin: PLAN_DEFAULTS.bottomMin },
        limits: RULES,
        table: NDL_TABLE,
        lastPlan: this.lastPlan,
      },
      plannedDives: this.publicDives(),
      planVersion: this.version,
      filedPlans: this.filedPlans.map((plan) => ({
        code: plan.code,
        filedAt: plan.filedAt,
        diverName: plan.diverName,
        buddyName: plan.buddyName,
        notes: plan.notes,
        dives: plan.dives,
      })),
      checklist: checklist,
      lastWeight: this.lastWeight ? { kilograms: this.lastWeight.kilograms, pounds: this.lastWeight.pounds, breakdownText: this.lastWeight.breakdownText, input: this.lastWeight.input } : null,
      briefingType: this.briefingType,
      diveTypes: DIVE_TYPES.map((type) => ({ id: type.id, name: type.name })),
      practice: Practice.report(),
      facts: SITE_FACTS,
      methodNotes: METHOD_NOTES,
    };
  }
}

/**
 * The page object the actions module and site.js import.
 */
export class App {
  /** The one page this site runs. */
  static page = null;

  /**
   * Create the page once, in a browser or in a test with a document stand-in.
   *
   * :return: The page, or null when there is no document.
   */
  static boot() {
    if (!App.page && typeof document !== 'undefined') {
      App.page = new DiveBuddyPage();
      App.page.start();
    }
    return App.page;
  }
}

App.boot();
