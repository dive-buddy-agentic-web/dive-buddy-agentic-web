// Registers this website's operations with the agent runtime.
// agent-manifest.json loads this module through "actions.module". Only the names in
// "actions.agentTools" become model tools, called website_<name>.
//
// Each action wraps an operation of the page object that js/app.js keeps in App.page,
// so the agents and the page's own buttons and forms follow one set of rules.
// Operations return {ok: false, reason, field} when they refuse input, before changing
// anything, and throw only on unexpected failures. This module imports js/app.js by the
// same URL index.html loads it from, so both use the same page state.
import { App } from './js/app.js';
import { DIVE_TYPES } from './js/reference.js';
import { AGE_GROUPS, LEVELS, PACES, POINTS } from './js/buddy-board.js';
import { DRILLS } from './js/practice.js';

/** The dive types the briefing covers, as the ids the tool takes. */
const DIVE_TYPE_IDS = DIVE_TYPES.map((type) => type.id);

/** The dive points the buddy board covers, as the tool takes them. */
const POINT_IDS = POINTS.map((point) => point.id);

/** The certification levels, as the board tool takes them. */
const LEVEL_IDS = LEVELS.map((level) => level.id);

/** The age groups and paces, as the board tools take them. */
const AGE_GROUP_IDS = AGE_GROUPS.map((group) => group.id);
const PACE_IDS = PACES.map((pace) => pace.id);

/** The practice drills, as the practice tool takes them. */
const DRILL_IDS = DRILLS.map((drill) => drill.id);

/** The BWRAF letters, as the checklist tool takes them. */
const CHECKLIST_KEYS = ['B', 'W', 'R', 'A', 'F'];

/** The exposure suits the weight tool takes. */
const SUITS = ['swimsuit', 'shorty3', 'full3', 'full5', 'full7', 'drysuit'];

/**
 * Describes the site's operations as actions the agents can call.
 *
 * Each action wraps a function the page already uses, so the assistant and the manual
 * UI share one set of rules. The runtime validates arguments against inputSchema before
 * execute runs, and asks the visitor to confirm "irreversible" actions first.
 */
class SiteActions {
  /**
   * Register every site action with the runtime.
   *
   * :param actions: The runtime registry facade with a register(definition) method.
   */
  static registerActions(actions) {
    actions.register(SiteActions.readStateAction());
    actions.register(SiteActions.computePlanAction());
    actions.register(SiteActions.addDiveAction());
    actions.register(SiteActions.removeDiveAction());
    actions.register(SiteActions.filePlanAction());
    actions.register(SiteActions.checklistAction());
    actions.register(SiteActions.weightAction());
    actions.register(SiteActions.briefingAction());
    actions.register(SiteActions.practiceScoresAction());
    actions.register(SiteActions.openDrillAction());
    actions.register(SiteActions.boardAction());
    actions.register(SiteActions.findBuddiesAction());
    actions.register(SiteActions.postBuddyAction());
    actions.register(SiteActions.deleteBuddyAction());
  }

  /**
   * Describe the read action that returns the page's data and current state.
   *
   * :return: The action definition.
   */
  static readStateAction() {
    return {
      name: 'get_dive_state',
      description: 'Read everything this page holds: today\'s date, the no-decompression table, the last plan built here, today\'s planned dives with the plan version, the filed plans, the BWRAF checklist, the last weight estimate, the chosen dive type and the site\'s rules, limits and the things it cannot do. Changes nothing. Call it before answering about today\'s plan or the checklist, and again in each turn that needs them: the visitor can also use the page.',
      effect: 'read',
      inputSchema: {
        type: 'object',
        properties: {},
        additionalProperties: false,
      },
      execute: SiteActions.readState,
    };
  }

  /**
   * Return a fresh copy of the page state.
   *
   * :return: The page state as plain JSON data.
   */
  static readState() {
    return App.page.getState();
  }

  /**
   * Give the arguments every dive plan takes.
   *
   * :return: The depth, bottom time and optional first dive schemas.
   */
  static planProperties(includeFirstDive) {
    const properties = {
      depthM: {
        type: 'number',
        minimum: 5,
        maximum: 40,
        description: 'Depth of the dive in metres, from the visitor.',
      },
      bottomMin: {
        type: 'integer',
        minimum: 1,
        maximum: 200,
        description: 'Bottom time in minutes, from the visitor.',
      },
    };
    if (includeFirstDive) {
      properties.previousDepthM = {
        type: 'number',
        minimum: 5,
        maximum: 40,
        description: 'Depth of the dive earlier today in metres, only for a repetitive dive. Give this, previousBottomMin and surfaceIntervalMin together, or none.',
      };
      properties.previousBottomMin = {
        type: 'integer',
        minimum: 1,
        maximum: 200,
        description: 'Bottom time of the dive earlier today in minutes.',
      };
      properties.surfaceIntervalMin = {
        type: 'integer',
        minimum: 10,
        maximum: 1440,
        description: 'Minutes spent on the surface between the two dives.',
      };
    }
    return properties;
  }

