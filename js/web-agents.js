// Connected web agents — two other agentic websites this page can ask, and only after
// the visitor approves a consent card.
//
//   FlightRights Desk  POST https://flightrights-desk.bedir-ai.workers.dev/mcp
//   Agent Atlas        POST https://agent-atlas-phi.vercel.app/api/mcp
//
// Both run public, read-only MCP servers (JSON-RPC 2.0 over HTTP). The two origins are
// the ones declared in agent-manifest.json's allowed_peers.
//
// The one rule this module keeps: nothing is sent until the visitor consents. Preparing
// a request only fills the card. approveConsent() is the only place a fetch runs, and the
// body it sends is the JSON the card showed. No cookie, no session, no model key, no name
// and no email go with it: the request headers are Content-Type and Accept only.
//
// Nothing is fetched when the page loads either: start() fills the forms and wires the
// buttons, and stops there.

/** The two peer sites, as their live agent-manifest.json files describe them (checked 2027-01-01). */
export const PEERS = {
  flightrights: {
    id: 'flightrights',
    name: 'FlightRights Desk',
    partner: 'FlightRights Desk + Disruption Ledger',
    network: 'flightrights_desk',
    frontMan: 'passenger_advocate',
    host: 'flightrights-desk.bedir-ai.workers.dev',
    origin: 'https://flightrights-desk.bedir-ai.workers.dev',
    endpoint: 'https://flightrights-desk.bedir-ai.workers.dev/mcp',
    site: 'https://flightrights-desk.bedir-ai.workers.dev/',
    protocol: 'MCP · JSON-RPC 2.0 over HTTP (tools/call)',
    access: 'Read-only tool. Nothing is created or changed at the service, and nothing is written to this page.',
    tools: {
      calculate_route_entitlement: 'Statutory flight compensation for a route and a disruption: EU261, UK261, Turkish SHY-PASSENGER and US DOT, with the great-circle distance and the cause precedent.',
    },
  },
  agentatlas: {
    id: 'agentatlas',
    name: 'Agent Atlas',
    partner: 'Agent Atlas',
    network: 'agent_atlas',
    frontMan: 'atlas_guide',
    host: 'agent-atlas-phi.vercel.app',
    origin: 'https://agent-atlas-phi.vercel.app',
    endpoint: 'https://agent-atlas-phi.vercel.app/api/mcp',
    site: 'https://agent-atlas-phi.vercel.app/',
    protocol: 'MCP · JSON-RPC 2.0 over HTTP (tools/call)',
    access: 'Read-only tool. Nothing is created or changed at the service, and nothing is written to this page.',
    tools: {
      check_site: 'Fetch an agentic website\'s public files and report its spec conformance, agents, peer policy and trust warnings.',
      search_directory: 'Find agentic websites in the Atlas directory by what they do.',
    },
  },
};

/**
 * The airports FlightRights Desk covers: 72 IATA codes with city and name. This mirrors
 * its public reference file at https://flightrights-desk.bedir-ai.workers.dev/js/airports.js
 * (checked 2027-01-01) so the page can offer only codes the service knows, without
 * calling it when the page loads.
 */
export const AIRPORTS = [
  ['ZRH', 'Zurich', 'Zurich Airport'], ['GVA', 'Geneva', 'Geneva Airport'],
  ['BSL', 'Basel', 'EuroAirport Basel-Mulhouse'], ['FRA', 'Frankfurt', 'Frankfurt Airport'],
  ['MUC', 'Munich', 'Munich Airport'], ['BER', 'Berlin', 'Berlin Brandenburg'],
  ['HAM', 'Hamburg', 'Hamburg Airport'], ['DUS', 'Dusseldorf', 'Dusseldorf Airport'],
  ['CDG', 'Paris', 'Paris Charles de Gaulle'], ['ORY', 'Paris', 'Paris Orly'], ['NCE', 'Nice', 'Nice Cote d Azur'],
  ['AMS', 'Amsterdam', 'Amsterdam Schiphol'], ['MAD', 'Madrid', 'Madrid Barajas'],
  ['BCN', 'Barcelona', 'Barcelona El Prat'], ['PMI', 'Palma', 'Palma de Mallorca'],
  ['AGP', 'Malaga', 'Malaga Costa del Sol'], ['FCO', 'Rome', 'Rome Fiumicino'], ['MXP', 'Milan', 'Milan Malpensa'],
  ['VCE', 'Venice', 'Venice Marco Polo'], ['VIE', 'Vienna', 'Vienna International'],
  ['BRU', 'Brussels', 'Brussels Airport'], ['DUB', 'Dublin', 'Dublin Airport'],
  ['LIS', 'Lisbon', 'Lisbon Humberto Delgado'], ['OPO', 'Porto', 'Porto Airport'],
  ['CPH', 'Copenhagen', 'Copenhagen Kastrup'], ['ARN', 'Stockholm', 'Stockholm Arlanda'],
  ['OSL', 'Oslo', 'Oslo Gardermoen'], ['HEL', 'Helsinki', 'Helsinki Vantaa'], ['WAW', 'Warsaw', 'Warsaw Chopin'],
  ['PRG', 'Prague', 'Prague Vaclav Havel'], ['BUD', 'Budapest', 'Budapest Ferenc Liszt'],
  ['ATH', 'Athens', 'Athens Eleftherios Venizelos'], ['OTP', 'Bucharest', 'Bucharest Henri Coanda'],
  ['SOF', 'Sofia', 'Sofia Airport'], ['KEF', 'Reykjavik', 'Reykjavik Keflavik'],
  ['LHR', 'London', 'London Heathrow'], ['LGW', 'London', 'London Gatwick'], ['STN', 'London', 'London Stansted'],
  ['MAN', 'Manchester', 'Manchester Airport'], ['EDI', 'Edinburgh', 'Edinburgh Airport'],
  ['IST', 'Istanbul', 'Istanbul Airport'], ['SAW', 'Istanbul', 'Istanbul Sabiha Gokcen'],
  ['ESB', 'Ankara', 'Ankara Esenboga'], ['AYT', 'Antalya', 'Antalya Airport'],
  ['ADB', 'Izmir', 'Izmir Adnan Menderes'], ['JFK', 'New York', 'New York JFK'], ['EWR', 'Newark', 'Newark Liberty'],
  ['BOS', 'Boston', 'Boston Logan'], ['IAD', 'Washington', 'Washington Dulles'],
  ['MIA', 'Miami', 'Miami International'], ['ATL', 'Atlanta', 'Atlanta Hartsfield-Jackson'],
  ['ORD', 'Chicago', 'Chicago O Hare'], ['DFW', 'Dallas', 'Dallas/Fort Worth'],
  ['LAX', 'Los Angeles', 'Los Angeles International'], ['SFO', 'San Francisco', 'San Francisco International'],
  ['SEA', 'Seattle', 'Seattle-Tacoma'], ['YYZ', 'Toronto', 'Toronto Pearson'],
  ['YVR', 'Vancouver', 'Vancouver International'], ['MEX', 'Mexico City', 'Mexico City Benito Juarez'],
  ['GRU', 'Sao Paulo', 'Sao Paulo Guarulhos'], ['DXB', 'Dubai', 'Dubai International'],
  ['DOH', 'Doha', 'Doha Hamad International'], ['CAI', 'Cairo', 'Cairo International'],
  ['DEL', 'New Delhi', 'Delhi Indira Gandhi'], ['BOM', 'Mumbai', 'Mumbai Chhatrapati Shivaji'],
  ['SIN', 'Singapore', 'Singapore Changi'], ['BKK', 'Bangkok', 'Bangkok Suvarnabhumi'],
  ['HKG', 'Hong Kong', 'Hong Kong International'], ['ICN', 'Seoul', 'Seoul Incheon'],
  ['HND', 'Tokyo', 'Tokyo Haneda'], ['SYD', 'Sydney', 'Sydney Kingsford Smith'],
  ['JNB', 'Johannesburg', 'Johannesburg O R Tambo'],
];

