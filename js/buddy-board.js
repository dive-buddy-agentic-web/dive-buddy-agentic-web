// The buddy board: dive points, certification levels, the example posts that ship with
// the page, and the matching that puts a diver in front of the right post.
//
// No page here, so the same code answers the page's own filters and the assistant's
// questions. Nothing is sent anywhere: the board lives in this browser.

/** Certification levels, lowest first. "short" is the abbreviation on the card. */
export const LEVELS = [
  { id: 'open_water', name: 'Open Water', short: 'OWD', rank: 1 },
  { id: 'advanced', name: 'Advanced', short: 'AOWD', rank: 2 },
  { id: 'rescue', name: 'Rescue', short: 'Rescue', rank: 3 },
  { id: 'divemaster', name: 'Divemaster+', short: 'DM+', rank: 4 },
];

/**
 * Age groups on the board. "any" is both a filter that does not narrow and a post that
 * welcomes any age, so the same five values serve the filter and the post form.
 */
export const AGE_GROUPS = [
  { id: 'any', name: 'Any age' },
  { id: '20s', name: '20s' },
  { id: '30s', name: '30s' },
  { id: '40s', name: '40s' },
  { id: '50s+', name: '50s+' },
];

/**
 * Dive pace and style on the board. "any" works as a filter and as a post, as for the
 * age groups.
 */
export const PACES = [
  { id: 'any', name: 'Any pace' },
  { id: 'relaxed', name: 'Relaxed / Photo' },
  { id: 'balanced', name: 'Balanced' },
  { id: 'drift', name: 'Deep / Drift' },
];

/**
 * The dive points the board covers.
 *
 * The notes are general and well known for each place, not a condition report: this site
 * has no weather, tide or visibility data.
 */
export const POINTS = [
  {
    id: 'jeju_munseom',
    name: 'Jeju · Munseom',
    country: 'Korea',
    access: 'boat',
    depthMinM: 10,
    depthMaxM: 30,
    note: 'Soft coral and big rocks off Seogwipo. A boat ride out, and the current can pick up on the outside.',
  },
  {
    id: 'gangwon_goseong',
    name: 'Gangwon · Goseong',
    country: 'Korea',
    access: 'shore',
    depthMinM: 5,
    depthMaxM: 25,
    note: 'Cold-water shore and boat diving on the east coast. A drysuit or a 7 mm suit most of the year.',
  },
  {
    id: 'cebu_moalboal',
    name: 'Cebu · Moalboal',
    country: 'Philippines',
    access: 'shore',
    depthMinM: 5,
    depthMaxM: 35,
    note: 'A house reef that drops away, the sardine ball, and warm water all year.',
  },
  {
    id: 'okinawa_kerama',
    name: 'Okinawa · Kerama',
    country: 'Japan',
    access: 'boat',
    depthMinM: 5,
    depthMaxM: 30,
    note: 'Boat diving on coral gardens and drop-offs, with famously clear water.',
  },
  {
    id: 'batangas_anilao',
    name: 'Batangas · Anilao',
    country: 'Philippines',
    access: 'boat',
    depthMinM: 5,
    depthMaxM: 25,
    note: 'Muck diving and small critters. Slow, shallow dives with a camera.',
  },
  {
    id: 'gangwon_donghae',
    name: 'Gangwon · Donghae',
    country: 'Korea',
    access: 'shore',
    depthMinM: 5,
    depthMaxM: 20,
    note: 'A shore dive town on the east coast, with easy entries and a lot of divers at the weekend.',
  },
];

/**
 * Return a date a number of days from today, as YYYY-MM-DD.
 *
 * :param days: How many days ahead.
 * :return: The date.
 */
export function dayFromToday(days) {
  const date = new Date();
  date.setDate(date.getDate() + days);
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}

/**
 * Return a date with its weekday, so a model never has to work one out.
 *
 * :param iso: The date as YYYY-MM-DD.
 * :return: Text such as "Sat, Dec 20, 2026".
 */
export function readableDate(iso) {
  const date = new Date(`${iso}T12:00:00`);
  if (Number.isNaN(date.getTime())) {
    return iso;
  }
  return date.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' });
}

/**
 * Build the example posts that ship with the page. Their dates move with the calendar, so
 * the board never fills up with dates in the past.
 *
 * :return: The example posts, oldest first.
 */
