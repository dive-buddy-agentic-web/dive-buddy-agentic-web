// Local rule mode: every check on this site, answered without an AI model.
//
// The judges, and anyone without a key, can test the product at once. The rules here read
// a question, call the same page operations the agents call, and print the same numbers.
// It is deliberately small and says so: it is not a chat, and the agent network above it
// is what handles a question the rules do not know.

import { App } from './app.js';
import { DIVE_TYPES, SIGNALS } from './reference.js';
import { formatMinutes } from './dive-model.js';

/** The examples the panel offers as buttons. */
const EXAMPLES = [
  '18 m for 40 min',
  'after 24 m for 25 min, 1 h surface, then 15 m for 30 min',
  'weight for 68 kg, 5 mm, aluminium, salt',
  'BWRAF',
  'drift dive briefing',
  'practice scores',
];

/**
 * Turn a question into an answer, using the page's own operations.
 */
export class LocalRules {
  /**
   * Answer one question.
   *
   * :param text: What the visitor typed.
   * :param page: The page object.
   * :return: {agent, title, lines, tone} for the panel to print.
   */
  static answer(text, page) {
    const question = String(text || '').trim();
    if (!question) {
      return LocalRules.help();
    }
    const lower = question.toLowerCase();
    const weight = LocalRules.weightAnswer(lower, page);
    if (weight) {
      return weight;
    }
    const plan = LocalRules.planAnswer(lower, page);
    if (plan) {
      return plan;
    }
    if (/\bbwraf|buddy check|checklist\b/.test(lower)) {
      return LocalRules.checklistAnswer(page);
    }
    const briefing = LocalRules.briefingAnswer(lower, page);
    if (briefing) {
      return briefing;
    }
    if (/\bpractice|\bdrills?\b|my scores?\b/.test(lower)) {
      return LocalRules.practiceAnswer(page);
    }
    if (/\bfile|brief the boat|hand over\b/.test(lower)) {
      return {
        agent: 'Dive planner agent',
        title: 'Filing a plan',
        tone: 'note',
        lines: [
          'Filing happens in Today\'s plan, with the site\'s own button: local rules cannot file for you, because a filed plan cannot be undone and this mode has no way to ask you to confirm.',
          'Add the dives there, put your name in, and press File the plan. The assistant above can file it too, after it shows you what it is about to file.',
        ],
      };
    }
    return LocalRules.help();
  }

  /**
   * Answer with the practice arena's scores, which are the page's own numbers.
   *
   * :param page: The page object.
   * :return: The answer.
   */
  static practiceAnswer(page) {
    const report = page.practiceReport();
    return {
      agent: 'Safety briefer agent',
      title: `Practice: ${report.total} of ${report.outOf}`,
      tone: report.allPassed ? 'good' : 'note',
      lines: [
        ...report.courses.map((course) => `${course.name}: ${course.score ? `${course.score} points` : 'not run yet'}${course.passed ? ' · passed' : ''}`),
        'The four drills are in the Practice arena above: buddy check, buoyancy, emergency and hand signals. 70 points passes each.',
        'The scores stay in this browser, and a drill is not a certification.',
      ],
    };
  }

  /**
   * Answer a weight question when the question is about weight.
   *
   * :param lower: The question in lower case.
   * :param page: The page object.
   * :return: The answer, or null when the question is not about weight.
   */
  static weightAnswer(lower, page) {
    if (!/\bweight|lead\b/.test(lower)) {
      return null;
    }
    const kilos = /(\d{2,3})\s*(?:kg|kilo|kilos|kilograms?)\b/.exec(lower);
    if (!kilos) {
      return {
        agent: 'Gear buddy agent',
        title: 'Weight estimate',
        tone: 'note',
        lines: [
          'Give me your body weight in kilograms and I can work one out: for example "weight for 68 kg, 5 mm, aluminium, salt".',
          'The estimate starts from body weight, the suit and the tank, and the buoyancy check at the surface is what settles it.',
        ],
      };
    }
    const suit = /drysuit|7\s*mm|5\s*mm|3\s*mm|shorty|swimsuit|rash/.exec(lower);
    const suitKey = suit ? { drysuit: 'drysuit' }[suit[0]] || (/7/.test(suit[0]) ? 'full7' : /5/.test(suit[0]) ? 'full5' : /3/.test(suit[0]) ? (suit[0].includes('shorty') ? 'shorty3' : 'full3') : 'swimsuit') : 'full5';
    const result = page.computeWeight({
      bodyWeightKg: Number(kilos[1]),
      suit: suitKey,
      water: /fresh|lake|quarry/.test(lower) ? 'fresh' : 'salt',
      tank: /steel/.test(lower) ? 'steel' : 'aluminium',
      experience: /new|student|just certified|beginner/.test(lower) ? 'new' : /experienced/.test(lower) ? 'experienced' : 'steady',
    });
    if (!result.ok) {
      return { agent: 'Gear buddy agent', title: 'Weight estimate', tone: 'bad', lines: [result.reason] };
    }
    return {
      agent: 'Gear buddy agent',
      title: `${result.kilograms} kg (${result.pounds} lb) to start with`,
      tone: 'good',
      lines: [result.breakdownText, ...result.notes],
    };
  }