  /**
   * Describe the read that checks one dive against the limits.
   *
   * :return: The action definition.
   */
  static computePlanAction() {
    return {
      name: 'compute_dive_plan',
      description: 'Check one dive against the printed no-decompression limits and return the whole plan: the table limit at that depth, the residual nitrogen a first dive leaves, the bottom time left, the ascent with its 5 m safety stop, the total runtime, the air estimate, tissue loading, the no-fly wait and every warning. Changes nothing on the page. Call it for any "is this dive safe" or "how long can I stay" question, and before adding or filing a plan.',
      effect: 'read',
      inputSchema: {
        type: 'object',
        additionalProperties: false,
        required: ['depthM', 'bottomMin'],
        properties: SiteActions.planProperties(true),
      },
      execute: SiteActions.computePlan,
    };
  }

  /**
   * Check a dive through the planner.
   *
   * :param args: The validated plan arguments.
   * :return: The plan, or ok false with the site's reason.
   */
  static computePlan(args) {
    return App.page.computePlan(args);
  }

  /**
   * Describe the write that adds a dive to today's plan.
   *
   * :return: The action definition.
   */
  static addDiveAction() {
    const properties = SiteActions.planProperties(false);
    properties.surfaceIntervalMin = {
      type: 'integer',
      minimum: 10,
      maximum: 1440,
      description: 'Only when today\'s plan already holds a dive: minutes on the surface before this next one. Omit it and the site uses 60.',
    };
    return {
      name: 'add_planned_dive',
      description: 'Call it only when the visitor asks. Add one dive to today\'s plan, planned after the last dive already in it, and return the plan with its new version. The site refuses a dive that is past the no-decompression limit, and says which. The visitor can remove the dive on the page. Does not file the plan.',
      effect: 'write',
      inputSchema: {
        type: 'object',
        additionalProperties: false,
        required: ['depthM', 'bottomMin'],
        properties: properties,
      },
      execute: SiteActions.addDive,
    };
  }

  /**
   * Add a dive through the page's own plan list.
   *
   * :param args: The validated depth, bottom time and surface interval.
   * :return: Today's plan with its new version, or ok false with the site's reason.
   */
  static addDive(args) {
    return App.page.addPlannedDive(args);
  }

  /**
   * Describe the write that takes a dive off today's plan.
   *
   * :return: The action definition.
   */
  static removeDiveAction() {
    return {
      name: 'remove_planned_dive',
      description: 'Call it only when the visitor asks. Take one dive off today\'s plan by its number, counting from 1 in the order website_get_dive_state gives, and return the plan with its new version. The site refuses a number that is not in the plan.',
      effect: 'write',
      inputSchema: {
        type: 'object',
        additionalProperties: false,
        required: ['number'],
        properties: {
          number: {
            type: 'integer',
            minimum: 1,
            description: 'The dive\'s place in today\'s plan, from website_get_dive_state.',
          },
        },
      },
      execute: SiteActions.removeDive,
    };
  }

  /**
   * Remove a dive through the page's own plan list.
   *
   * :param args: The validated dive number.
   * :return: Today's plan with its new version, or ok false with the site's reason.
   */
  static removeDive(args) {
    return App.page.removePlannedDive(args);
  }

  /**
   * Describe the irreversible filing of today's plan.
   *
   * :return: The action definition.
   */
  static filePlanAction() {
    return {
      name: 'file_dive_plan',
      description: 'File today\'s plan and give it a code the visitor can read out on the boat. A filed plan cannot be edited or deleted on this page, so the browser asks the visitor to confirm. First ask for the diver\'s name, and the buddy\'s name if they want one. In the turn you call it, first call website_get_dive_state and wait for its result: this needs its plan version, and results from earlier turns are not kept. The site refuses an empty plan and a stale expectedVersion. Returns the code and what was filed.',
      effect: 'irreversible',
      inputSchema: {
        type: 'object',
        additionalProperties: false,
        required: ['diverName', 'expectedVersion'],
        properties: {
          diverName: {
            type: 'string',
            maxLength: 60,
            description: 'The name of the diver filing the plan, from the visitor. It stays on this page.',
          },
          buddyName: {
            type: 'string',
            maxLength: 60,
            description: 'The buddy\'s name, if the visitor gives one. Optional.',
          },
          notes: {
            type: 'string',
            maxLength: 300,
            description: 'Any note to file with the plan, such as the boat time. Optional.',
          },
          expectedVersion: {
            type: 'integer',
            minimum: 0,
            description: 'The latest plan version in this turn: from website_get_dive_state, or from a change made to the plan after that read.',
          },
        },
      },
      execute: SiteActions.filePlan,
    };
  }

