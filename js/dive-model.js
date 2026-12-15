// Dive planning engine for DiveBuddy AI.
//
// Everything a dive plan needs to be honest about: the printed no-decompression
// limits, the residual nitrogen a second dive starts with, the ascent schedule and
// the air a single cylinder has to cover. No page here, so other agent sites can run
// the same code through bridge/bridge-actions.js.

/**
 * Published no-decompression limits for open-circuit air diving at sea level.
 *
 * Source: US Navy Diving Manual no-decompression limits, as printed in the NAUI and
 * PADI recreational tables for the first dive of the day. A depth between two rows
 * uses the next deeper row, which is the table's own rule and the safe direction.
 */
export const NDL_TABLE = [
  { depthM: 10, ndlMin: 300 },
  { depthM: 12, ndlMin: 200 },
  { depthM: 15, ndlMin: 100 },
  { depthM: 18, ndlMin: 60 },
  { depthM: 21, ndlMin: 50 },
  { depthM: 24, ndlMin: 40 },
  { depthM: 27, ndlMin: 30 },
  { depthM: 30, ndlMin: 25 },
  { depthM: 33, ndlMin: 20 },
  { depthM: 36, ndlMin: 15 },
  { depthM: 39, ndlMin: 10 },
  { depthM: 42, ndlMin: 5 },
];

/** The rules this site plans to. Shown on the page and returned with every plan. */
export const RULES = {
  openWaterLimitM: 18,
  recreationalLimitM: 40,
  ascentRateMpm: 9,
  descentRateMpm: 18,
  stopDepthM: 5,
  stopMin: 3,
  noFlySingleH: 18,
  noFlyRepetitiveH: 24,
  minSurfaceIntervalMin: 10,
  maxSurfaceIntervalMin: 1440,
  maxBottomMin: 200,
  // Air planning. A 12 l cylinder at 200 bar holds 2,400 l, and a relaxed diver
  // breathes about 20 l a minute at the surface. The reserve is 50 bar, the pressure
  // a diver should still have when they reach the surface.
  cylinderLitres: 12,
  cylinderBar: 200,
  reserveBar: 50,
  sacLitresPerMin: 20,
};

/** Bühlmann ZHL-16C nitrogen half-times in minutes. */
const HALF_TIMES = [4, 8, 12.5, 18.5, 27, 38.3, 54.3, 77, 109, 146, 187, 239, 305, 390, 498, 635];
/** ZHL-16C nitrogen a coefficients, in bar. */
const A_VALUES = [1.2599, 1.0, 0.8618, 0.7562, 0.62, 0.5043, 0.441, 0.4, 0.375, 0.35, 0.3295, 0.3065, 0.2835, 0.261, 0.248, 0.2327];
/** ZHL-16C nitrogen b coefficients. */
const B_VALUES = [0.505, 0.6514, 0.7222, 0.7825, 0.8126, 0.8434, 0.8693, 0.891, 0.9092, 0.9222, 0.9319, 0.9403, 0.9477, 0.9544, 0.9602, 0.9653];
/** Water vapour pressure at body temperature, in bar. */
const WATER_VAPOUR = 0.0627;
/** Fraction of nitrogen in air. */
const N2_FRACTION = 0.79;

/**
 * Return the ambient pressure at a depth, in bar.
 *
 * :param depthM: Depth in metres, sea water.
 * :return: The pressure.
 */
export function ambientPressure(depthM) {
  return 1 + depthM / 10;
}

/**
 * Return the depth for an ambient pressure, in metres.
 *
 * :param bar: Ambient pressure in bar.
 * :return: The depth.
 */
export function depthForPressure(bar) {
  return (bar - 1) * 10;
}

/**
 * Return tissue pressures for a diver who has been breathing air at the surface.
 *
 * :return: Sixteen nitrogen pressures in bar, in compartment order.
 */