export function examplePosts() {
  return [
    {
      id: 'seed-1',
      name: 'Hana',
      point: 'jeju_munseom',
      date: dayFromToday(6),
      level: 'advanced',
      planDepthM: 24,
      solo: true,
      ageGroup: '30s',
      pace: 'drift',
      note: 'Two boat dives on the outside of Munseom, morning boat. Looking for one more diver so the boat goes out.',
      own: false,
    },
    {
      id: 'seed-2',
      name: 'Tomas',
      point: 'cebu_moalboal',
      date: dayFromToday(12),
      level: 'open_water',
      planDepthM: 18,
      solo: false,
      ageGroup: '20s',
      pace: 'relaxed',
      note: 'First trip to Moalboal. House reef in the morning and the sardine ball in the afternoon. Happy to go slow.',
      own: false,
    },
    {
      id: 'seed-3',
      name: 'Yuna',
      point: 'okinawa_kerama',
      date: dayFromToday(19),
      level: 'rescue',
      planDepthM: 28,
      solo: true,
      ageGroup: '40s',
      pace: 'drift',
      note: 'Kerama boat day, three dives, drift on the second one. Buddy must be comfortable in current.',
      own: false,
    },
    {
      id: 'seed-4',
      name: 'Minjae',
      point: 'gangwon_goseong',
      date: dayFromToday(8),
      level: 'advanced',
      planDepthM: 20,
      solo: false,
      ageGroup: '30s',
      pace: 'balanced',
      note: 'Weekend of shore dives in Goseong. I have a car and spare tanks. Cold water, so bring the 7 mm.',
      own: false,
    },
    {
      id: 'seed-5',
      name: 'Priya',
      point: 'batangas_anilao',
      date: dayFromToday(26),
      level: 'open_water',
      planDepthM: 14,
      solo: true,
      ageGroup: '50s+',
      pace: 'relaxed',
      note: 'Macro photography weekend. Two dives a day, long bottom times, shallow. No rush.',
      own: false,
    },
  ];
}

/**
 * Find one point by its id.
 *
 * :param id: The point's id.
 * :return: The point, or null.
 */
export function pointById(id) {
  return POINTS.find((point) => point.id === id) || null;
}

/**
 * Find one level by its id.
 *
 * :param id: The level's id.
 * :return: The level, or null.
 */
export function levelById(id) {
  return LEVELS.find((level) => level.id === id) || null;
}

/**
 * Find one age group by its id.
 *
 * :param id: The group's id.
 * :return: The group, or null.
 */
export function ageGroupById(id) {
  return AGE_GROUPS.find((group) => group.id === id) || null;
}

/**
 * Find one dive pace by its id.
 *
 * :param id: The pace's id.
 * :return: The pace, or null.
 */
export function paceById(id) {
  return PACES.find((pace) => pace.id === id) || null;
}

/**
 * Name a level for a line of text, with its abbreviation: "Advanced (AOWD)".
 *
 * :param level: The level.
 * :return: The name, or an empty string.
 */
export function levelLabel(level) {
  if (!level) {
    return '';
  }
  return level.short && level.short !== level.name ? `${level.name} (${level.short})` : level.name;
}

/**
 * Say how far apart two dates are, in whole days.
 *
 * :param first: A date as YYYY-MM-DD.
 * :param second: A date as YYYY-MM-DD.
 * :return: The number of days, or null when a date cannot be read.
 */
export function daysBetween(first, second) {
  const one = new Date(`${first}T12:00:00`);
  const two = new Date(`${second}T12:00:00`);
  if (Number.isNaN(one.getTime()) || Number.isNaN(two.getTime())) {
    return null;
  }
  return Math.round(Math.abs(one - two) / 86400000);
}

/**
 * Check a request to post on the board, before anything is written.
 *
 * :param args: point, date, level, planDepthM, note, and optional solo, ageGroup and pace.
 * :param todayIso: Today's date, so a date in the past is refused.
 * :return: {ok: true} or {ok: false, field, reason}.
 */
export function checkPost(args, todayIso) {
  if (!pointById(args.point)) {
    return { ok: false, field: 'point', reason: `"${args.point}" is not a dive point on this board. The points are ${POINTS.map((point) => point.id).join(', ')}.` };
  }
  if (!/^\d{4}-\d{2}-\d{2}$/.test(String(args.date || ''))) {
    return { ok: false, field: 'date', reason: 'Give the dive date as YYYY-MM-DD.' };
  }
  if (args.date < todayIso) {
    return { ok: false, field: 'date', reason: `${readableDate(args.date)} is in the past. A buddy post is for a dive ahead of you.` };
  }
  if (!levelById(args.level)) {
    return { ok: false, field: 'level', reason: `"${args.level}" is not a level here. The levels are ${LEVELS.map((level) => level.id).join(', ')}.` };
  }
  if (args.ageGroup !== undefined && args.ageGroup !== null && !ageGroupById(args.ageGroup)) {
    return { ok: false, field: 'ageGroup', reason: `"${args.ageGroup}" is not an age group here. The groups are ${AGE_GROUPS.map((group) => group.id).join(', ')}.` };
  }
  if (args.pace !== undefined && args.pace !== null && !paceById(args.pace)) {
    return { ok: false, field: 'pace', reason: `"${args.pace}" is not a dive pace here. The paces are ${PACES.map((pace) => pace.id).join(', ')}.` };
  }
  if (args.solo !== undefined && args.solo !== null && typeof args.solo !== 'boolean') {
    return { ok: false, field: 'solo', reason: 'Solo diver is true or false.' };
  }
  const depth = Number(args.planDepthM);
  if (!Number.isFinite(depth) || depth < 5 || depth > 40) {
    return { ok: false, field: 'planDepthM', reason: 'The depth you plan to dive must be between 5 and 40 m.' };
  }
  const note = String(args.note ?? '').trim();
  if (note.length < 10) {
    return { ok: false, field: 'note', reason: 'Write at least a sentence, so a buddy knows what the day looks like.' };
  }
  if (note.length > 280) {
    return { ok: false, field: 'note', reason: 'Keep the note to 280 characters or fewer.' };
  }
  return { ok: true };
}