  /**
   * File through the page's own filing operation.
   *
   * :param args: The validated, visitor-confirmed arguments.
   * :return: The receipt, or {ok: false, reason} when the site refuses.
   */
  static filePlan(args) {
    return App.page.fileDivePlan(args);
  }

  /**
   * Describe the write that ticks a buddy-check box.
   *
   * :return: The action definition.
   */
  static checklistAction() {
    return {
      name: 'set_checklist_item',
      description: 'Call it only when the visitor asks. Tick or untick one BWRAF box on the page and return the whole checklist with what is next. The visitor can tick it back on the page. It records the box, nothing else: what each letter covers is in the page\'s briefing, and website_get_dive_state returns the summaries.',
      effect: 'write',
      inputSchema: {
        type: 'object',
        additionalProperties: false,
        required: ['key', 'checked'],
        properties: {
          key: {
            type: 'string',
            enum: CHECKLIST_KEYS,
            description: 'The BWRAF letter: B buoyancy, W weights, R releases, A air, F final check.',
          },
          checked: {
            type: 'boolean',
            description: 'True to tick the box, false to untick it.',
          },
        },
      },
      execute: SiteActions.setChecklist,
    };
  }

  /**
   * Tick a box through the page's own checklist.
   *
   * :param args: The validated letter and state.
   * :return: The checklist, or ok false with the site's reason.
   */
  static setChecklist(args) {
    return App.page.setChecklistItem(args);
  }

  /**
   * Describe the read that estimates the lead a diver needs.
   *
   * :return: The action definition.
   */
  static weightAction() {
    return {
      name: 'estimate_weight',
      description: 'Estimate the lead a diver needs, in kilograms and pounds, from body weight, exposure suit, water, tank and experience, with the breakdown and the notes for the buoyancy check. Changes nothing on the page. Call it for "how much weight" questions. It is a starting point, not the answer for the water: say so.',
      effect: 'read',
      inputSchema: {
        type: 'object',
        additionalProperties: false,
        required: ['bodyWeightKg', 'suit', 'water', 'tank'],
        properties: {
          bodyWeightKg: {
            type: 'number',
            minimum: 30,
            maximum: 200,
            description: 'The diver\'s body weight in kilograms, from the visitor. Divide pounds by 2.2.',
          },
          suit: {
            type: 'string',
            enum: SUITS,
            description: 'The exposure suit: swimsuit, shorty3, full3, full5, full7 or drysuit.',
          },
          water: {
            type: 'string',
            enum: ['salt', 'fresh'],
            description: 'Salt water or fresh water.',
          },
          tank: {
            type: 'string',
            enum: ['aluminium', 'steel'],
            description: 'Aluminium or steel cylinder.',
          },
          experience: {
            type: 'string',
            enum: ['new', 'steady', 'experienced'],
            description: 'How settled the diver\'s trim is. Omit it when the visitor has not said; the estimate then adds nothing.',
          },
        },
      },
      execute: SiteActions.weight,
    };
  }

  /**
   * Estimate through the site's own weight table.
   *
   * :param args: The validated body weight, suit, water, tank and experience.
   * :return: The estimate, or ok false with the site's reason.
   */
  static weight(args) {
    return App.page.computeWeight(args);
  }

  /**
   * Describe the read that returns a dive type's briefing.
   *
   * :return: The action definition.
   */
  static briefingAction() {
    return {
      name: 'get_briefing',
      description: 'Read the briefing for one kind of dive: what can go wrong on it, what the plan must cover, the signal to agree and how much current to expect. Also returns the 14 hand signals and the emergency swimming ascent steps. Changes nothing. Call it before answering any question about a dive type, a hand signal or an out-of-air emergency. It knows the kind of dive, not today\'s sea, tide or visibility, and must say so.',
      effect: 'read',
      inputSchema: {
        type: 'object',
        additionalProperties: false,
        required: ['diveType'],
        properties: {
          diveType: {
            type: 'string',
            enum: DIVE_TYPE_IDS,
            description: 'The kind of dive: shore_reef, boat_reef, wreck, drift, night or deep.',
          },
        },
      },
      execute: SiteActions.briefing,
    };
  }

