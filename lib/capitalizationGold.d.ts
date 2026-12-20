import { PlayerGovernmentRegistry } from '@civ-clone/core-government/PlayerGovernmentRegistry';
import { RuleRegistry } from '@civ-clone/core-rule/RuleRegistry';
import City from '@civ-clone/core-city/City';
/**
 * The gold `city` makes each turn building Capitalization: its shields after its units' support and waste, one for one,
 *  as `city/process-yield` pays them; none under Anarchy or in civil disorder.
 */
export declare const capitalizationGoldOf: (
  city: City,
  ruleRegistry?: RuleRegistry,
  playerGovernmentRegistry?: PlayerGovernmentRegistry
) => number;
export default capitalizationGoldOf;