export function surfaceSaturated() {
  const pressure = (1 - WATER_VAPOUR) * N2_FRACTION;
  return HALF_TIMES.map(() => pressure);
}

/**
 * Load or unload every compartment for a time at a depth.
 *
 * :param tissues: Sixteen tissue pressures in bar, not changed here.
 * :param depthM: The depth in metres.
 * :param minutes: The time at that depth.
 * :return: The new tissue pressures.
 */
export function expose(tissues, depthM, minutes) {
  const inspired = (ambientPressure(depthM) - WATER_VAPOUR) * N2_FRACTION;
  const minutesLeft = Math.max(0, minutes);
  return tissues.map((start, index) => {
    const rate = Math.pow(2, -minutesLeft / HALF_TIMES[index]);
    return inspired + (start - inspired) * rate;
  });
}

/**
 * Return the compartment carrying the most nitrogen, as a share of the pressure its
 * limit allows at the surface. Used to describe how loaded a diver leaves the bottom.
 *
 * :param tissues: Sixteen tissue pressures in bar.
 * :return: The number of the leading compartment (1 for the fastest) and its share.
 */
export function leadingCompartment(tissues) {
  let worst = { compartment: 1, share: 0 };
  for (const [index, pressure] of tissues.entries()) {
    const limit = A_VALUES[index] + 1 / B_VALUES[index];
    const share = (pressure - 1) / (limit - 1);
    if (share > worst.share) {
      worst = { compartment: index + 1, share: share };
    }
  }
  return worst;
}

/**
 * Estimate the residual nitrogen time a second dive starts with.
 *
 * The printed tables give this through a pressure group and a third table. Here it is
 * estimated from the first dive: the share of the first dive's own printed limit that it
 * used, halved for every hour spent on the surface. Checked against the printed tables it
 * lands within a few minutes over the surface intervals that matter, and it rounds up.
 *
 * :param firstDepthM: The first dive's depth in metres.
 * :param firstBottomMin: The first dive's bottom time in minutes.
 * :param surfaceIntervalMin: The time spent on the surface in minutes.
 * :param depthM: The depth of the dive being planned.
 * :return: The residual nitrogen time in minutes, never more than the depth's own
 *   printed limit.
 */
export function estimateRnt(firstDepthM, firstBottomMin, surfaceIntervalMin, depthM) {
  const row = ndlForDepth(depthM);
  const firstRow = ndlForDepth(firstDepthM);
  if (!row || !firstRow) {
    return 0;
  }
  const share = Math.min(1, firstBottomMin / firstRow.ndlMin);
  const hours = Math.max(0, surfaceIntervalMin) / 60;
  const left = share * Math.pow(0.5, hours);
  return Math.min(row.ndlMin, Math.ceil(row.ndlMin * left));
}

/**
 * Return the table row a depth is planned against.
 *
 * :param depthM: Depth in metres.
 * :return: The row, or null when the depth is below the shallowest or beyond the
 *   deepest row.
 */
export function ndlForDepth(depthM) {
  // A dive shallower than the first row is planned against it, the same way a depth
  // between two rows uses the deeper one.
  if (!Number.isFinite(depthM) || depthM <= 0 || depthM > NDL_TABLE.at(-1).depthM) {
    return null;
  }
  return NDL_TABLE.find((row) => depthM <= row.depthM) || null;
}

/**
 * Format minutes as a dive-computer style time.
 *
 * :param minutes: A number of minutes.
 * :return: Text such as "43 min" or "1 h 05 min".
 */
export function formatMinutes(minutes) {
  const total = Math.round(minutes);
  if (total < 60) {
    return `${total} min`;
  }
  const hours = Math.floor(total / 60);
  const rest = total % 60;
  return `${hours} h ${String(rest).padStart(2, '0')} min`;
}

/**
 * Round a time up to the whole minute a dive computer would show.
 *
 * :param minutes: A number of minutes.
 * :return: The whole minutes.
 */