  /**
   * Describe the read that returns the buddy board.
   *
   * :return: The action definition.
   */
  static boardAction() {
    return {
      name: 'get_buddy_board',
      description: 'Read the buddy board: the dive points with their access and depth ranges, the certification levels, every post with its point, date, level and note, and which posts are the visitor\'s own. Changes nothing. Call it before answering what is on the board, and before removing a post. The posts marked example ship with the page and are not real divers: say so.',
      effect: 'read',
      inputSchema: {
        type: 'object',
        properties: {},
        additionalProperties: false,
      },
      execute: SiteActions.board,
    };
  }

  /**
   * Read the board through the page object.
   *
   * :return: The board.
   */
  static board() {
    return App.page.getBoard();
  }

  /**
   * Describe the read that ranks the board for one dive day.
   *
   * :return: The action definition.
   */
  static findBuddiesAction() {
    return {
      name: 'find_buddies',
      description: 'Rank the buddy board for one dive day and return the posts that fit, best first, each with its score and the reasons it matched. Changes nothing on the page. Give the point when the visitor named one, the date when they gave one, and their certification level and deepest planned depth when they said them. Set solo to true when they want a solo diver, and give the age group and dive pace when they named them. A post further than ten days from the date, needing a higher level than the visitor has, or outside the age group or pace asked for is left out.',
      effect: 'read',
      inputSchema: {
        type: 'object',
        additionalProperties: false,
        properties: {
          point: {
            type: 'string',
            enum: POINT_IDS,
            description: 'The dive point from website_get_buddy_board. Leave it out to search every point.',
          },
          date: {
            type: 'string',
            format: 'date',
            description: 'The date the visitor wants to dive, as YYYY-MM-DD.',
          },
          level: {
            type: 'string',
            enum: LEVEL_IDS,
            description: 'The visitor\'s certification level: open_water, advanced, rescue or divemaster.',
          },
          solo: {
            type: 'boolean',
            description: 'True when the visitor wants a solo diver: only posts with the solo badge are returned. Leave it out otherwise.',
          },
          ageGroup: {
            type: 'string',
            enum: AGE_GROUP_IDS,
            description: 'The visitor\'s age group: 20s, 30s, 40s, 50s+, or any for no preference.',
          },
          pace: {
            type: 'string',
            enum: PACE_IDS,
            description: 'The dive pace the visitor wants: relaxed (photo), balanced, drift (deep), or any for no preference.',
          },
          maxDepthM: {
            type: 'number',
            minimum: 5,
            maximum: 40,
            description: 'The deepest the visitor plans to dive, in metres.',
          },
        },
      },
      execute: SiteActions.findBuddies,
    };
  }

  /**
   * Rank the board through the page object.
   *
   * :param args: The validated query.
   * :return: The matches, or ok false with the site's reason.
   */
  static findBuddies(args) {
    return App.page.findBuddies(args);
  }

  /**
   * Describe the write that posts a buddy request.
   *
   * :return: The action definition.
   */
  static postBuddyAction() {
    return {
      name: 'post_buddy_request',
      description: 'Call it only when the visitor asks. Put their buddy request on the board and return the post with the whole board. The site refuses a date in the past, a note shorter than ten characters, and a depth outside 5 to 40 m. Pass solo, the age group and the pace only when the visitor gave them: they are the badges other divers filter on. The post is kept in this browser only, and the visitor can remove it on the page. Does not contact anyone.',
      effect: 'write',
      inputSchema: {
        type: 'object',
        additionalProperties: false,
        required: ['point', 'date', 'level', 'planDepthM', 'note'],
        properties: {
          point: {
            type: 'string',
            enum: POINT_IDS,
            description: 'The dive point from website_get_buddy_board.',
          },
          date: {
            type: 'string',
            format: 'date',
            description: 'The dive date as YYYY-MM-DD, today or later. Work it out from today in website_get_buddy_board.',
          },
          level: {
            type: 'string',
            enum: LEVEL_IDS,
            description: 'The level the buddy the visitor wants should have at least: open_water, advanced, rescue or divemaster.',
          },
          solo: {
            type: 'boolean',
            description: 'True when the visitor dives solo and wants the solo badge on the post. Leave it out otherwise.',
          },
          ageGroup: {
            type: 'string',
            enum: AGE_GROUP_IDS,
            description: 'The visitor\'s age group: 20s, 30s, 40s, 50s+, or any when they did not say.',
          },
          pace: {
            type: 'string',
            enum: PACE_IDS,
            description: 'The dive pace of the day: relaxed (photo), balanced, drift (deep), or any when they did not say.',
          },
          planDepthM: {
            type: 'number',
            minimum: 5,
            maximum: 40,
            description: 'How deep the visitor plans to dive, in metres.',
          },
          note: {
            type: 'string',
            minLength: 10,
            maxLength: 280,
            description: 'One or two sentences on the day, in the visitor\'s own words.',
          },
          name: {
            type: 'string',
            maxLength: 40,
            description: 'A name or handle to show on the post, only if the visitor gave one.',
          },
        },
      },
      execute: SiteActions.postBuddy,
    };
  }

