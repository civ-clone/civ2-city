import Airport from '@civ-clone/base-city-improvement-airport/Airport';
import CapitalLink from '../lib/capitalLink';
import CityImprovement from '@civ-clone/core-city-improvement/CityImprovement';
import CityImprovementDestroyed from '@civ-clone/core-city-improvement/Rules/Destroyed';
import Palace from '@civ-clone/base-city-improvement-palace/Palace';
import RuleRegistry from '@civ-clone/core-rule/RuleRegistry';
import corruption from '../Rules/City/corruption';
import { expect } from 'chai';
import { instanceOf } from './lib/stubs';

// An improvement destroyed (sold or sabotaged) works the turn's capitals and links out again
//  (civ-clone/web-renderer#460), as one built does: a Palace moves the capital, and an Airport links a city by air.
describe('capital-link: an improvement destroyed', (): void => {
  [Palace, Airport].forEach((Type: typeof CityImprovement): void => {
    it(`works out the capitals and links again when a ${Type.name} is destroyed`, (): void => {
      const ruleRegistry = new RuleRegistry();

      let count = 0;

      ruleRegistry.register(
        ...corruption({
          capitalLink: instanceOf(CapitalLink, {
            invalidateCapitals: () => count++,
          }),
        }).filter((rule) => rule instanceof CityImprovementDestroyed)
      );

      // Destroyed as a sale or sabotage does: through `destroy()`, which processes `Destroyed` once.
      const improvement = instanceOf(Type, {
        _destroyed: false,
        _ruleRegistry: ruleRegistry,
      });

      improvement.destroy();
      improvement.destroy();

      expect(count).equal(1);
    });
  });
});