/** The 32 airlines FlightRights Desk covers, from the same public reference file. */
export const CARRIERS = [
  ['LH', 'Lufthansa'], ['LX', 'SWISS International Air Lines'], ['AF', 'Air France'],
  ['KL', 'KLM Royal Dutch Airlines'], ['IB', 'Iberia'], ['VY', 'Vueling'], ['AZ', 'ITA Airways'],
  ['OS', 'Austrian Airlines'], ['SN', 'Brussels Airlines'], ['EI', 'Aer Lingus'], ['TP', 'TAP Air Portugal'],
  ['SK', 'SAS Scandinavian Airlines'], ['AY', 'Finnair'], ['LO', 'LOT Polish Airlines'], ['FR', 'Ryanair'],
  ['W6', 'Wizz Air'], ['A3', 'Aegean Airlines'], ['BA', 'British Airways'], ['VS', 'Virgin Atlantic'],
  ['U2', 'easyJet UK'], ['TK', 'Turkish Airlines'], ['PC', 'Pegasus Airlines'], ['VF', 'AJet'], ['XQ', 'SunExpress'],
  ['UA', 'United Airlines'], ['DL', 'Delta Air Lines'], ['AA', 'American Airlines'], ['B6', 'JetBlue Airways'],
  ['AC', 'Air Canada'], ['EK', 'Emirates'], ['QR', 'Qatar Airways'], ['SQ', 'Singapore Airlines'],
];

/** The six causes FlightRights Desk's calculator takes, and whether each is extraordinary. */
export const CAUSES = [
  { id: 'technical_fault', label: 'Aircraft Technical / Maintenance Fault', extraordinary: false },
  { id: 'crew_shortage', label: 'Airline Crew Scheduling / Operational Shortage', extraordinary: false },
  { id: 'airline_strike', label: 'Airline Own-Staff Strike (Pilots / Cabin Crew)', extraordinary: false },
  { id: 'denied_boarding_overbooked', label: 'Involuntary Denied Boarding (Overbooking)', extraordinary: false },
  { id: 'atc_restriction', label: 'Third-Party Air Traffic Control Strike / Restriction', extraordinary: true },
  { id: 'severe_weather', label: 'Verified Severe Weather / Runway Closure', extraordinary: true },
];

/** The disruption types the tool accepts. */
export const DISRUPTION_TYPES = [
  { id: 'delay', name: 'Arrival delay' },
  { id: 'cancellation', name: 'Cancellation' },
  { id: 'denied_boarding', name: 'Involuntary denied boarding' },
];

/** Where the page sits when it is published; the Agent Atlas default check and its own network URL. */
export const SITE_NETWORK_URL = 'https://dive-buddy-agentic-web.github.io/dive-buddy-agentic-web/divebuddy';

/** The example routes the FlightRights form offers as chips. Each one is a real, working call. */
export const FLIGHT_EXAMPLES = [
  { label: 'FRA → ZRH · Lufthansa · 4.2 h delay', origin: 'FRA', destination: 'ZRH', carrier: 'LH', disruptionType: 'delay', delayHours: 4.2, cause: 'technical_fault', passengers: 1 },
  { label: 'LHR → IST · Turkish · cancelled', origin: 'LHR', destination: 'IST', carrier: 'TK', disruptionType: 'cancellation', delayHours: 0, cause: 'crew_shortage', passengers: 1 },
  { label: 'JFK → LHR · British Airways · overbooked', origin: 'JFK', destination: 'LHR', carrier: 'BA', disruptionType: 'denied_boarding', delayHours: 2, cause: 'denied_boarding_overbooked', passengers: 1 },
  { label: 'ICN → SIN · Singapore Airlines · 5 h delay', origin: 'ICN', destination: 'SIN', carrier: 'SQ', disruptionType: 'delay', delayHours: 5, cause: 'technical_fault', passengers: 1 },
];

/** The sites the Agent Atlas check form offers as chips. */
export const ATLAS_CHECK_EXAMPLES = [
  { label: 'DiveBuddy AI (this site)', url: SITE_NETWORK_URL },
  { label: 'FlightRights Desk', url: 'https://flightrights-desk.bedir-ai.workers.dev/flightrights_desk' },
  { label: 'Agent Atlas itself', url: 'https://agent-atlas-phi.vercel.app/agent_atlas' },
];

/** The directory searches the Agent Atlas form offers as chips. */
export const ATLAS_SEARCH_EXAMPLES = ['flight compensation', 'travel', 'dive'];

/** How long one call may take before the page gives up waiting. */
export const TIMEOUT_MS = 35000;

/** The most characters of a response text the log keeps. */
const LOG_TEXT_LIMIT = 6000;

/** The request headers. Both servers allow exactly these; a browser preflight refuses any other. */
const REQUEST_HEADERS = { 'Content-Type': 'application/json', Accept: 'application/json, text/event-stream' };

/** The note every consent card carries. */
const PRIVACY_NOTE = 'No name, email address, account, cookie or API key is sent. There are no login details and no personal data in this JSON: '
  + 'only the fields you see above, under the two headers Content-Type and Accept. The tool is read-only, so nothing is created or changed anywhere.';

/** Human labels for the fields a request can carry, in the order they are shown. */
const FIELD_ORDER = ['origin', 'destination', 'carrier', 'disruptionType', 'delayHours', 'cause', 'passengers', 'url', 'query', 'limit'];
const FIELD_LABELS = {
  origin: 'Departure airport',
  destination: 'Arrival airport',
  carrier: 'Airline',
  disruptionType: 'Disruption',
  delayHours: 'Arrival delay',
  cause: 'Reported cause',
  passengers: 'Passengers',
  url: 'Site to check',
  query: 'Directory keywords',
  limit: 'Maximum results',
};

const AIRPORT_BY_CODE = new Map(AIRPORTS.map((a) => [a[0], { code: a[0], city: a[1], name: a[2] }]));
const CARRIER_BY_CODE = new Map(CARRIERS.map((c) => [c[0], { code: c[0], name: c[1] }]));
const CAUSE_BY_ID = new Map(CAUSES.map((c) => [c.id, c]));
const DISRUPTION_BY_ID = new Map(DISRUPTION_TYPES.map((d) => [d.id, d]));

/**
 * Escape text for the page's HTML.
 *
 * :param value: Text from the page's own data, from a service or from a visitor.
 * :return: The text with the characters HTML reads replaced.
 */