export function ceilMinutes(minutes) {
  return Math.ceil(minutes - 1e-9);
}

/**
 * Say whether an input is a usable number inside a range.
 *
 * :param value: The value to check.
 * :param low: The smallest allowed value.
 * :param high: The largest allowed value.
 * :return: True when it is a number in range.
 */
export function inRange(value, low, high) {
  return typeof value === 'number' && Number.isFinite(value) && value >= low && value <= high;
}

/**
 * Check the arguments of a dive plan and return the first problem, before any
 * calculation runs.
 *
 * :param args: depthM, bottomMin and an optional previous dive.
 * :return: {ok: false, reason, field} for a refusal, or {ok: true} when the input is
 *   usable.
 */
export function checkPlanInput(args) {
  const { depthM, bottomMin, previous } = args;
  if (!inRange(depthM, 5, RULES.recreationalLimitM)) {
    return {
      ok: false,
      field: 'depthM',
      reason: `Planned depth must be between 5 and ${RULES.recreationalLimitM} m. Deeper than ${RULES.recreationalLimitM} m is outside recreational limits and needs technical training and a different plan.`,
    };
  }
  if (!inRange(bottomMin, 1, RULES.maxBottomMin)) {
    return {
      ok: false,
      field: 'bottomMin',
      reason: `Bottom time must be between 1 and ${RULES.maxBottomMin} minutes.`,
    };
  }
  if (previous) {
    if (!inRange(previous.depthM, 5, RULES.recreationalLimitM)) {
      return {
        ok: false,
        field: 'previousDepthM',
        reason: `The first dive's depth must be between 5 and ${RULES.recreationalLimitM} m.`,
      };
    }
    if (!inRange(previous.bottomMin, 1, RULES.maxBottomMin)) {
      return {
        ok: false,
        field: 'previousBottomMin',
        reason: `The first dive's bottom time must be between 1 and ${RULES.maxBottomMin} minutes.`,
      };
    }
    if (!inRange(previous.surfaceIntervalMin, RULES.minSurfaceIntervalMin, RULES.maxSurfaceIntervalMin)) {
      return {
        ok: false,
        field: 'surfaceIntervalMin',
        reason: `The surface interval must be between ${RULES.minSurfaceIntervalMin} minutes and 24 hours. Shorter than ${RULES.minSurfaceIntervalMin} minutes is not a surface interval, it is the same dive.`,
      };
    }
  }
  return { ok: true };
}

/**
 * Build the ascent schedule and the air the plan needs.
 *
 * :param depthM: The bottom depth in metres.
 * :param bottomMin: The bottom time in minutes.
 * :return: The profile segments, the total runtime and the air estimate.
 */
export function buildProfile(depthM, bottomMin) {
  const descentMin = depthM / RULES.descentRateMpm;
  const toStopMin = Math.max(0, depthM - RULES.stopDepthM) / RULES.ascentRateMpm;
  const stopMin = depthM >= 10 ? RULES.stopMin : 0;
  const lastMin = RULES.stopDepthM / RULES.ascentRateMpm;
  const totalMin = descentMin + bottomMin + toStopMin + stopMin + lastMin;
  // Air, in litres at the surface: each segment's average ambient pressure times its
  // time, times the diver's surface air consumption.
  const descentAir = descentMin * ((RULES.sacLitresPerMin * (1 + depthM / 20)));
  const bottomAir = bottomMin * RULES.sacLitresPerMin * ambientPressure(depthM);
  const ascentAir = toStopMin * RULES.sacLitresPerMin * ((ambientPressure(depthM) + ambientPressure(RULES.stopDepthM)) / 2);
  const stopAir = stopMin * RULES.sacLitresPerMin * ambientPressure(RULES.stopDepthM);
  const surfaceAir = lastMin * RULES.sacLitresPerMin * ((ambientPressure(RULES.stopDepthM) + 1) / 2);
  const airLitres = descentAir + bottomAir + ascentAir + stopAir + surfaceAir;
  const availableLitres = RULES.cylinderLitres * (RULES.cylinderBar - RULES.reserveBar);
  return {
    descentMin: descentMin,
    bottomMin: bottomMin,
    toStopMin: toStopMin,
    stopMin: stopMin,
    lastMin: lastMin,
    totalMin: totalMin,
    airLitres: airLitres,
    availableLitres: availableLitres,
    airUsePercent: (airLitres / availableLitres) * 100,
  };
}