  /**
   * Answer a plan question, for one dive or a repetitive dive.
   *
   * :param lower: The question in lower case.
   * :param page: The page object.
   * :return: The answer, or null when the question holds no depth and time.
   */
  static planAnswer(lower, page) {
    const pairs = [...lower.matchAll(/(\d{1,2}(?:\.\d)?)\s*(?:m|meters?|metres?)\b[^\d]{0,24}?(\d{1,3})\s*(?:min|mins|minutes?)\b/g)];
    if (!pairs.length) {
      return null;
    }
    const args = { depthM: Number(pairs[0][1]), bottomMin: Number(pairs[0][2]) };
    let note = '';
    if (pairs.length > 1) {
      const intervalMatch = /(\d+(?:\.\d+)?)\s*(h|hour|hours|min|mins|minutes?)\b/.exec(lower.slice(pairs[0].index + pairs[0][0].length, pairs[1].index));
      let intervalMin = 60;
      if (intervalMatch) {
        const value = Number(intervalMatch[1]);
        intervalMin = /^h/.test(intervalMatch[2]) ? Math.round(value * 60) : Math.round(value);
      } else {
        note = 'No surface interval in the question, so I used 60 minutes.';
      }
      args.previous = { depthM: Number(pairs[1][1]), bottomMin: Number(pairs[1][2]), surfaceIntervalMin: intervalMin };
    }
    const plan = page.computePlan(args);
    if (!plan.ok) {
      return { agent: 'Dive planner agent', title: 'That plan cannot be checked', tone: 'bad', lines: [plan.reason] };
    }
    const lines = [
      `${plan.statusText}: ${plan.depthM} m for ${plan.bottomMin} min against ${formatMinutes(plan.tableLimitMin)} at ${plan.tableRowM} m.`,
      plan.residualNitrogenMin
        ? `Residual nitrogen from the first dive: ${formatMinutes(plan.residualNitrogenMin)}, so ${formatMinutes(plan.allowedBottomMin)} is left for this depth.`
        : `First dive of the day, so the whole ${formatMinutes(plan.allowedBottomMin)} is yours.`,
      plan.status === 'over'
        ? `You are ${Math.abs(plan.remainingMin)} min past it.`
        : `${formatMinutes(plan.remainingMin)} still in hand at this depth.`,
      `Ascent: ${plan.profile.ascentText}, ${plan.profile.stopText}.`,
      `Total runtime ${plan.profile.totalText}, and ${plan.air.litres} l of air: ${plan.air.shareText}.`,
      plan.noFlyText,
      ...plan.warnings,
    ];
    if (note) {
      lines.push(note);
    }
    return { agent: 'Dive planner agent', title: `${plan.depthM} m · ${plan.bottomMin} min`, tone: plan.status === 'over' ? 'bad' : plan.status === 'tight' ? 'warn' : 'good', lines: lines };
  }

  /**
   * Answer from the BWRAF checklist.
   *
   * :param page: The page object.
   * :return: The answer.
   */
  static checklistAnswer(page) {
    const state = page.checklistState();
    const lines = state.items.map((item) => `${item.checked ? '☑' : '☐'} ${item.key} — ${item.name}: ${item.summary}`);
    lines.push(state.next ? `Next: ${state.next}.` : 'All five done: look at your buddy and say you are ready.');
    return { agent: 'Gear buddy agent', title: `${state.done} of ${state.total} done`, tone: state.done === state.total ? 'good' : 'note', lines: lines };
  }

