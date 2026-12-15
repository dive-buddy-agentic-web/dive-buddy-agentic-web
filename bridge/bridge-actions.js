// The actions this site shares with other agent sites, through its action bridge.
// The build names this file in bridge/agent-manifest.json. When another site's assistant
// calls this site's network, the bridge loads this file in a hidden frame on this site's
// origin, which has no page.
//
// These are the three reads that answer from the site's reference material alone: the
// dive planner's sums, the weight estimate and the briefing. None of them reads anything
// a visitor did on the page, and everything they return is already on the public page, so
// any agent site may call them. The page's own actions keep their names and inputs, so
// the network's instructions fit both.
import { estimateWeight, planFromArgs } from '../js/dive-model.js';
import { briefingFor } from '../js/reference.js';

/**
 * Shares this site's dive planning, weight estimate and briefing with other agent sites.
 */
class BridgeActions {
  /**
   * Register the shared reads.
   *
   * :param actions: The runtime registry facade with a register(definition) method.
   */
  static registerActions(actions) {
    actions.register(BridgeActions.planAction());
    actions.register(BridgeActions.weightAction());
    actions.register(BridgeActions.briefingAction());
  }

  /**
   * Describe the shared dive-plan check.
   *
   * :return: The action definition.
   */
  static planAction() {
    return {
      name: 'compute_dive_plan',
      description: 'Check one dive against the printed no-decompression limits and return the plan: the table limit at that depth, the residual nitrogen a first dive leaves, the bottom time left, the ascent with its 5 m safety stop, the total runtime, the air estimate and every warning. Changes nothing. Call it for any "is this dive safe" or "how long can I stay" question. This site is a planning aid, not the visitor\'s dive computer.',
      effect: 'read',
      availability: 'bridge',
      callerOrigins: ['*'],
      inputSchema: {
        type: 'object',
        additionalProperties: false,
        required: ['depthM', 'bottomMin'],
        properties: {
          depthM: { type: 'number', minimum: 5, maximum: 40, description: 'Depth of the dive in metres, from the visitor.' },
          bottomMin: { type: 'integer', minimum: 1, maximum: 200, description: 'Bottom time in minutes, from the visitor.' },
          previousDepthM: { type: 'number', minimum: 5, maximum: 40, description: 'Depth of the dive earlier today in metres, only for a repetitive dive. Give this, previousBottomMin and surfaceIntervalMin together, or none.' },
          previousBottomMin: { type: 'integer', minimum: 1, maximum: 200, description: 'Bottom time of the dive earlier today in minutes.' },
          surfaceIntervalMin: { type: 'integer', minimum: 10, maximum: 1440, description: 'Minutes spent on the surface between the two dives.' },
        },
      },
      execute: BridgeActions.plan,
    };
  }

  /**
   * Check a dive with the site's own planner.
   *
   * :param args: The validated plan arguments.
   * :return: The plan, or ok false with the site's reason.
   */
  static plan(args) {
    return planFromArgs(args);
  }

  /**
   * Describe the shared weight estimate.
   *
   * :return: The action definition.
   */
  static weightAction() {
    return {
      name: 'estimate_weight',
      description: 'Estimate the lead a diver needs, in kilograms and pounds, from body weight, exposure suit, water, tank and experience, with the breakdown and the buoyancy-check notes. Changes nothing. It is a starting point, not the answer for the water: say so.',
      effect: 'read',
      availability: 'bridge',
      callerOrigins: ['*'],
      inputSchema: {
        type: 'object',
        additionalProperties: false,
        required: ['bodyWeightKg', 'suit', 'water', 'tank'],
        properties: {
          bodyWeightKg: { type: 'number', minimum: 30, maximum: 200, description: 'The diver\'s body weight in kilograms, from the visitor. Divide pounds by 2.2.' },
          suit: { type: 'string', enum: ['swimsuit', 'shorty3', 'full3', 'full5', 'full7', 'drysuit'], description: 'The exposure suit: swimsuit, shorty3, full3, full5, full7 or drysuit.' },
          water: { type: 'string', enum: ['salt', 'fresh'], description: 'Salt water or fresh water.' },
          tank: { type: 'string', enum: ['aluminium', 'steel'], description: 'Aluminium or steel cylinder.' },
          experience: { type: 'string', enum: ['new', 'steady', 'experienced'], description: 'How settled the diver\'s trim is. Omit it when the visitor has not said.' },
        },
      },
      execute: BridgeActions.weight,
    };
  }

  /**
   * Estimate weight with the site's own table.
   *
   * :param args: The validated arguments.
   * :return: The estimate, or ok false with the site's reason.
   */
  static weight(args) {
    return estimateWeight(args);
  }

  /**
   * Describe the shared briefing read.
   *
   * :return: The action definition.
   */
  static briefingAction() {
    return {
      name: 'get_briefing',
      description: 'Read the briefing for one kind of dive: what can go wrong on it, what the plan must cover, the signal to agree, how much current to expect, the 14 hand signals and the emergency swimming ascent steps. Changes nothing. It knows the kind of dive, not today\'s sea, tide or visibility, and must say so.',
      effect: 'read',
      availability: 'bridge',
      callerOrigins: ['*'],
      inputSchema: {
        type: 'object',
        additionalProperties: false,
        required: ['diveType'],
        properties: {
          diveType: { type: 'string', enum: ['shore_reef', 'boat_reef', 'wreck', 'drift', 'night', 'deep'], description: 'The kind of dive: shore_reef, boat_reef, wreck, drift, night or deep.' },
        },
      },
      execute: BridgeActions.briefing,
    };
  }

  /**
   * Read a briefing from the site's reference material.
   *
   * :param args: The validated dive type.
   * :return: The briefing, or ok false with the site's reason.
   */
  static briefing(args) {
    return briefingFor(args.diveType);
  }
}

// The bridge calls the module's registerActions export.
export const registerActions = BridgeActions.registerActions;