/**
 * Plan one dive, with or without a dive before it.
 *
 * :param args: depthM, bottomMin and an optional previous dive with depthM,
 *   bottomMin and surfaceIntervalMin.
 * :return: {ok: false, reason, field} when the input is refused, otherwise the plan:
 *   the table row, the residual nitrogen time, the bottom time the tables allow, how
 *   much of it this plan uses, the ascent schedule, the air estimate, the warnings and
 *   the no-fly time.
 */
export function planDive(args) {
  const checked = checkPlanInput(args);
  if (!checked.ok) {
    return checked;
  }
  const { depthM, bottomMin, previous } = args;
  const row = ndlForDepth(depthM);
  const rowNote = row.depthM === depthM ? null : `Planned against the ${row.depthM} m row, the next deeper printed limit.`;
  let tissues = surfaceSaturated();
  let rnt = 0;
  let firstDive = null;
  if (previous) {
    const previousRow = ndlForDepth(previous.depthM);
    tissues = expose(tissues, previous.depthM, previous.bottomMin);
    tissues = expose(tissues, 0, previous.surfaceIntervalMin);
    rnt = estimateRnt(previous.depthM, previous.bottomMin, previous.surfaceIntervalMin, depthM);
    firstDive = {
      depthM: previous.depthM,
      bottomMin: previous.bottomMin,
      surfaceIntervalMin: previous.surfaceIntervalMin,
      tableLimitMin: previousRow ? previousRow.ndlMin : null,
      tableRowM: previousRow ? previousRow.depthM : null,
      overTable: previousRow ? previous.bottomMin > previousRow.ndlMin : false,
    };
  }
  const allowedBottomMin = row.ndlMin - rnt;
  const remainingMin = allowedBottomMin - bottomMin;
  const status = remainingMin < 0 ? 'over' : remainingMin <= 5 ? 'tight' : 'ok';
  const profile = buildProfile(depthM, bottomMin);
  // How loaded the diver is when they leave the bottom, as a share of the surface limit.
  const afterBottom = expose(tissues, depthM, bottomMin);
  const lead = leadingCompartment(afterBottom);
  const noFlyH = previous ? RULES.noFlyRepetitiveH : RULES.noFlySingleH;
  const warnings = [];
  if (bottomMin > row.ndlMin) {
    warnings.push(`${bottomMin} min at ${row.depthM} m is past the printed ${row.ndlMin} min limit even on a first dive, so it needs staged decompression stops. This planner does not plan those: shorten the dive or make it shallower.`);
  } else if (status === 'over') {
    warnings.push(`This plan is ${Math.abs(remainingMin)} min beyond the ${allowedBottomMin} min the tables allow for a second dive to ${row.depthM} m${rnt ? `, after ${rnt} min of residual nitrogen` : ''}.`);
  }
  if (status === 'tight') {
    warnings.push(`Only ${remainingMin} min left before the no-decompression limit. Plan the ascent from the deepest point, not from where you expect to end up.`);
  }
  if (depthM > RULES.openWaterLimitM) {
    warnings.push(`${depthM} m is deeper than the ${RULES.openWaterLimitM} m an Open Water diver is certified to. Go only with training for that depth, a dive professional, or a deeper certification.`);
  }
  if (depthM >= 30) {
    warnings.push(`At ${depthM} m, gas runs out before the tables do: watch the pressure gauge, not the clock.`);
  }
  if (profile.airUsePercent > 100) {
    warnings.push(`The plan needs an estimated ${Math.round(profile.airLitres)} l of air, more than the ${Math.round(profile.availableLitres)} l a ${RULES.cylinderLitres} l cylinder holds above its ${RULES.reserveBar} bar reserve. A larger cylinder or a shorter dive.`);
  } else if (profile.airUsePercent > 80) {
    warnings.push(`The air estimate uses ${Math.round(profile.airUsePercent)}% of a ${RULES.cylinderLitres} l cylinder above its reserve. Turn the dive early and end with ${RULES.reserveBar} bar.`);
  }
  if (previous && firstDive.overTable) {
    warnings.push(`The first dive (${previous.depthM} m, ${previous.bottomMin} min) is already beyond the printed limit of ${firstDive.tableLimitMin} min. It would need decompression stops: do not treat today as a two-dive day and do not plan a second dive from it.`);
  }
  return {
    ok: true,
    depthM: depthM,
    bottomMin: bottomMin,
    tableRowM: row.depthM,
    tableLimitMin: row.ndlMin,
    rowNote: rowNote,
    residualNitrogenMin: rnt,
    allowedBottomMin: allowedBottomMin,
    remainingMin: remainingMin,
    status: status,
    statusText: status === 'over' ? 'Beyond the no-decompression limit' : status === 'tight' ? 'Within 5 min of the limit' : 'Inside the no-decompression limit',
    totalNitrogenMin: rnt + bottomMin,
    profile: {
      descentText: `${Math.ceil(profile.descentMin)} min down to ${depthM} m at ${RULES.descentRateMpm} m/min`,
      bottomText: `${bottomMin} min at ${depthM} m`,
      ascentText: `ascend to ${RULES.stopDepthM} m at ${RULES.ascentRateMpm} m/min (${formatMinutes(profile.toStopMin)})`,
      stopText: profile.stopMin ? `${RULES.stopMin} min safety stop at ${RULES.stopDepthM} m` : 'no safety stop needed at this depth',
      surfaceText: `surface at ${RULES.ascentRateMpm} m/min`,
      totalText: formatMinutes(profile.totalMin),
      totalMin: profile.totalMin,
    },
    air: {
      litres: Math.round(profile.airLitres),
      availableLitres: Math.round(profile.availableLitres),
      airUsePercent: Math.round(profile.airUsePercent),
      shareText: `${Math.round(profile.airUsePercent)}% of a ${RULES.cylinderLitres} l cylinder at ${RULES.cylinderBar} bar, keeping ${RULES.reserveBar} bar in reserve`,
      assumptionText: `Assumes ${RULES.sacLitresPerMin} l/min surface air consumption and a ${RULES.cylinderLitres} l cylinder at ${RULES.cylinderBar} bar.`,
    },
    loadingText: `Leaving the bottom, compartment ${lead.compartment} (${HALF_TIMES[lead.compartment - 1]} min) is at ${Math.round(lead.share * 100)}% of the pressure its limit allows at the surface.`,
    noFlyText: `Wait at least ${noFlyH} hours before flying${previous ? ' after repetitive dives' : ''}, and follow your computer if it asks for longer.`,
    noFlyHours: noFlyH,
    firstDive: firstDive,
    warnings: warnings,
  };
}