export function escapeHtml(value) {
  return String(value)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');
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
 * Check one IATA airport code against the 72 airports the service covers.
 *
 * :param value: The code as typed or chosen.
 * :return: The code in capitals, or "" when it is not one of the 72.
 */
function cleanAirport(value) {
  const code = String(value || '').trim().toUpperCase();
  return AIRPORT_BY_CODE.has(code) ? code : '';
}

/**
 * Build the arguments of FlightRights Desk's calculate_route_entitlement, from what the
 * visitor chose. Nothing the visitor did not choose is added.
 *
 * :param input: origin, destination, carrier, disruptionType, delayHours, cause, passengers.
 * :return: {ok: true, args} or {ok: false, reason}.
 */
export function buildFlightRightsArgs(input) {
  const origin = cleanAirport(input.origin);
  if (!origin) {
    return { ok: false, reason: 'Choose a departure airport from the 72 airports FlightRights Desk covers.' };
  }
  const destination = cleanAirport(input.destination);
  if (!destination) {
    return { ok: false, reason: 'Choose an arrival airport from the 72 airports FlightRights Desk covers.' };
  }
  if (origin === destination) {
    return { ok: false, reason: 'The departure and arrival airports must be different.' };
  }
  const carrier = String(input.carrier || '').trim().toUpperCase();
  if (!CARRIER_BY_CODE.has(carrier)) {
    return { ok: false, reason: 'Choose an airline from the 32 airlines FlightRights Desk covers.' };
  }
  const disruptionType = String(input.disruptionType || '').trim();
  if (!DISRUPTION_BY_ID.has(disruptionType)) {
    return { ok: false, reason: 'Choose what happened: an arrival delay, a cancellation or denied boarding.' };
  }
  let delayHours = readNumber(input.delayHours);
  if (delayHours === null) {
    if (disruptionType === 'delay') {
      return { ok: false, reason: 'Enter how many hours late the flight arrived (0 to 72).' };
    }
    delayHours = 0;
  }
  if (delayHours < 0 || delayHours > 72) {
    return { ok: false, reason: 'The arrival delay must be between 0 and 72 hours.' };
  }
  const cause = String(input.cause || '').trim();
  if (!CAUSE_BY_ID.has(cause)) {
    return { ok: false, reason: 'Choose the cause the airline reported.' };
  }
  let passengers = readNumber(input.passengers);
  if (passengers === null) {
    passengers = 1;
  }
  if (!Number.isInteger(passengers) || passengers < 1 || passengers > 9) {
    return { ok: false, reason: 'Passengers must be a whole number from 1 to 9.' };
  }
  const args = { origin, destination, carrier, disruptionType, delayHours, cause, passengers };
  return { ok: true, args };
}

/**
 * Build the arguments of Agent Atlas's check_site from the URL field.
 *
 * :param input: The URL text.
 * :return: {ok: true, args} or {ok: false, reason}.
 */
export function buildAtlasCheckArgs(input) {
  const text = String(input.url || '').trim();
  if (!text) {
    return { ok: false, reason: 'Paste the address of an agentic website, its network URL, or its agent-manifest.json.' };
  }
  if (!/^https?:\/\//i.test(text)) {
    return { ok: false, reason: 'The address must start with https:// (or http:// for a local site).' };
  }
  let parsed;
  try {
    parsed = new URL(text);
  } catch {
    return { ok: false, reason: 'That does not look like a web address.' };
  }
  if (!parsed.hostname) {
    return { ok: false, reason: 'That address has no host name.' };
  }
  return { ok: true, args: { url: parsed.href } };
}

/**
 * Build the arguments of Agent Atlas's search_directory from the keyword field.
 *
 * :param input: The keyword text.
 * :return: {ok: true, args} or {ok: false, reason}.
 */
export function buildAtlasSearchArgs(input) {
  const query = String(input.query || '').trim().replace(/\s+/g, ' ');
  if (query.length < 2) {
    return { ok: false, reason: 'Type what the site does, in a few words — for example "flight compensation".' };
  }
  if (query.length > 120) {
    return { ok: false, reason: 'Keep the search to 120 characters or fewer.' };
  }
  return { ok: true, args: { query: query, limit: 5 } };
}

/**
 * The JSON-RPC 2.0 body of one MCP tools/call, exactly as it is sent.
 *
 * :param id: The JSON-RPC request id.
 * :param tool: The tool name.
 * :param args: Its arguments.
 * :return: The body.
 */
export function buildRpcBody(id, tool, args) {
  return { jsonrpc: '2.0', id: id, method: 'tools/call', params: { name: tool, arguments: args } };
}

/**
 * Say one argument's value the way a visitor reads it.
 *
 * :param key: The argument name.
 * :param value: Its value.
 * :return: The readable text.
 */
export function describeValue(key, value) {
  if (key === 'origin' || key === 'destination') {
    const airport = AIRPORT_BY_CODE.get(value);
    return airport ? `${airport.code} — ${airport.city} (${airport.name})` : String(value);
  }
  if (key === 'carrier') {
    const carrier = CARRIER_BY_CODE.get(value);
    return carrier ? `${carrier.code} — ${carrier.name}` : String(value);
  }
  if (key === 'disruptionType') {
    const type = DISRUPTION_BY_ID.get(value);
    return type ? type.name : String(value);
  }
  if (key === 'delayHours') {
    return `${value} h`;
  }
  if (key === 'cause') {
    const cause = CAUSE_BY_ID.get(value);
    return cause ? `${cause.label} (${cause.id})` : String(value);
  }
  if (key === 'passengers') {
    return `${value}`;
  }
  return String(value);
}

/**
 * Everything the consent card shows about one request, as plain data so tests can check
 * it without a page.
 *
 * :param peerId: "flightrights" or "agentatlas".
 * :param tool: The tool name.
 * :param args: Its arguments.
 * :return: The card's data: the service, the domain, the endpoint, the tool, the access,
 *   the exact JSON body, the readable fields, and the privacy note.
 */
export function describeRequest(peerId, tool, args) {
  const peer = PEERS[peerId];
  const body = buildRpcBody(1, tool, args);
  const sends = [];
  for (const key of FIELD_ORDER) {
    if (Object.hasOwn(args, key)) {
      sends.push({ key: key, label: FIELD_LABELS[key], value: describeValue(key, args[key]) });
    }
  }
  return {
    peerId: peerId,
    service: peer.name,
    partner: peer.partner,
    domain: peer.host,
    endpoint: peer.endpoint,
    site: peer.site,
    protocol: peer.protocol,
    tool: tool,
    toolPurpose: peer.tools[tool],
    access: peer.access,
    args: args,
    body: body,
    json: JSON.stringify(body, null, 2),
    sends: sends,
    dataLine: sends.map((item) => `${item.label}: ${item.value}`).join(' · '),
    readOnly: true,
    privacy: PRIVACY_NOTE,
  };
}

/**
 * Read a JSON-RPC response that may come as JSON, or as server-sent events.
 *
 * :param status: The HTTP status.
 * :param text: The response body as text.
 * :return: {ok, result, error, message}: ok when a JSON-RPC result came back; error is
 *   the JSON-RPC error object; message says what went wrong.
 */
export function parseRpcResponse(status, text) {
  const body = String(text === null || text === undefined ? '' : text);
  if (!body.trim()) {
    return { ok: false, result: null, error: null, message: `The service answered HTTP ${status} with an empty body.` };
  }
  let payload = null;
  const type = String(body).trim();
  if (type.startsWith('event:') || type.startsWith('data:')) {
    for (const line of type.split(/\r?\n/)) {
      if (line.startsWith('data:')) {
        const chunk = line.slice(5).trim();
        if (!chunk) {
          continue;
        }
        try {
          const parsed = JSON.parse(chunk);
          if (parsed && typeof parsed === 'object' && ('result' in parsed || 'error' in parsed)) {
            payload = parsed;
          }
        } catch {
          // Another event line may still hold the answer.
        }
      }
    }
  } else {
    try {
      payload = JSON.parse(type);
    } catch {
      return { ok: false, result: null, error: null, message: 'The answer was not JSON. It may be an error page from the service or the network.' };
    }
  }
  if (!payload || typeof payload !== 'object') {
    return { ok: false, result: null, error: null, message: 'The answer did not hold a JSON-RPC response.' };
  }
  if (payload.error) {
    const error = payload.error;
    return { ok: false, result: null, error: error, message: `JSON-RPC error ${error.code}: ${error.message || 'no message'}` };
  }
  if (!Object.hasOwn(payload, 'result')) {
    return { ok: false, result: null, error: null, message: 'The answer was JSON but not a JSON-RPC response.' };
  }
  return { ok: true, result: payload.result, error: null, message: '' };
}

/**
 * The text an MCP tools/call result carries: its text content blocks joined.
 *
 * :param result: The JSON-RPC result.
 * :return: The text, or "" when there is none.
 */
export function readToolText(result) {
  if (!result || typeof result !== 'object') {
    return '';
  }
  if (Array.isArray(result.content)) {
    const texts = [];
    for (const block of result.content) {
      if (block && typeof block.text === 'string') {
        texts.push(block.text);
      }
    }
    return texts.join('\n');
  }
  if (typeof result.text === 'string') {
    return result.text;
  }
  return '';
}

/**
 * Money in its own currency, as the service reports it.
 *
 * :param currency: The currency code, such as EUR.
 * :param amount: The amount.
 * :return: The text.
 */
export function money(currency, amount) {
  const value = Number(amount);
  const shown = Number.isFinite(value) ? value.toLocaleString('en-US') : String(amount);
  return `${currency} ${shown}`;
}

/**
 * Read FlightRights Desk's answer to calculate_route_entitlement.
 *
 * :param text: The tool text: a JSON object as text.
 * :return: {kind: "entitlement" | "refused" | "text", ..., raw}.
 */
export function interpretFlightRights(text) {
  const raw = String(text === null || text === undefined ? '' : text);
  let data = null;
  try {
    data = JSON.parse(raw);
  } catch {
    return { kind: 'text', text: raw, raw: raw };
  }
  if (!data || typeof data !== 'object') {
    return { kind: 'text', text: raw, raw: raw };
  }
  if (data.ok === false) {
    return { kind: 'refused', field: data.field || '', reason: data.reason || 'The service refused this request.', data: data, raw: raw };
  }
  if (data.ok !== true) {
    return { kind: 'text', text: raw, raw: raw };
  }
  return {
    kind: 'entitlement',
    data: data,
    input: data.input || {},
    origin: data.originAirport || null,
    destination: data.destinationAirport || null,
    carrier: data.carrierInfo || null,
    cause: data.causeInfo || null,
    distanceKm: data.distanceKm,
    distanceMiles: data.distanceMiles,
    careEligible: data.careEligible === true,
    careThresholdHours: data.careThresholdHours,
    baggageSdr: data.montrealBaggageLimitSdr,
    regimes: Array.isArray(data.applicableRegimes) ? data.applicableRegimes : [],
    recommended: data.recommendedRegime || null,
    primaryCompensationEur: data.primaryCompensationEur,
    dualNote: data.dualRegimeNote || '',
    raw: raw,
  };
}

/**
 * Read Agent Atlas's answer to check_site: a plain-text report.
 *
 * :param text: The tool text.
 * :return: {kind: "check", ...} or {kind: "text", text, raw}.
 */
export function interpretAtlasCheck(text) {
  const raw = String(text === null || text === undefined ? '' : text);
  const lines = raw.split(/\r?\n/);
  if (!/^Site: /.test(lines[0] || '')) {
    return { kind: 'text', text: raw, raw: raw };
  }
  const fields = {};
  const issues = [];
  let inIssues = false;
  for (const line of lines) {
    if (inIssues) {
      if (line.startsWith('- ')) {
        issues.push(line.slice(2).trim());
        continue;
      }
      inIssues = false;
    }
    if (line.trim() === 'Issues:') {
      inIssues = true;
      continue;
    }
    const found = /^([A-Za-z][A-Za-z ]+): (.*)$/.exec(line);
    if (found) {
      fields[found[1]] = found[2];
    }
  }
  const verdictLine = fields.Verdict || '';
  const parsed = /^(.*?) · score (\d+)\/100 · (\d+) pass, (\d+) warn, (\d+) fail · trust: (\S+)/.exec(verdictLine);
  let level = 'review';
  const verdict = parsed ? parsed[1] : verdictLine;
  if (verdict === 'conformant') {
    level = 'good';
  } else if (verdict === 'conformant-with-warnings') {
    level = 'warn';
  } else if (verdict === 'not-conformant' || verdict === 'unreachable') {
    level = 'bad';
  }
  return {
    kind: 'check',
    site: fields.Site || '',
    networkUrl: fields['Network URL'] || '',
    verdict: verdict,
    level: level,
    score: parsed ? Number(parsed[2]) : null,
    pass: parsed ? Number(parsed[3]) : null,
    warn: parsed ? Number(parsed[4]) : null,
    fail: parsed ? Number(parsed[5]) : null,
    trust: parsed ? parsed[6] : '',
    callable: fields['Callable from other sites'] || '',
    description: fields.Description || '',
    agents: fields.Agents || '',
    peerPolicy: fields['Peer policy'] || '',
    siteActions: fields['Site actions'] || '',
    sampleQueries: fields['Sample queries'] || '',
    issues: issues,
    raw: raw,
  };
}

/**
 * Read Agent Atlas's answer to search_directory: a numbered list, or one line saying
 * nothing matched.
 *
 * :param text: The tool text.
 * :return: {kind: "results" | "empty" | "text", ..., raw}.
 */
export function interpretAtlasSearch(text) {
  const raw = String(text === null || text === undefined ? '' : text);
  const trimmed = raw.trim();
  if (/^No site in the Atlas directory matches/i.test(trimmed)) {
    return { kind: 'empty', message: trimmed, raw: raw };
  }
  const blocks = trimmed.split(/\n(?=\d+\. )/);
  const results = [];
  for (const block of blocks) {
    const lines = block.split(/\r?\n/);
    const head = /^(\d+)\. (.*)$/.exec(lines[0].trim());
    if (!head) {
      continue;
    }
    const item = { rank: Number(head[1]), name: head[2], site: '', networkUrl: '', offers: '', check: '', matched: '' };
    for (const line of lines.slice(1)) {
      const found = /^\s+([A-Za-z][A-Za-z ]+): (.*)$/.exec(line);
      if (!found) {
        continue;
      }
      if (found[1] === 'Site') {
        item.site = found[2];
      } else if (found[1] === 'Network URL') {
        item.networkUrl = found[2];
      } else if (found[1] === 'Offers') {
        item.offers = found[2];
      } else if (found[1] === 'Atlas check') {
        item.check = found[2];
      } else if (found[1] === 'Matched') {
        item.matched = found[2];
      }
    }
    results.push(item);
  }
  if (!results.length) {
    return { kind: 'text', text: trimmed, raw: raw };
  }
  return { kind: 'results', results: results, raw: raw };
}

/**
 * The clock time of a moment, as HH:MM:SS in the visitor's own timezone.
 *
 * :param when: A Date.
 * :return: The text.
 */
export function clockTime(when) {
  const date = when instanceof Date ? when : new Date(when);
  const pad = (n) => String(n).padStart(2, '0');
  return `${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(date.getSeconds())}`;
}

/**
 * A short status word for one outcome, used in the log.
 *
 * :param outcome: The outcome object.
 * :return: The text.
 */
export function outcomeLabel(outcome) {
  switch (outcome.status) {
    case 'ok':
      return outcome.view && outcome.view.kind === 'refused' ? 'Refused by the service' : 'Answer received';
    case 'rpc-error':
      return 'JSON-RPC error';
    case 'http-error':
      return `HTTP ${outcome.http}`;
    case 'blocked':
      return 'Blocked or unreachable';
    case 'timeout':
      return 'Timed out';
    case 'unreadable':
      return 'Unreadable answer';
    default:
      return outcome.status || 'Unknown';
  }
}

/**
 * One `<details>` block for a raw text.
 *
 * :param title: The summary text.
 * :param text: The text to show.
 * :return: The HTML.
 */
function rawBlock(title, text) {
  return `<details class="peer-raw"><summary>${escapeHtml(title)}</summary><pre tabindex="0">${escapeHtml(text)}</pre></details>`;
}

/**
 * The attribution line under a peer's answer.
 *
 * :param peer: The peer from PEERS.
 * :return: The HTML.
 */
function attribution(peer) {
  return `<p class="peer-attrib">Third-party answer from <a href="${escapeHtml(peer.site)}" target="_blank" rel="noopener noreferrer">${escapeHtml(peer.name)}</a>'s public read-only MCP server. This is information, not legal advice.</p>`;
}

/**
 * The card drawn in a peer's result area while its consented request is in flight.
 *
 * :param pending: The request the visitor approved.
 * :param timeoutMs: How long the page will wait for the answer.
 * :return: The HTML.
 */
export function renderWaiting(pending, timeoutMs = TIMEOUT_MS) {
  const peer = PEERS[pending.peerId];
  const seconds = Math.max(1, Math.round(timeoutMs / 1000));
  return `<div class="peer-answer is-waiting">
      <p class="peer-answer-tag">${escapeHtml(peer.name)} · ${escapeHtml(pending.tool)} · read-only request</p>
      <p class="peer-verdict">Waiting for response… (up to ${seconds} s)</p>
      <p class="peer-answer-line">The request was sent after your consent. You can stop waiting with “Withdraw consent &amp; clear log”.</p>
    </div>`;
}

/**
 * The warning text for an outcome that did not produce a usable answer.
 *
 * :param outcome: The outcome object.
 * :param peer: The peer from PEERS.
 * :return: The HTML.
 */
function failureHtml(outcome, peer) {
  const link = `<a href="${escapeHtml(peer.site)}" target="_blank" rel="noopener noreferrer">Open ${escapeHtml(peer.name)} ↗</a>`;
  const text = escapeHtml(outcome.message || 'The request did not answer.');
  if (outcome.status === 'blocked') {
    return `<p class="peer-verdict is-bad">No answer reached this page</p>
      <p class="peer-answer-line">${text}</p>
      <p class="peer-answer-note">The service is read-only, so nothing was changed by the attempt. ${link}</p>`;
  }
  if (outcome.status === 'timeout') {
    return `<p class="peer-verdict is-bad">No answer within ${Math.round((outcome.timeoutMs || TIMEOUT_MS) / 1000)} s</p>
      <p class="peer-answer-line">${text}</p>
      <p class="peer-answer-note">The request may still have been read by the service; a read changes nothing. ${link}</p>`;
  }
  if (outcome.status === 'http-error') {
    return `<p class="peer-verdict is-bad">${escapeHtml(peer.name)} answered HTTP ${escapeHtml(outcome.http)}</p>
      <p class="peer-answer-line">${text}</p>
      <p class="peer-answer-note">${link}</p>`;
  }
  if (outcome.status === 'rpc-error') {
    return `<p class="peer-verdict is-bad">The service returned a JSON-RPC error</p>
      <p class="peer-answer-line">${text}</p>
      <p class="peer-answer-note">${link}</p>`;
  }
  return `<p class="peer-verdict is-bad">The answer could not be read</p>
    <p class="peer-answer-line">${text}</p>
    <p class="peer-answer-note">${link}</p>`;
}

/**
 * The card that shows FlightRights Desk's answer: the entitlement, its regimes, the raw
 * response and the link to the service.
 *
 * :param outcome: The outcome of one call.
 * :return: The HTML.
 */
export function renderFlightRights(outcome) {
  const peer = PEERS.flightrights;
  const tag = `<p class="peer-answer-tag">${escapeHtml(peer.name)} · calculate_route_entitlement · read-only answer</p>`;
  const raw = rawBlock(`Raw response from ${peer.name}`, outcome.responseText || '');
  if (outcome.status !== 'ok') {
    return `<div class="peer-answer is-bad">${tag}${failureHtml(outcome, peer)}${raw}${attribution(peer)}</div>`;
  }
  const view = outcome.view || { kind: 'text', text: outcome.responseText || '', raw: outcome.responseText || '' };
  if (view.kind === 'refused') {
    return `<div class="peer-answer is-bad">${tag}
      <p class="peer-verdict is-bad">The service refused this request</p>
      <p class="peer-answer-line">${escapeHtml(view.reason)}</p>
      ${view.field ? `<p class="peer-answer-note">Field the service named: <code>${escapeHtml(view.field)}</code></p>` : ''}
      ${raw}${attribution(peer)}</div>`;
  }
  if (view.kind !== 'entitlement') {
    return `<div class="peer-answer">${tag}<p class="peer-answer-line">${escapeHtml(view.text || outcome.responseText || '')}</p>${raw}${attribution(peer)}</div>`;
  }
  const recommended = view.recommended;
  const input = view.input || {};
  const passengers = Number(input.passengers || 1);
  const origin = view.origin || {};
  const destination = view.destination || {};
  const carrier = view.carrier || {};
  const cause = view.cause || {};
  const disruption = DISRUPTION_BY_ID.get(input.disruptionType);
  const route = `${origin.code || input.origin || '?'} → ${destination.code || input.destination || '?'}`;
  const headline = recommended
    ? `${money(recommended.currency, recommended.perPassengerAmount)} per passenger · ${recommended.code}`
    : 'No statutory cash compensation under these four regimes';
  let subline = '';
  if (recommended) {
    subline = `${recommended.name} — ${recommended.status}`;
    if (passengers > 1) {
      subline += ` · total ${money(recommended.currency, recommended.totalAmount)} for ${passengers} passengers`;
    }
    if (recommended.currency !== 'EUR' && recommended.totalEurEquivalent !== undefined) {
      subline += ` (≈ EUR ${recommended.totalEurEquivalent})`;
    }
  } else {
    const regimes = view.regimes.length ? `${view.regimes.length} regimes apply` : 'None of EU261, UK261, Turkish SHY-PASSENGER or US DOT applies to this route and carrier.';
    subline = regimes;
  }
  const delayText = input.disruptionType === 'delay'
    ? `${input.delayHours} h arrival delay`
    : `${disruption ? disruption.name : input.disruptionType}${Number(input.delayHours) > 0 ? ` · ${input.delayHours} h` : ''}`;
  const causeText = cause.label
    ? `${cause.label} — extraordinary circumstance: ${cause.extraordinary ? 'yes' : 'no'}`
    : String(input.cause || '');
  const regimesHtml = view.regimes.map((regime) => `<li>
      <b>${escapeHtml(regime.name || regime.code)}</b>
      <span class="peer-regime-amount">${escapeHtml(money(regime.currency, regime.perPassengerAmount))} per passenger · ${escapeHtml(regime.status || '')}</span>
      <p>${escapeHtml(regime.rationale || '')}</p>
    </li>`).join('');
  return `<div class="peer-answer">
    ${tag}
    <p class="peer-verdict ${recommended ? 'is-good' : 'is-warn'}">${escapeHtml(headline)}</p>
    <p class="peer-answer-line">${escapeHtml(subline)}</p>
    <dl class="peer-facts">
      <div><dt>Route</dt><dd>${escapeHtml(`${origin.code || ''} ${origin.city || ''} → ${destination.code || ''} ${destination.city || ''}`.trim())} · ${escapeHtml(String(view.distanceKm))} km (${escapeHtml(String(view.distanceMiles))} mi)</dd></div>
      <div><dt>Airline</dt><dd>${escapeHtml(`${carrier.name || ''} (${carrier.code || ''})`)}</dd></div>
      <div><dt>Disruption</dt><dd>${escapeHtml(delayText)}</dd></div>
      <div><dt>Reported cause</dt><dd>${escapeHtml(causeText)}</dd></div>
      <div><dt>Right to care</dt><dd>${view.careEligible ? 'Eligible' : 'Not eligible'} — threshold ${escapeHtml(String(view.careThresholdHours))} h (meals, hotel, rerouting)</dd></div>
      <div><dt>Baggage (Montreal)</dt><dd>${escapeHtml(String(view.baggageSdr))} SDR</dd></div>
    </dl>
    ${regimesHtml ? `<ul class="peer-regimes">${regimesHtml}</ul>` : ''}
    ${view.dualNote ? `<p class="peer-answer-note">${escapeHtml(view.dualNote)}</p>` : ''}
    ${cause.precedent ? `<p class="peer-answer-note">${escapeHtml(cause.precedent)}</p>` : ''}
    ${raw}
    ${attribution(peer)}
  </div>`;
}

/**
 * The card that shows Agent Atlas's answer to check_site.
 *
 * :param outcome: The outcome of one call.
 * :return: The HTML.
 */
export function renderAtlasCheck(outcome) {
  const peer = PEERS.agentatlas;
  const tag = `<p class="peer-answer-tag">${escapeHtml(peer.name)} · check_site · read-only answer</p>`;
  const raw = rawBlock(`Raw response from ${peer.name}`, outcome.responseText || '');
  if (outcome.status !== 'ok') {
    return `<div class="peer-answer is-bad">${tag}${failureHtml(outcome, peer)}${raw}${attribution(peer)}</div>`;
  }
  const view = outcome.view || { kind: 'text', text: outcome.responseText || '', raw: outcome.responseText || '' };
  if (view.kind !== 'check') {
    return `<div class="peer-answer">${tag}<p class="peer-answer-line">${escapeHtml(view.text || outcome.responseText || '')}</p>${raw}${attribution(peer)}</div>`;
  }
  const counts = view.score === null ? '' : `${view.pass} pass · ${view.warn} warn · ${view.fail} fail`;
  const issues = view.issues.map((issue) => {
    const fail = /^\[FAIL/i.test(issue);
    const warn = /^\[WARN/i.test(issue);
    return `<li class="${fail ? 'is-fail' : warn ? 'is-warn' : ''}">${escapeHtml(issue)}</li>`;
  }).join('');
  return `<div class="peer-answer">
    ${tag}
    <p class="peer-verdict is-${escapeHtml(view.level)}">${escapeHtml(view.verdict)}${view.score === null ? '' : ` · ${view.score}/100`}${view.trust ? ` · trust: ${escapeHtml(view.trust)}` : ''}</p>
    <p class="peer-answer-line">${escapeHtml(counts)}</p>
    <dl class="peer-facts">
      <div><dt>Site checked</dt><dd>${escapeHtml(view.site)}</dd></div>
      <div><dt>Network</dt><dd>${escapeHtml(view.networkUrl)}</dd></div>
      <div><dt>Callable from other sites</dt><dd>${escapeHtml(view.callable || '—')}</dd></div>
      <div><dt>Peer policy</dt><dd>${escapeHtml(view.peerPolicy || '—')}</dd></div>
      ${view.description ? `<div><dt>Description</dt><dd>${escapeHtml(view.description)}</dd></div>` : ''}
    </dl>
    ${issues ? `<ul class="peer-issues">${issues}</ul>` : ''}
    ${raw}
    ${attribution(peer)}
  </div>`;
}

/**
 * The card that shows Agent Atlas's answer to search_directory.
 *
 * :param outcome: The outcome of one call.
 * :return: The HTML.
 */
export function renderAtlasSearch(outcome) {
  const peer = PEERS.agentatlas;
  const tag = `<p class="peer-answer-tag">${escapeHtml(peer.name)} · search_directory · read-only answer</p>`;
  const raw = rawBlock(`Raw response from ${peer.name}`, outcome.responseText || '');
  if (outcome.status !== 'ok') {
    return `<div class="peer-answer is-bad">${tag}${failureHtml(outcome, peer)}${raw}${attribution(peer)}</div>`;
  }
  const view = outcome.view || { kind: 'text', text: outcome.responseText || '', raw: outcome.responseText || '' };
  if (view.kind === 'empty') {
    return `<div class="peer-answer is-warn">${tag}
      <p class="peer-verdict is-warn">No site matched</p>
      <p class="peer-answer-line">${escapeHtml(view.message)}</p>
      ${raw}${attribution(peer)}</div>`;
  }
  if (view.kind !== 'results') {
    return `<div class="peer-answer">${tag}<p class="peer-answer-line">${escapeHtml(view.text || outcome.responseText || '')}</p>${raw}${attribution(peer)}</div>`;
  }
  const items = view.results.map((item) => `<li>
      <b>${escapeHtml(item.name)}</b>
      ${item.site ? `<a href="${escapeHtml(item.site)}" target="_blank" rel="noopener noreferrer">${escapeHtml(item.site)} ↗</a>` : ''}
      <p>${escapeHtml(item.offers || '')}</p>
      <p class="peer-answer-note">${escapeHtml(item.check || '')}${item.matched ? ` · matched: ${escapeHtml(item.matched)}` : ''}</p>
    </li>`).join('');
  return `<div class="peer-answer">
    ${tag}
    <p class="peer-verdict is-good">${view.results.length} site${view.results.length === 1 ? '' : 's'} found</p>
    <ul class="peer-results">${items}</ul>
    ${raw}
    ${attribution(peer)}
  </div>`;
}

/**
 * The connected web agents panel: two peer forms, the consent card, the ledger and log.
 */
export class WebAgents {
  /**
   * @param {object} options document, fetchImpl, now, timeoutMs (all optional).
   */
  constructor(options = {}) {
    this.doc = options.document || (typeof document !== 'undefined' ? document : null);
    this.fetchImpl = options.fetchImpl || (typeof fetch === 'function' ? fetch.bind(globalThis) : null);
    this.now = options.now || (() => new Date());
    this.timeoutMs = Number.isFinite(options.timeoutMs) ? options.timeoutMs : TIMEOUT_MS;
    this.log = [];
    this.consents = [];
    this.pending = null;
    this.seq = 0;
    this.requests = 0;
    this.generation = 0;
    this.controller = null;
    this.started = false;
    this.emptyMessage = 'No request has been sent. Nothing leaves this browser until you approve a consent card.';
  }

  /**
   * Find one element by id.
   *
   * :param id: The element's id, without "#".
   * :return: The element, or null.
   */
  el(id) {
    return this.doc ? this.doc.querySelector(`#${id}`) : null;
  }

  /**
   * Fill the forms' options and example chips, wire the buttons, and draw the empty log.
   * It reads the page only: no request is made here.
   */
  start() {
    if (this.started) {
      return;
    }
    this.started = true;
    this.fillStatic();
    this.wire();
    this.renderLog();
    this.hideConsentCard();
  }

  /**
   * Put the airports, airlines, causes and example chips into the page.
   */
  fillStatic() {
    const airportOptions = (selected) => AIRPORTS.map((airport) => `<option value="${airport[0]}"${airport[0] === selected ? ' selected' : ''}>${escapeHtml(`${airport[0]} — ${airport[1]}`)}</option>`).join('');
    this.setHtml('fr-origin', airportOptions('FRA'));
    this.setHtml('fr-destination', airportOptions('ZRH'));
    this.setHtml('fr-carrier', CARRIERS.map((carrier) => `<option value="${carrier[0]}"${carrier[0] === 'LH' ? ' selected' : ''}>${escapeHtml(`${carrier[0]} — ${carrier[1]}`)}</option>`).join(''));
    this.setHtml('fr-cause', CAUSES.map((cause) => `<option value="${cause.id}"${cause.id === 'technical_fault' ? ' selected' : ''}>${escapeHtml(cause.label)}</option>`).join(''));
    const disruption = this.el('fr-disruption');
    if (disruption && !disruption.value) {
      disruption.value = 'delay';
    }
    const defaultField = (id, value) => {
      const element = this.el(id);
      if (element && !element.value) {
        element.value = value;
      }
    };
    defaultField('fr-origin', 'FRA');
    defaultField('fr-destination', 'ZRH');
    defaultField('fr-carrier', 'LH');
    defaultField('fr-cause', 'technical_fault');
    defaultField('fr-delay', '4.2');
    defaultField('fr-passengers', '1');
    defaultField('atlas-url', SITE_NETWORK_URL);
    this.setHtml('fr-examples', FLIGHT_EXAMPLES.map((example, index) => `<button type="button" class="peer-chip" data-example="${index}">${escapeHtml(example.label)}</button>`).join(''));
    this.setHtml('atlas-check-examples', ATLAS_CHECK_EXAMPLES.map((example, index) => `<button type="button" class="peer-chip" data-check="${index}">${escapeHtml(example.label)}</button>`).join(''));
    this.setHtml('atlas-search-examples', ATLAS_SEARCH_EXAMPLES.map((example) => `<button type="button" class="peer-chip" data-search="${escapeHtml(example)}">${escapeHtml(example)}</button>`).join(''));
  }

  /**
   * Write HTML into an element.
   *
   * :param id: The element's id.
   * :param html: The HTML.
   */
  setHtml(id, html) {
    const element = this.el(id);
    if (element) {
      element.innerHTML = html;
    }
  }

  /**
   * Write text into an element.
   *
   * :param id: The element's id.
   * :param text: The text.
   */
  setText(id, text) {
    const element = this.el(id);
    if (element) {
      element.textContent = text;
    }
  }

  /**
   * Show or hide an element.
   *
   * :param id: The element's id.
   * :param visible: True to show it.
   */
  setHidden(id, visible) {
    const element = this.el(id);
    if (element) {
      element.hidden = !visible;
    }
  }

  /**
   * Read a field's value.
   *
   * :param id: The element's id.
   * :return: The value as text.
   */
  value(id) {
    const element = this.el(id);
    return element ? String(element.value || '') : '';
  }

  /**
   * Put one message into a form's feedback line, or clear it.
   *
   * :param id: The feedback element's id.
   * :param text: The message, or "" to clear it.
   */
  setFeedback(id, text) {
    this.setText(id, text);
  }

  /**
   * Listen for the forms, the example chips, and the consent card's buttons.
   */
  wire() {
    const onSubmit = (id, handler) => {
      const form = this.el(id);
      if (form) {
        form.addEventListener('submit', (event) => {
          if (event && event.preventDefault) {
            event.preventDefault();
          }
          handler();
        });
      }
    };
    onSubmit('fr-form', () => this.prepareFlightRightsFromForm());
    onSubmit('atlas-check-form', () => this.prepareAtlasCheckFromForm());
    onSubmit('atlas-search-form', () => this.prepareAtlasSearchFromForm());

    const onClick = (id, handler) => {
      const element = this.el(id);
      if (element) {
        element.addEventListener('click', (event) => {
          handler(event || {});
        });
      }
    };
    onClick('fr-examples', (event) => {
      const index = event.target && event.target.dataset ? event.target.dataset.example : null;
      if (index !== null && index !== undefined) {
        this.fillFlightExample(Number(index));
      }
    });
    onClick('atlas-check-examples', (event) => {
      const index = event.target && event.target.dataset ? event.target.dataset.check : null;
      if (index !== null && index !== undefined) {
        this.fillAtlasCheckExample(Number(index));
      }
    });
    onClick('atlas-search-examples', (event) => {
      const query = event.target && event.target.dataset ? event.target.dataset.search : null;
      if (query) {
        this.fillAtlasSearchExample(String(query));
      }
    });
    onClick('peers-consent-approve', () => this.approveConsent());
    onClick('peers-consent-cancel', () => this.cancelConsent());
    onClick('peers-consent-decline', () => this.declineConsent());
    onClick('peers-reset', () => this.withdrawAll());

    const disruption = this.el('fr-disruption');
    if (disruption) {
      disruption.addEventListener('change', () => this.syncCauseToDisruption());
    }
  }

  /**
   * Keep the cause sensible when the visitor switches to or from denied boarding.
   */
  syncCauseToDisruption() {
    const disruption = this.value('fr-disruption');
    const cause = this.el('fr-cause');
    if (!cause) {
      return;
    }
    if (disruption === 'denied_boarding' && cause.value !== 'denied_boarding_overbooked') {
      cause.value = 'denied_boarding_overbooked';
    } else if (disruption !== 'denied_boarding' && cause.value === 'denied_boarding_overbooked') {
      cause.value = 'technical_fault';
    }
  }

  /**
   * Fill the FlightRights form from an example chip and open the consent card for it.
   *
   * :param index: The example's index in FLIGHT_EXAMPLES.
   */
  fillFlightExample(index) {
    const example = FLIGHT_EXAMPLES[index];
    if (!example) {
      return;
    }
    const set = (id, value) => {
      const element = this.el(id);
      if (element) {
        element.value = String(value);
      }
    };
    set('fr-origin', example.origin);
    set('fr-destination', example.destination);
    set('fr-carrier', example.carrier);
    set('fr-disruption', example.disruptionType);
    set('fr-delay', example.delayHours);
    set('fr-cause', example.cause);
    set('fr-passengers', example.passengers);
    this.prepareFlightRightsFromForm();
  }

  /**
   * Put an example URL into the Agent Atlas check field and open the consent card for it.
   *
   * :param index: The example's index in ATLAS_CHECK_EXAMPLES.
   */
  fillAtlasCheckExample(index) {
    const example = ATLAS_CHECK_EXAMPLES[index];
    if (!example) {
      return;
    }
    const field = this.el('atlas-url');
    if (field) {
      field.value = example.url;
    }
    this.prepareAtlasCheckFromForm();
  }

  /**
   * Put an example keyword into the Agent Atlas search field and open the consent card.
   *
   * :param query: The example query.
   */
  fillAtlasSearchExample(query) {
    const field = this.el('atlas-query');
    if (field) {
      field.value = query;
    }
    this.prepareAtlasSearchFromForm();
  }

  /**
   * Read the FlightRights form and prepare its request for consent.
   *
   * :return: {ok, card} or {ok: false, reason}.
   */
  prepareFlightRightsFromForm() {
    const built = buildFlightRightsArgs({
      origin: this.value('fr-origin'),
      destination: this.value('fr-destination'),
      carrier: this.value('fr-carrier'),
      disruptionType: this.value('fr-disruption'),
      delayHours: this.value('fr-delay'),
      cause: this.value('fr-cause'),
      passengers: this.value('fr-passengers'),
    });
    if (!built.ok) {
      this.setFeedback('fr-feedback', built.reason);
      return built;
    }
    this.setFeedback('fr-feedback', '');
    return this.prepare('flightrights', 'calculate_route_entitlement', built.args);
  }

  /**
   * Read the Agent Atlas check field and prepare its request for consent.
   *
   * :return: {ok, card} or {ok: false, reason}.
   */
  prepareAtlasCheckFromForm() {
    const built = buildAtlasCheckArgs({ url: this.value('atlas-url') });
    if (!built.ok) {
      this.setFeedback('atlas-check-feedback', built.reason);
      return built;
    }
    this.setFeedback('atlas-check-feedback', '');
    return this.prepare('agentatlas', 'check_site', built.args);
  }

  /**
   * Read the Agent Atlas keyword field and prepare its request for consent.
   *
   * :return: {ok, card} or {ok: false, reason}.
   */
  prepareAtlasSearchFromForm() {
    const built = buildAtlasSearchArgs({ query: this.value('atlas-query') });
    if (!built.ok) {
      this.setFeedback('atlas-search-feedback', built.reason);
      return built;
    }
    this.setFeedback('atlas-search-feedback', '');
    return this.prepare('agentatlas', 'search_directory', built.args);
  }

  /**
   * Put one request on the consent card. Nothing is sent: the card is the whole effect.
   *
   * :param peerId: "flightrights" or "agentatlas".
   * :param tool: The tool name.
   * :param args: Its arguments.
   * :return: {ok: true, card}.
   */
  prepare(peerId, tool, args) {
    const card = describeRequest(peerId, tool, args);
    this.pending = { peerId: peerId, tool: tool, args: args, card: card, preparedAt: this.now() };
    this.renderConsentCard();
    return { ok: true, card: card };
  }

  /**
   * Draw the consent card for the waiting request, or hide the card when none waits.
   */
  renderConsentCard() {
    const pending = this.pending;
    if (!pending) {
      this.hideConsentCard();
      return;
    }
    const card = pending.card;
    this.setText('peers-consent-title', `Send this request to ${card.service}?`);
    this.setText('peers-consent-lede', `You are about to let this page send one request to ${card.service} (${card.partner}). Nothing has been sent yet. Read the JSON below, then choose.`);
    this.setText('peers-consent-service', card.service);
    this.setText('peers-consent-domain', card.domain);
    this.setText('peers-consent-endpoint', card.endpoint);
    this.setText('peers-consent-tool', `${card.tool} — ${card.toolPurpose}`);
    this.setText('peers-consent-access', 'Read-only (tools/call). Nothing is created, changed or deleted.');
    this.setText('peers-consent-data', `This is all that will be sent — ${card.dataLine}`);
    this.setText('peers-consent-json', card.json);
    this.setText('peers-consent-private', card.privacy);
    this.setHidden('peers-consent', true);
    const title = this.el('peers-consent-title');
    if (title && typeof title.focus === 'function' && typeof title.scrollIntoView === 'function') {
      title.focus();
      title.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    }
  }

  /**
   * Hide the consent card.
   */
  hideConsentCard() {
    this.setHidden('peers-consent', false);
  }

  /**
   * The visitor pressed Cancel: the waiting request is dropped and nothing is sent.
   *
   * :return: {ok: true, choice: "cancel"}.
   */
  cancelConsent() {
    const pending = this.pending;
    this.pending = null;
    this.hideConsentCard();
    if (pending) {
      this.log.push({
        id: ++this.seq,
        kind: 'consent',
        time: this.now(),
        peerId: pending.peerId,
        peerName: pending.card.service,
        host: pending.card.domain,
        tool: pending.tool,
        choice: 'cancelled',
        choiceLabel: 'Cancelled — nothing was sent',
      });
      this.renderLog();
    }
    return { ok: true, choice: 'cancel' };
  }

  /**
   * The visitor pressed Decline & clear: the waiting request is dropped, nothing is sent,
   * and nothing about it is kept.
   *
   * :return: {ok: true, choice: "decline"}.
   */
  declineConsent() {
    const pending = this.pending;
    this.pending = null;
    this.hideConsentCard();
    if (pending) {
      this.log.push({
        id: ++this.seq,
        kind: 'consent',
        time: this.now(),
        peerId: pending.peerId,
        peerName: pending.card.service,
        host: pending.card.domain,
        tool: pending.tool,
        choice: 'declined',
        choiceLabel: 'Declined & cleared — nothing was sent, nothing kept',
      });
      this.renderLog();
    }
    return { ok: true, choice: 'decline' };
  }

  /**
   * The visitor pressed "Consent once & send": record the consent, then (and only then)
   * send exactly the request the card showed.
   *
   * :return: The outcome, or {ok: false} when no request was waiting.
   */
  async approveConsent() {
    const pending = this.pending;
    if (!pending) {
      return { ok: false, reason: 'No request is waiting for consent.' };
    }
    this.pending = null;
    this.hideConsentCard();
    this.consents.push({
      peerId: pending.peerId,
      peerName: pending.card.service,
      host: pending.card.domain,
      tool: pending.tool,
      endpoint: pending.card.endpoint,
      at: this.now(),
    });
    this.log.push({
      id: ++this.seq,
      kind: 'consent',
      time: this.now(),
      peerId: pending.peerId,
      peerName: pending.card.service,
      host: pending.card.domain,
      tool: pending.tool,
      choice: 'approved',
      choiceLabel: 'Consent given — this one request',
    });
    this.renderLog();
    return this.send(pending);
  }

  /**
   * Send the consented request, read the answer, interpret it, log it and draw it.
   *
   * :param pending: The request the visitor approved.
   * :return: The outcome.
   */
  async send(pending) {
    const peer = PEERS[pending.peerId];
    const card = pending.card;
    const generation = this.generation;
    const startedAt = this.now();
    const startedMs = startedAt instanceof Date ? startedAt.getTime() : Number(startedAt);
    const controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
    this.controller = controller;
    const timer = controller ? setTimeout(() => controller.abort(), this.timeoutMs) : null;
    this.renderWaiting(pending);
    const outcome = {
      ok: false,
      status: 'blocked',
      http: null,
      ms: 0,
      timeoutMs: this.timeoutMs,
      peerId: pending.peerId,
      tool: pending.tool,
      requestJson: card.json,
      responseText: '',
      message: '',
      view: null,
    };
    try {
      if (!this.fetchImpl) {
        throw new Error('This browser gave the page no fetch to send the request with.');
      }
      const response = await this.fetchImpl(peer.endpoint, {
        method: 'POST',
        headers: { 'Content-Type': REQUEST_HEADERS['Content-Type'], Accept: REQUEST_HEADERS.Accept },
        body: card.json,
        credentials: 'omit',
        referrerPolicy: 'no-referrer',
        signal: controller ? controller.signal : undefined,
      });
      outcome.http = response.status;
      outcome.responseText = await response.text();
      if (!response.ok) {
        outcome.status = 'http-error';
        outcome.message = `${peer.name} answered HTTP ${response.status}.`;
      } else {
        const parsed = parseRpcResponse(response.status, outcome.responseText);
        if (parsed.ok) {
          const text = readToolText(parsed.result);
          outcome.text = text;
          outcome.message = '';
          outcome.status = 'ok';
          if (pending.peerId === 'flightrights' && pending.tool === 'calculate_route_entitlement') {
            outcome.view = interpretFlightRights(text);
          } else if (pending.peerId === 'agentatlas' && pending.tool === 'check_site') {
            outcome.view = interpretAtlasCheck(text);
          } else if (pending.peerId === 'agentatlas' && pending.tool === 'search_directory') {
            outcome.view = interpretAtlasSearch(text);
          } else {
            outcome.view = { kind: 'text', text: text, raw: text };
          }
          outcome.ok = true;
        } else if (parsed.error) {
          outcome.status = 'rpc-error';
          outcome.message = parsed.message;
        } else {
          outcome.status = 'unreadable';
          outcome.message = parsed.message;
        }
      }
    } catch (error) {
      const aborted = error && (error.name === 'AbortError' || /abort/i.test(String(error.message || '')));
      if (aborted) {
        outcome.status = 'timeout';
        outcome.message = `${peer.name} did not answer within ${Math.round(this.timeoutMs / 1000)} seconds.`;
      } else {
        outcome.status = 'blocked';
        outcome.message = `The browser could not read an answer from ${peer.host}. The site may be down, or it did not allow this page's origin (CORS). Nothing was written: this tool only reads. Open the service in its own tab: ${peer.site}`;
      }
    } finally {
      if (timer) {
        clearTimeout(timer);
      }
      if (this.controller === controller) {
        this.controller = null;
      }
    }
    const ended = this.now();
    const endedMs = ended instanceof Date ? ended.getTime() : Number(ended);
    outcome.ms = Math.max(0, Math.round(endedMs - startedMs));
    if (generation !== this.generation) {
      return outcome;
    }
    this.requests += 1;
    this.log.push({
      id: ++this.seq,
      kind: 'request',
      time: ended,
      peerId: pending.peerId,
      peerName: peer.name,
      host: peer.host,
      endpoint: peer.endpoint,
      tool: pending.tool,
      status: outcome.status,
      label: outcomeLabel(outcome),
      http: outcome.http,
      ms: outcome.ms,
      message: outcome.message || '',
      requestJson: card.json,
      responseText: outcome.responseText || '',
    });
    this.renderResult(outcome);
    this.renderLog();
    return outcome;
  }

    /**
   * Show, in the peer's result area, that the consented request is waiting for an answer.
   *
   * :param pending: The request the visitor approved.
   */
  renderWaiting(pending) {
    const target = pending.peerId === 'flightrights' ? 'fr-result' : 'atlas-result';
    this.setHtml(target, renderWaiting(pending, this.timeoutMs));
    this.setHidden(target, true);
  }

  /**
   * Draw one outcome in its peer's result card.
   *
   * :param outcome: The outcome of one call.
   */
  renderResult(outcome) {
    let html = '';
    let target = '';
    if (outcome.peerId === 'flightrights') {
      html = renderFlightRights(outcome);
      target = 'fr-result';
    } else if (outcome.tool === 'check_site') {
      html = renderAtlasCheck(outcome);
      target = 'atlas-result';
    } else {
      html = renderAtlasSearch(outcome);
      target = 'atlas-result';
    }
    this.setHtml(target, html);
    this.setHidden(target, true);
  }

  /**
   * The visitor pressed "Withdraw consent & clear log": drop any waiting request, stop
   * any call in flight, forget every consent and empty the log and results.
   */
  withdrawAll() {
    this.generation += 1;
    if (this.controller) {
      try {
        this.controller.abort();
      } catch {
        // An already finished call has nothing to abort.
      }
      this.controller = null;
    }
    this.pending = null;
    this.hideConsentCard();
    const had = this.log.length > 0 || this.requests > 0;
    this.log = [];
    this.consents = [];
    this.requests = 0;
    for (const id of ['fr-result', 'atlas-result']) {
      this.setHtml(id, '');
      this.setHidden(id, false);
    }
    for (const id of ['fr-feedback', 'atlas-check-feedback', 'atlas-search-feedback']) {
      this.setFeedback(id, '');
    }
    this.emptyMessage = had
      ? `Consents withdrawn at ${clockTime(this.now())} and the log cleared. Nothing is remembered: the next request will ask again.`
      : 'No request has been sent. Nothing leaves this browser until you approve a consent card.';
    this.renderLog();
  }

  /**
   * Draw the request count and the consent & request log.
   */
  renderLog() {
    const count = this.el('peers-count');
    if (count) {
      count.textContent = this.requests === 1 ? '1 request sent this visit' : `${this.requests} requests sent this visit`;
    }
    const empty = this.el('peers-log-empty');
    if (empty) {
      empty.hidden = this.log.length > 0;
      if (!this.log.length) {
        empty.textContent = this.emptyMessage;
      }
    }
    const list = this.el('peers-log');
    if (list) {
      list.innerHTML = this.log.map((entry) => (entry.kind === 'consent' ? WebAgents.consentEntryHtml(entry) : WebAgents.requestEntryHtml(entry))).join('');
    }
  }

  /**
   * One consent entry in the log.
   *
   * :param entry: The log entry.
   * :return: The HTML.
   */
  static consentEntryHtml(entry) {
    const mark = entry.choice === 'approved' ? '✓' : '✋';
    const cls = entry.choice === 'approved' ? 'is-approved' : 'is-cancelled';
    return `<li class="peer-log-item is-consent ${cls}">
      <p class="peer-log-head"><span class="peer-log-mark" aria-hidden="true">${mark}</span>${escapeHtml(clockTime(entry.time))} · <b>${escapeHtml(entry.peerName)}</b> · ${escapeHtml(entry.tool)} — ${escapeHtml(entry.choiceLabel)}</p>
    </li>`;
  }

  /**
   * One request entry in the log: its status, the exact body sent and the answer read.
   *
   * :param entry: The log entry.
   * :return: The HTML.
   */
  static requestEntryHtml(entry) {
    const cls = entry.status === 'ok' ? 'is-good' : 'is-bad';
    let answer = entry.responseText || '';
    let clipped = '';
    if (answer.length > LOG_TEXT_LIMIT) {
      clipped = `\n… (${answer.length - LOG_TEXT_LIMIT} more characters not shown)`;
      answer = answer.slice(0, LOG_TEXT_LIMIT);
    }
    return `<li class="peer-log-item is-request ${cls}">
      <p class="peer-log-head"><span class="peer-log-mark" aria-hidden="true">→</span>${escapeHtml(clockTime(entry.time))} · <b>${escapeHtml(entry.peerName)}</b> · ${escapeHtml(entry.tool)} · ${escapeHtml(entry.label)}${entry.http === null ? '' : ` · HTTP ${escapeHtml(entry.http)}`} · ${escapeHtml(entry.ms)} ms</p>
      ${entry.message ? `<p class="peer-log-message">${escapeHtml(entry.message)}</p>` : ''}
      <details class="peer-log-detail"><summary>Request sent and response received</summary>
        <p class="peer-log-label">POST ${escapeHtml(entry.endpoint)}</p>
        <pre tabindex="0">${escapeHtml(entry.requestJson)}</pre>
        <p class="peer-log-label">Response</p>
        <pre tabindex="0">${escapeHtml(answer + clipped)}</pre>
      </details>
    </li>`;
  }
}

/**
 * The one panel the page has.
 */
export class WebAgentsMount {
  /**
   * Create the panel for the page's document.
   *
   * :return: The panel.
   */
  static start() {
    const agents = new WebAgents({});
    agents.start();
    return agents;
  }
}

// Boot only in a browser. Node tests import this file to check the rules and the page.
if (typeof window !== 'undefined') {
  WebAgentsMount.start();
}