  /**
   * Answer a briefing question when the question names a dive type or a signal.
   *
   * :param lower: The question in lower case.
   * :param page: The page object.
   * :return: The answer, or null.
   */
  static briefingAnswer(lower, page) {
    const type = DIVE_TYPES.find((entry) => lower.includes(entry.name.toLowerCase().split(',')[0]) || lower.includes(entry.id.replace('_', ' ')));
    if (type) {
      const result = page.getBriefing(type.id);
      return {
        agent: 'Safety briefer agent',
        title: `${type.name} briefing`,
        tone: 'note',
        lines: [result.briefing.summary, 'What can go wrong:', ...result.briefing.hazards, 'What the plan must cover:', ...result.briefing.checks, result.briefing.signal],
      };
    }
    if (/\bsignal|hand sign|out of air|no air|emergency|esa\b/.test(lower)) {
      const named = SIGNALS.find((signal) => lower.includes(signal.name.toLowerCase()));
      if (named) {
        return { agent: 'Safety briefer agent', title: named.name, tone: 'note', lines: [named.how, named.when] };
      }
      const steps = page.getBriefing(DIVE_TYPES[0].id).esaSteps;
      return {
        agent: 'Safety briefer agent',
        title: 'No air, no buddy in reach',
        tone: 'warn',
        lines: ['Take your buddy\'s octopus if they are within reach — that is always the better answer.', ...steps],
      };
    }
    return null;
  }

  /**
   * Say what this mode can answer.
   *
   * :return: The answer.
   */
  static help() {
    return {
      agent: 'Local rules',
      title: 'What local rule mode can answer',
      tone: 'note',
      lines: [
        'A plan: "18 m for 40 min", or "after 24 m for 25 min, 1 h surface, then 15 m for 30 min".',
        'Weight: "weight for 68 kg, 5 mm, aluminium, salt".',
        'The buddy check: "BWRAF".',
        'A briefing: "drift dive briefing", or a signal such as "low on air".',
        'For anything else — a question in your own words, or a plan to file — use the agent network above with an AI key, which reads this page and can file a plan after you confirm it.',
      ],
    };
  }
}

/**
 * Print one answer into the panel.
 *
 * :param log: The log element.
 * :param question: What the visitor asked.
 * :param answer: The answer from LocalRules.
 */
function printAnswer(log, question, answer) {
  if (!log) {
    return;
  }
  const ask = document.createElement('p');
  ask.className = 'local-ask';
  ask.textContent = question;
  const card = document.createElement('div');
  card.className = `local-answer ${answer.tone || 'note'}`;
  const head = document.createElement('p');
  head.className = 'local-agent';
  head.textContent = `${answer.agent} · local rules, no AI model`;
  const title = document.createElement('p');
  title.className = 'local-title';
  title.textContent = answer.title;
  card.append(head, title);
  const list = document.createElement('ul');
  list.className = 'local-lines';
  for (const line of answer.lines) {
    const item = document.createElement('li');
    item.textContent = line;
    list.append(item);
  }
  card.append(list);
  log.append(ask, card);
  log.scrollTop = log.scrollHeight;
}

/**
 * Ask one question through local rule mode.
 *
 * :param text: The question.
 */
export function askLocally(text) {
  const page = App.page;
  const log = document.querySelector('#local-log');
  const input = document.querySelector('#local-input');
  const question = String(text || (input ? input.value : '')).trim();
  if (!page || !question) {
    return null;
  }
  const answer = LocalRules.answer(question, page);
  printAnswer(log, question, answer);
  if (input) {
    input.value = '';
  }
  return answer;
}

/**
 * Fill the example buttons and wire the panel.
 */
export class LocalModeMount {
  /**
   * Wire the form and the example buttons.
   */
  static start() {
    const chips = document.querySelector('#local-examples');
    if (chips) {
      chips.innerHTML = '';
      for (const example of EXAMPLES) {
        const button = document.createElement('button');
        button.type = 'button';
        button.className = 'chip';
        button.textContent = example;
        button.addEventListener('click', () => {
          askLocally(example);
        });
        chips.append(button);
      }
    }
    const form = document.querySelector('#local-form');
    if (form) {
      form.addEventListener('submit', (event) => {
        if (event && event.preventDefault) {
          event.preventDefault();
        }
        askLocally();
      });
    }
  }
}

if (typeof window !== 'undefined') {
  LocalModeMount.start();
}
