// The reference material behind the site's briefing, buddy check and footer.
//
// One copy, used by the page that renders it and by the read actions that answer from
// it, so the page and the assistant can never say different things.

/** The no-decompression limits this site plans to, as printed in the tables. */
export const LIMIT_ROWS = [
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

/** What this site can and cannot do, in its own words. The assistant reads this. */
export const SITE_FACTS = {
  name: 'DiveBuddy AI',
  tagline: 'Plan a dive, check your buddy and gear, and brief the water before you get in.',
  disclaimer:
    'A training and planning aid. It does not replace a dive computer, a printed table, or training from a certified instructor: follow the shallower and shorter of what they say.',
  limits: [
    'Recreational limit: 40 m. Deeper needs technical training and a different plan.',
    'Open Water divers: 18 m, or the depth on your certification card if it is deeper with training.',
    'Ascent: no faster than 9 m per minute, with a 3 minute safety stop at 5 m on dives deeper than 10 m.',
    'Flying after diving: at least 18 hours after one dive, 24 hours after repetitive dives.',
    'Air: plan to reach the surface with 50 bar left in the cylinder.',
  ],
  cannot: [
    'live weather, sea state, tide, water temperature or visibility',
    'dive site conditions, local currents or a site-specific briefing from a local operator',
    'certification records, logbook uploads or booking a dive trip',
    'gas mixes other than air, decompression diving, or planned decompression stops',
    'medical advice, or whether a person is fit to dive',
    'exchanging messages with a dive shop, a buddy or a boat',
    'publishing a buddy post to other divers, or matching against real people: the buddy board is kept in this browser',
  ],
  emergency:
    'In the water: surface, establish buoyancy, make the OK signal or call for help. On land, for any symptom of decompression illness, call your local emergency number and your dive insurance line first, give 100% oxygen if you are trained, lay the diver flat and keep them warm.',
};

/** The BWRAF buddy check, in the order divers do it. */
export const BWRAF = [
  {
    key: 'B',
    name: 'Buoyancy',
    summary: 'BCD inflates and deflates fully, and you know where every dump valve is.',
    steps: [
      'Inflate the BCD fully and check it holds, then deflate it completely.',
      'Find the shoulder, kidney and lower dump valves by touch, not by looking.',
      'Check the low-pressure inflator hose connects and does not leak when you press it.',
    ],
  },
  {
    key: 'W',
    name: 'Weights',
    summary: 'Weights are the right amount, secured, and your buddy knows how to drop them.',
    steps: [
      'The lead matches the suit, water and tank: do the buoyancy check if this is a new set-up.',
      'The belt or trim pockets are clipped shut and the buckle releases with one hand.',
      'Your buddy has seen where the release is and can drop your weights for you if asked.',
    ],
  },
  {
    key: 'R',
    name: 'Releases',
    summary: 'Every buckle and clip is done up and nothing dangles.',
    steps: [
      'Open and close the BCD buckles and the tank band yourself.',
      'Check the cylinder sits high on your back and does not rock.',
      'Route the octopus, gauge and inflator where you will find them by feel, with nothing trailing.',
    ],
  },
  {
    key: 'A',
    name: 'Air',
    summary: 'Air is on, the gauge reads what you expect, and both regulators breathe.',
    steps: [
      'Open the valve fully, then turn it back half a turn.',
      'Check the gauge pressure and agree a turn pressure with your buddy.',
      'Take a breath from the primary and from the octopus, and confirm whose octopus is where.',
    ],
  },
  {
    key: 'F',
    name: 'Final check',
    summary: 'Mask, fins, computer, plan and hand signals agreed before entry.',
    steps: [
      'Mask on, fins on, computer running and set to air at sea level.',
      'Agree the maximum depth, the turn time and pressure, and the exit.',
      'Repeat the signals you will use, then look at your buddy and say you are ready.',
    ],
  },
];

/** Hand signals the briefing teaches, with how to make them. */
export const SIGNALS = [
  { name: 'OK', how: 'Fingertips touch the thumb, other three fingers up. On the surface, arm raised.', when: 'All is well, or answering a question. Always answer a buddy who signals OK.' },
  { name: 'Something is wrong', how: 'Flat hand, fingers spread, rocking side to side.', when: 'A problem you can signal but not fix alone. Stop and look at your buddy.' },
  { name: 'Go up', how: 'Thumbs up, arm raised.', when: 'Start the ascent, or ask the buddy to ascend. Not a compliment underwater.' },
  { name: 'Go down', how: 'Fist with the thumb pointing down, or point at the depth you want.', when: 'Descend, or ask a buddy to come deeper.' },
  { name: 'Stop', how: 'Flat hand held up, palm forward.', when: 'Stop and hold. Use it before reaching for anything.' },
  { name: 'Out of air', how: 'Flat hand drawn across the throat.', when: 'You have no breathable air. Your buddy gives you their octopus at once.' },
  { name: 'Low on air', how: 'Fist held to the chest, or two fingers tapping the regulator.', when: 'You have reached the turn pressure you agreed.' },
  { name: 'Share air', how: 'Hand to the mouth, or pass the octopus.', when: 'Asking for or offering a regulator. Agree which octopus before the dive.' },
  { name: 'Look at me', how: 'Two fingers point at your eyes, then at your buddy.', when: 'Get your buddy\'s attention before any other signal.' },
  { name: 'Ear problem', how: 'Point at the ear and wiggle the hand.', when: 'Your ears will not equalise. Ascend a little and try again.' },
  { name: 'Cold', how: 'Hug yourself and shake.', when: 'You are getting cold. Cold divers make poor decisions.' },
  { name: 'Boat', how: 'Both hands together, fingertips touching to make a roof.', when: 'The boat is here, or you are heading for it.' },
  { name: 'Safety stop', how: 'Flat hand, palm down, held level at the stop depth.', when: 'Hold this depth for the stop before surfacing.' },
  { name: 'Turn the dive', how: 'Circle made with a raised finger, then point back along the route.', when: 'The plan says turn now: depth, time or pressure reached.' },
];

/** Steps of an emergency swimming ascent, for a diver with no air and no buddy in reach. */
export const ESA_STEPS = [
  'Signal your buddy, or get their attention first. If they are close, take their octopus instead: that is always the better answer.',
  'Keep the regulator in your mouth, or hold the mouthpiece so you do not try to breathe water.',
  'Look up, take one last breath and keep your airway open.',
  'Hum or say "ahh" all the way up, so you are always breathing out. Never hold your breath.',
  'Hold your BCD deflator in your hand and drop your weights if you are still heavy.',
  'Ascend no faster than 18 m per minute, which is twice the normal rate, and slower if you have air.',
  'At the surface, inflate the BCD, drop the regulator, breathe and signal. Get out of the water.',
];

/** Dive types the briefing covers, with what each one demands of the plan. */
export const DIVE_TYPES = [
  {
    id: 'shore_reef',
    name: 'Shore reef',
    summary: 'Walk in from a beach or steps over a shallow reef, dive the slope and come back the same way.',
    hazards: [
      'Surge in the shallows, which pushes you onto the reef or the bottom on the way out',
      'A long surface swim back into chop, or a current running along the shore',
      'Slippery entries and exits, and boat traffic over the entry point',
    ],
    checks: [
      'Walk the entry and exit at the water line before kitting up, and pick a landmark to swim toward',
      'Ask what the tide is doing: a falling tide can uncover the exit',
      'Dive an out-and-back route you can reverse on the compass, using half your gas to reach the turn',
    ],
    signal: 'Agree who leads out, who leads back, and where you surface if you are separated.',
    current: 'medium',
  },
  {
    id: 'boat_reef',
    name: 'Boat reef or wall',
    summary: 'A boat drops you over a reef or along a wall, and the same boat picks you up.',
    hazards: [
      'No bottom under you on a wall, so an uncontrolled ascent has nothing to stop it',
      'The anchor line, the boat and other divers in the water at the same time',
      'Depth creep: following a wall down past the plan without noticing',
    ],
    checks: [
      'Note the boat\'s name, its recall signal and the pick-up point before you leave the deck',
      'Descend and ascend on the line, and do the safety stop on it',
      'Agree a turn pressure and a maximum depth, and check your gauge when the wall draws you down',
    ],
    signal: 'Fix the recall signal in your head: three sharp sounds or the boat\'s horn repeated.',
    current: 'medium',
  },
  {
    id: 'wreck',
    name: 'Wreck',
    summary: 'A wreck in open water, often deeper and silty, and usually the reason for the trip.',
    hazards: [
      'Silt that takes the visibility to nothing with one fin stroke',
      'Penetration: an overhead environment that is not recreational diving without training',
      'Depth and a longer ascent, so gas and no-decompression limits both tighten',
    ],
    checks: [
      'Plan outside the wreck only. Do not go inside without wreck or cavern training',
      'Stay off the bottom, trim horizontally, and keep one hand free',
      'Take a torch even in daylight, and keep the line or the anchor in sight',
    ],
    signal: 'Agree who holds the reel or the line, and what you do if you lose sight of each other: stop, look for five seconds, then surface.',
    current: 'medium',
  },
  {
    id: 'drift',
    name: 'Drift',
    summary: 'The current carries you along a reef or a channel, and the boat follows.',
    hazards: [
      'A current stronger than the plan, carrying you past the exit',
      'Separated buddies who cannot swim back against it',
      'A boat that cannot see where you surfaced',
    ],
    checks: [
      'Carry a surface marker buoy and a whistle at minimum, and know how to deploy the buoy',
      'Agree who leads, and that the follower stays level with or behind the leader',
      'Decide before entry what you do if the group separates: surface, inflate the buoy and wait',
    ],
    signal: 'Agree the signal for the boat to come: a raised buoy is the clearest one you have.',
    current: 'high',
  },
  {
    id: 'night',
    name: 'Night',
    summary: 'A dive after dark, on a reef, a pier or a wreck you may already know.',
    hazards: [
      'Less light and less awareness: it is easy to lose a buddy a few metres away',
      'Torches that fail, and turning toward a buddy\'s beam in the eyes',
      'Boats that cannot see a dim torch above the surface',
    ],
    checks: [
      'A primary torch and a backup on every diver, both checked before entry',
      'Fix the light signals: a slow circle means OK, a side-to-side sweep means attention',
      'Keep closer together, and plan a shorter dive in a place you have dived in daylight',
    ],
    signal: 'Agree where you surface, and carry a light you can see from the boat.',
    current: 'low',
  },
  {
    id: 'deep',
    name: 'Deep, 30 m and beyond',
    summary: 'The deep end of recreational diving, where the tables and the gas both run out early.',
    hazards: [
      'Nitrogen narcosis, which feels like confidence exactly when you need caution',
      'Gas running out before the no-decompression limit, especially on a small cylinder',
      'A longer ascent and a safety stop that uses more air than the plan did',
    ],
    checks: [
      'Go only with training for the depth, and plan to the shallower of your certification and 40 m',
      'Plan the turn on gas: a third of the cylinder out, a third back, a third in reserve',
      'Agree that the deepest point comes first, then work upward for the rest of the dive',
    ],
    signal: 'Agree the depth and time you will turn, and check each other for narcosis at the bottom.',
    current: 'medium',
  },
];

/** What the page says about how the planner works, used by the read actions too. */
export const METHOD_NOTES = {
  table: 'No-decompression limits are the printed recreational table for air diving at sea level. A depth between rows is planned against the next deeper row, which is the table\'s own rule.',
  repetitive: 'For a second dive the residual nitrogen is estimated from the first dive: the share of the first dive\'s own limit it used, halved for every hour on the surface, rounded up. It lands close to the printed repetitive tables, and your computer\'s number may differ by a few minutes. Follow the shorter one.',
  air: 'Air is estimated at 20 l a minute at the surface, on a 12 l cylinder filled to 200 bar and a 50 bar reserve. Your own consumption and cylinder decide the real number.',
  weight: 'Weight is a starting point from body weight, suit and tank, then checked at the surface with a near-empty cylinder.',
};

/**
 * Give the briefing for one dive type.
 *
 * :param id: The dive type's id.
 * :return: {ok: true, briefing, signals, esaSteps} or {ok: false, reason, field}.
 */
export function briefingFor(id) {
  const type = DIVE_TYPES.find((entry) => entry.id === id);
  if (!type) {
    return {
      ok: false,
      field: 'diveType',
      reason: `"${id}" is not a dive type here. The types are ${DIVE_TYPES.map((entry) => entry.id).join(', ')}.`,
    };
  }
  return {
    ok: true,
    briefing: {
      id: type.id,
      name: type.name,
      summary: type.summary,
      hazards: type.hazards,
      checks: type.checks,
      signal: type.signal,
      currentRisk: type.current,
    },
    signals: SIGNALS,
    esaSteps: ESA_STEPS,
  };
}