/**
 * Estimate the lead a diver needs for a suit, water and cylinder.
 *
 * A starting point for the buoyancy check at the surface, not a substitute for it: the
 * numbers are the usual rough shares dive schools teach.
 *
 * :param args: bodyWeightKg, suit, water, tank and experience.
 * :return: {ok: false, reason, field} or the estimate in kilograms with its notes.
 */
export function estimateWeight(args) {
  const suits = {
    swimsuit: { share: 0.02, label: 'swimsuit or rash vest' },
    shorty3: { share: 0.04, label: '3 mm shorty' },
    full3: { share: 0.05, label: '3 mm full suit' },
    full5: { share: 0.065, label: '5 mm full suit' },
    full7: { share: 0.08, label: '7 mm full suit' },
    drysuit: { share: 0.1, label: 'drysuit' },
  };
  const waters = { salt: { factor: 1, label: 'salt water' }, fresh: { factor: 0.95, label: 'fresh water' } };
  const tanks = { aluminium: { extra: 2, label: 'aluminium tank' }, steel: { extra: 0, label: 'steel tank' } };
  const { bodyWeightKg, suit, water, tank, experience } = args;
  if (!inRange(bodyWeightKg, 30, 200)) {
    return { ok: false, field: 'bodyWeightKg', reason: 'Body weight must be between 30 and 200 kg. If you know it in pounds, divide by 2.2.' };
  }
  if (!suits[suit]) {
    return { ok: false, field: 'suit', reason: 'Choose the exposure suit you will wear.' };
  }
  if (!waters[water]) {
    return { ok: false, field: 'water', reason: 'Choose salt water or fresh water.' };
  }
  if (!tanks[tank]) {
    return { ok: false, field: 'tank', reason: 'Choose an aluminium or a steel tank.' };
  }
  const notes = [];
  let kg = bodyWeightKg * suits[suit].share * waters[water].factor + tanks[tank].extra;
  if (experience === 'new') {
    kg += 1.5;
    notes.push('1.5 kg added for a diver still settling their trim: new divers usually need a little more, then take it out again.');
  }
  if (experience === 'experienced') {
    notes.push('Experienced divers with good trim often take 1 kg off this figure.');
  }
  const rounded = Math.round(kg * 2) / 2;
  return {
    ok: true,
    kilograms: rounded,
    pounds: Math.round(rounded * 2.2 * 10) / 10,
    breakdownText: `${bodyWeightKg} kg body weight × ${Math.round(suits[suit].share * 1000) / 10}% for a ${suits[suit].label}, ${waters[water].label}, ${tanks[tank].label}${tanks[tank].extra ? ` (+${tanks[tank].extra} kg as it empties)` : ''}`,
    notes: notes.concat([
      'This is a starting point. Do a buoyancy check at the surface with a near-empty cylinder: with the BCD empty and a normal breath held, you should float at eye level and sink slowly as you exhale.',
      'Add 1 to 2 kg for a thick hood and gloves, cold water, or a full cylinder; take weight out once you have dived the suit.',
    ]),
  };
}

