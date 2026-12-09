import CapitalLink from '../lib/capitalLink';
import CityImprovement from '@civ-clone/core-city-improvement/CityImprovement';
import CityImprovementDestroyed from '@civ-clone/core-city-improvement/Rules/Destroyed';
import Courthouse from '@civ-clone/base-city-improvement-courthouse/Courthouse';
import Palace from '@civ-clone/base-city-improvement-palace/Palace';
import corruption from '../Rules/City/corruption';
import { expect } from 'chai';
import { instanceOf } from './lib/stubs';

// A Palace sold or sabotaged moves the capital, so the capitals cached for the turn are worked out again
//  (civ-clone/web-renderer#460), as for one built, captured or destroyed with its city.
describe('capital-link: a Palace destroyed', (): void => {
  const invalidated = (Type: typeof CityImprovement): number => {
    let count = 0;

    const capitalLink = instanceOf(CapitalLink, {
        invalidateCapitals: () => count++,
      }),
      [rule] = corruption({ capitalLink }).filter(
        (rule): rule is CityImprovementDestroyed =>
          rule instanceof CityImprovementDestroyed
      );

    const improvement = instanceOf(Type);

    // As the rule registry does: the effect runs when the criteria pass.
    if (rule.validate(improvement)) {
      rule.process(improvement);
    }

    return count;
  };

  it('works out the capitals again when a Palace is destroyed', (): void => {
    expect(invalidated(Palace)).equal(1);
  });

  it('leaves them when anything else is', (): void => {
    expect(invalidated(Courthouse)).equal(0);
  });
});