/**
 * Score one post against what a diver is looking for.
 *
 * The point, the date window, the certification level, a solo-diver filter, an age group
 * and a dive pace are gates: a post that fails one is not offered at all. A post that asks
 * for no particular age or pace stays open to any. The planned depth only scores, because
 * a shallower day is still a day a diver can join.
 *
 * :param post: The post.
 * :param query: point, date, level, solo, ageGroup, pace and maxDepthM, any of which may
 *   be left out.
 * :param todayIso: Today's date, so a post in the past is skipped.
 * :return: {score, reasons} for a post the diver could join, or null.
 */
export function scorePost(post, query, todayIso) {
  if (post.date < todayIso) {
    return null;
  }
  const reasons = [];
  let score = 0;
  const point = query.point ? pointById(query.point) : null;
  if (query.point) {
    if (post.point !== query.point) {
      return null;
    }
    score += 40;
    reasons.push(`Same point: ${point ? point.name : query.point}`);
  }
  if (query.date) {
    const gap = daysBetween(post.date, query.date);
    if (gap === null || gap > 10) {
      return null;
    }
    if (gap === 0) {
      score += 30;
      reasons.push('Same day');
    } else {
      score += Math.max(10, 30 - gap * 2);
      reasons.push(`${gap} day${gap === 1 ? '' : 's'} from your date`);
    }
  }
  const mine = query.level ? levelById(query.level) : null;
  const theirs = levelById(post.level);
  if (theirs && mine) {
    if (mine.rank < theirs.rank) {
      return null;
    }
    if (mine.rank === theirs.rank) {
      score += 20;
      reasons.push(`Both ${mine.name}`);
    } else {
      score += 12;
      reasons.push(`You are ${mine.name}, they ask for ${theirs.name}`);
    }
  }
  // A solo-diver filter shows solo posts only; the badge still scores a solo post when
  // the filter is off, so a solo diver looking for company comes up first.
  if (query.solo) {
    if (!post.solo) {
      return null;
    }
    score += 8;
    reasons.push('Solo diver');
  } else if (post.solo) {
    score += 4;
    reasons.push('Solo diver');
  }
  const age = query.ageGroup && query.ageGroup !== 'any' ? query.ageGroup : null;
  if (age) {
    const theirAge = post.ageGroup || 'any';
    if (theirAge === age) {
      score += 18;
      reasons.push(`Age group: ${age}`);
    } else if (theirAge === 'any') {
      score += 6;
      reasons.push('Any age welcome');
    } else {
      return null;
    }
  }
  const pace = query.pace && query.pace !== 'any' ? query.pace : null;
  if (pace) {
    const theirPace = post.pace || 'any';
    if (theirPace === pace) {
      score += 18;
      reasons.push(`Pace: ${paceById(pace)?.name || pace}`);
    } else if (theirPace === 'any') {
      score += 6;
      reasons.push('Any pace welcome');
    } else {
      return null;
    }
  }
  if (query.maxDepthM) {
    // The post's own plan is the day a buddy would join, so that is the depth it covers.
    const pointDepth = pointById(post.point);
    const covered = Number(post.planDepthM) || (pointDepth ? pointDepth.depthMaxM : 0);
    if (Number(query.maxDepthM) <= covered) {
      score += 10;
      reasons.push(`Covers your ${query.maxDepthM} m plan`);
    } else {
      reasons.push(`Their day is around ${post.planDepthM} m`);
    }
  }
  return { score: score, reasons: reasons };
}

/**
 * Rank the posts a diver could join.
 *
 * :param posts: Every post on the board, examples and the visitor's own.
 * :param query: point, date, level, solo, ageGroup, pace and maxDepthM, any of which may
 *   be left out.
 * :param todayIso: Today's date.
 * :return: {ok: true, matches, considered, note} with the best first.
 */
export function matchBuddies(posts, query, todayIso) {
  const matches = [];
  for (const post of posts) {
    const scored = scorePost(post, query, todayIso);
    if (!scored) {
      continue;
    }
    const point = pointById(post.point);
    const level = levelById(post.level);
    const pace = paceById(post.pace || 'any');
    matches.push({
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
      score: scored.score,
      reasons: scored.reasons,
      own: Boolean(post.own),
    });
  }
  matches.sort((first, second) => second.score - first.score || first.date.localeCompare(second.date));
  const note = matches.length
    ? `${matches.length} post${matches.length === 1 ? '' : 's'} fit what you asked for. The board is kept in this browser: the posts ship with the page or are yours, and no one else sees them yet.`
    : 'No post on the board fits that yet. Try another date within ten days, another point, age group or pace, or post your own request so the next diving assistant has something to match.';
  return { ok: true, matches: matches, considered: posts.length, note: note };
}