  /**
   * Post through the page's own board.
   *
   * :param args: The validated post.
   * :return: The post and the board, or ok false with the site's reason.
   */
  static postBuddy(args) {
    return App.page.postRequest(args);
  }

  /**
   * Describe the write that takes the visitor's own post off the board.
   *
   * :return: The action definition.
   */
  static deleteBuddyAction() {
    return {
      name: 'delete_buddy_post',
      description: 'Call it only when the visitor asks. Remove one of the visitor\'s own posts from the board by its id from website_get_buddy_board, and return the whole board. The examples cannot be removed, and the site says so.',
      effect: 'write',
      inputSchema: {
        type: 'object',
        additionalProperties: false,
        required: ['id'],
        properties: {
          id: {
            type: 'string',
            maxLength: 60,
            description: 'The post id from website_get_buddy_board, for one of the visitor\'s own posts.',
          },
        },
      },
      execute: SiteActions.deleteBuddy,
    };
  }

  /**
   * Remove a post through the page's own board.
   *
   * :param args: The validated post id.
   * :return: The board, or ok false with the site's reason.
   */
  static deleteBuddy(args) {
    return App.page.deletePost(args);
  }

  /**
   * Read a briefing through the site's own reference material.
   *
   * :param args: The validated dive type.
   * :return: The briefing, or ok false with the site's reason.
   */
  static briefing(args) {
    return App.page.getBriefing(args.diveType);
  }

  /**
   * Describe the read that returns the practice arena's scores.
   *
   * :return: The action definition.
   */
  static practiceScoresAction() {
    return {
      name: 'get_practice_scores',
      description: 'Read the practice arena\'s scores: the three drills (buddy check, buoyancy, emergency and hand signals), each with its best score and whether it passes 70, the total out of 300, and which drill the page shows. Changes nothing. Call it when the visitor asks how their practice is going, and after a drill, to say what is left to pass. Say the scores are kept in this browser and are a dry-land drill, not a certification.',
      effect: 'read',
      inputSchema: {
        type: 'object',
        properties: {},
        additionalProperties: false,
      },
      execute: SiteActions.practiceScores,
    };
  }

  /**
   * Read the practice scores through the page object.
   *
   * :return: The practice report.
   */
  static practiceScores() {
    return App.page.practiceReport();
  }

  /**
   * Describe the write that opens one practice drill on the page.
   *
   * :return: The action definition.
   */
  static openDrillAction() {
    return {
      name: 'open_practice_drill',
      description: 'Call it only when the visitor asks to practise something. Open one drill of the practice arena on the page and return the drill now showing with the scores. The buddy check drill puts the five BWRAF steps in order, the buoyancy drill runs the depth, ascent rate and 5 m safety stop, the emergency drill asks six signal and emergency questions, and scores shows the badges. The visitor does the drill itself on the page.',
      effect: 'write',
      inputSchema: {
        type: 'object',
        additionalProperties: false,
        required: ['drill'],
        properties: {
          drill: {
            type: 'string',
            enum: DRILL_IDS,
            description: 'The drill to open: bwraf, buoyancy, signals or card.',
          },
        },
      },
      execute: SiteActions.openDrill,
    };
  }

  /**
   * Open a drill through the page's own arena.
   *
   * :param args: The validated drill id.
   * :return: The drill now showing, or ok false with the site's reason.
   */
  static openDrill(args) {
    return App.page.openPractice(args.drill);
  }
}

// The runtime calls the module's registerActions export.
export const registerActions = SiteActions.registerActions;