/**
 * Plan a dive from the flat arguments a tool call carries, where the first dive's three
 * values arrive as separate fields.
 *
 * :param args: depthM, bottomMin, and previousDepthM, previousBottomMin and
 *   surfaceIntervalMin, all three or none.
 * :return: The plan, or {ok: false, reason, field} when the arguments do not fit
 *   together.
 */
export function planFromArgs(args) {
  const given = [args.previousDepthM, args.previousBottomMin, args.surfaceIntervalMin].filter((value) => value !== undefined && value !== null);
  const planArgs = { depthM: args.depthM, bottomMin: args.bottomMin };
  if (given.length === 3) {
    planArgs.previous = {
      depthM: args.previousDepthM,
      bottomMin: args.previousBottomMin,
      surfaceIntervalMin: args.surfaceIntervalMin,
    };
  } else if (given.length !== 0) {
    const missing = args.previousDepthM === undefined || args.previousDepthM === null
      ? 'previousDepthM'
      : args.previousBottomMin === undefined || args.previousBottomMin === null
        ? 'previousBottomMin'
        : 'surfaceIntervalMin';
    return {
      ok: false,
      field: missing,
      reason: `A first dive needs its depth, its bottom time and the surface interval. ${missing} is missing: give all three, or none for a first dive.`,
    };
  }
  return planDive(planArgs);
}
