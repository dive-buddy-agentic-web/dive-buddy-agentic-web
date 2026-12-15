# DiveBuddy AI — an open agentic website for scuba divers

DiveBuddy AI plans a recreational scuba dive against the printed no-decompression
limits, works out the lead a diver needs, walks the BWRAF buddy check and briefs the
water before anyone gets in. It is an ordinary static site — HTML, CSS, JavaScript and
JSON — that publishes a three-agent network, runs it in the visitor's own browser with
the visitor's own model key, and can be called by other agentic websites.

Built for the [Open Agentic Web Challenge](https://open-agentic-web.devpost.com) and
conforming to the [minimum viable specification for a worldwide agentic web](https://github.com/cognizant-ai-labs/agentic-web/blob/main/docs/worldwide_agentic_web_mvp_spec.md)
(profile 0.3).

- Live site: <https://dive-buddy-agentic-web.github.io/dive-buddy-agentic-web/>
- Network URL: `https://dive-buddy-agentic-web.github.io/dive-buddy-agentic-web/divebuddy`

## What a visitor can do

| Section | What it does |
| --- | --- |
| **Dive planner** | Enter a depth and a bottom time, and optionally a dive earlier in the day with its surface interval. You get the printed limit at that depth, the residual nitrogen the first dive leaves, what is left, the ascent with its 5 m safety stop, the total runtime, an air estimate, tissue loading, the no-fly wait and every warning. |
| **Today's plan** | Dives in the order you will dive them. Filing a plan locks it to a code such as `DB-7K3Q` that cannot be edited or deleted on the page. |
| **Buddy check** | The five BWRAF letters with what to check for each, and a weight estimate from body weight, suit, water, tank and experience. |
| **Find a buddy** | A board of buddy requests by dive point (Jeju Munseom, Gangwon Goseong, Cebu Moalboal, Okinawa Kerama, Batangas Anilao, Gangwon Donghae), date, age group (20s to 50s+), certification level (Open Water, Advanced, Rescue, Divemaster+) and dive pace (relaxed and photo, balanced, deep and drift), with a solo-diver filter and badge. Filter it, post your own request, and read the ranked matches with the reason each one fits. |
| **Practice arena** | Four drills in a neon ocean HUD: the five BWRAF checks in order, a live buoyancy and 5 m safety stop drill with depth and air gauges, six emergency and hand-signal situations with their own pictures, and a score card — 70 points passes each drill. |
| **Briefing** | Six kinds of dive (shore reef, boat reef, wreck, drift, night, deep) with what can go wrong and what the plan must cover, 14 hand signals, and the emergency swimming ascent. |
| **Local rule mode** | Every check above, answered without any AI model and without an API key. |
| **Ask DiveBuddy** | The agent network, with a Bring-Your-Own-Key settings panel (Otari, OpenRouter, OpenAI, Anthropic, Google and others). |

The site is a planning aid, not a dive computer: it has no weather, tide, current or
site-condition data, and it says so wherever a plan or a briefing is produced.

## The agent network

`divebuddy` publishes one front agent and three specialists. Each specialist owns a
separate body of work, and the one action that cannot be undone sits with the agent that
owns plans.

```text
dive_buddy              (front) reads the page, and hands work to the four below
├── dive_planner        computes a plan, adds and removes dives, files the plan
├── gear_buddy          estimates weight, walks the BWRAF checklist
├── safety_briefer      briefs a kind of dive, its signals and the emergency ascent, and opens the practice drills
└── buddy_matcher       matches the buddy board, posts and removes a request
```

| Action | Effect | What it wraps |
| --- | --- | --- |
| `get_dive_state` | read | the whole page: table, today's plan with its version, filed plans, checklist, last plan and weight, site rules |
| `compute_dive_plan` | read | `planDive()` in `js/dive-model.js` |
| `add_planned_dive` | write | `App.page.addPlannedDive()` |
| `remove_planned_dive` | write | `App.page.removePlannedDive()` |
| `file_dive_plan` | **irreversible** | `App.page.fileDivePlan()`, behind a confirmation dialog |
| `set_checklist_item` | write | `App.page.setChecklistItem()` |
| `estimate_weight` | read | `estimateWeight()` in `js/dive-model.js` |
| `get_briefing` | read | `briefingFor()` in `js/reference.js` |
| `get_practice_scores` | read | `Practice.report()` in `js/practice.js` |
| `open_practice_drill` | write | `Practice.open()` in `js/practice.js` |
| `get_buddy_board` | read | `App.page.getBoard()` |
| `find_buddies` | read | `matchBuddies()` in `js/buddy-board.js` (point, date, level, solo, age group, pace, depth) |
| `post_buddy_request` | write | `App.page.postRequest()` |
| `delete_buddy_post` | write | `App.page.deletePost()` |

Reads and undoable writes run at once. Filing a plan opens DiveBuddy's own dialog, which
shows the diver's name, the buddy, the dives, the deepest depth, the total runtime and
the plan version before anything is written. A plan the site would refuse opens no
dialog at all: the assistant is given the site's reason instead.

### Being called by another agent site

This site shares three reads through `bridge/bridge-actions.js`: `compute_dive_plan`,
`estimate_weight` and `get_briefing`. All three answer from the site's reference material
alone, return nothing a visitor did on the page, and return only facts the public page
already shows, so `callerOrigins` is `["*"]`. Another agentic website can therefore ask
DiveBuddy "is 30 m for 20 minutes inside the limit?" and get the real computation, in its
own visitor's browser, on its own visitor's key.

Check it with the skill's own script:

```shell
node skills/agentify-website/scripts/check_partner.mjs \
  https://y5mk24p6yb-ship-it.github.io/dive-buddy-agentic-web/divebuddy
```

## Run it locally

The site is static, but ES modules and `fetch` need HTTP. The skill's server also sends
the CORS header the public files need, so another site can call this one:

```shell
node skills/agentify-website/scripts/serve_site.mjs . --port 8090
```

Run that from the `agentic-web` repository root when this folder is the site, or point it
at this folder's path. Then open <http://127.0.0.1:8090/>.

To use the agent network, open **⚙ AI model settings**, paste a key for Otari, OpenRouter,
OpenAI, Anthropic or Google (or press **Connect with Otari** / **Connect with OpenRouter**),
and press **Save and start**. Without a key, use **Local rule mode**, which needs none.

A key pasted on `localhost` or `127.0.0.1` is also copied into a cookie for that host, as
the runtime does for local testing. When you are done, press **Delete setup** under
**Advanced settings (optional)**, then close the tab.

## Test it

```shell
node skills/agentify-website/scripts/build_network.mjs divebuddy.hocon --manifest agent-manifest.json --check
node --test "tests/*.test.mjs"
```

`build_network.mjs --check` parses the HOCON with the runtime's own parser, runs the
runtime's validator, and checks the manifest against the network, the action bridge, the
placeholder text and the published files. The Node tests need no API key and call no
model: they drive the real runtime and the real page code with a scripted model.

## Files

```text
index.html                 the page
styles.css                 the page's styles, the assistant's palette included
favicon.svg                the mark
js/dive-model.js           the dive maths: printed limits, residual nitrogen, ascent, air, weight
js/reference.js            BWRAF, dive types, hand signals, the emergency ascent, the site's rules
js/app.js                  the page object every form and every action calls
js/local-rules.js          local rule mode, which answers without a model
js/buddy-board.js          the dive points, levels, age groups, paces, example posts and the matching
js/practice.js             the practice arena: the four drills, their marking and their pictures
site-actions.js            registers the fourteen actions the agents can call
site.js                    mounts the runtime and owns the filing dialog
divebuddy.hocon            the network, as authored
divebuddy.network.json     the same network, resolved for the browser (generated)
agent-manifest.json        what this site publishes: network, router, actions, theme
links.json                 this site's peer-network bindings (none yet)
agent-mcp.json             generated from the manifest
.well-known/               generated discovery files (nsdeploy.json, nsdeploy-agent.json)
bridge/                    the action bridge other agent sites load, and the three shared reads
runtime/                   the nsdeploy browser runtime, unchanged
fonts/                     Nunito, under the SIL Open Font License
tests/                     the Node tests and their DOM stand-ins
```

## Hosting

Any static host works. Two things must be right for other sites and tools:

- `agent-manifest.json`, `divebuddy.network.json`, `links.json`, `agent-mcp.json` and the
  two `.well-known` files need `Access-Control-Allow-Origin: *`. GitHub Pages sends that
  header on every file already, so this deployment needs no configuration.
- `bridge/` must not be blocked by `X-Frame-Options` or a `frame-ancestors` policy:
  callers load `bridge/action-bridge.html` in a hidden frame.
- Serve `runtime/sandbox-worker.js` with
  `Content-Security-Policy: default-src 'none'; script-src blob:; connect-src 'none'; worker-src 'none'`
  where the host lets you set headers. GitHub Pages does not, and the runtime works
  without it; on a host that does, add it.

The two `.well-known` discovery files only help when a site sits at a domain root, which
this one does not. The network URL above is what a caller needs.

## What the assistant sends

The assistant sends the visitor's messages, and the page data it reads through its
actions, to the LLM provider the visitor chooses. The key stays in that browser: it goes
only to the chosen router, never into a URL, a manifest, the network file, a prompt, an
action argument, a trace or a request to another site. Filing a plan, names included,
never leaves the page.

## Limits worth knowing

- The assistant runs only while the tab is open; nothing is scheduled or stored.
- `write` actions run without a dialog; the spec asks for one. Only filing a plan is
  `irreversible` and asks. Every write here is undoable on the page.
- The printed limits are for air, at sea level, on open circuit. Nitrox, altitude and
  decompression diving are out of scope and refused.
- Residual nitrogen for a second dive is estimated from the first dive and the surface
  interval, and the estimate is named as one on the page. A diver's computer may differ
  by a few minutes; the shorter figure wins.
- The air estimate assumes 20 l a minute at the surface, a 12 l cylinder filled to 200 bar
  and a 50 bar reserve. A real dive depends on the diver and the cylinder.
- Everything in `divebuddy.network.json`, instructions included, is public by design.
- The buddy board is kept in this browser, in `localStorage`, and the posts marked
  *example* ship with the page. There is no server, so nothing posted reaches another
  diver, and the assistant is told to say exactly that. What is real here is the matching:
  point, date window, level gate and depth.

## Licence

MIT, except `runtime/` (Apache 2.0, from nsdeploy — see `runtime/LICENSE.txt`) and
`fonts/nunito.woff2` (SIL Open Font License 1.1 — see `fonts/Nunito-OFL.txt`).
