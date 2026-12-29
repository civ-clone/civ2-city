import { expect } from 'chai';
import scienceRate from '../lib/scienceRate';

// OpenCiv2 `civ_turn` (`src/auto/civ.cpp` 3290-3315), richardpenman/civ2@49f26ec.
describe('the science rate computer players set', (): void => {
  const rate = (
    state: { luxuries?: number; gold?: number; scienceBias?: number },
    needsExpansion = true
  ): number =>
    scienceRate(
      { luxuries: 0, gold: 0, scienceBias: 0, turn: 50, ...state },
      needsExpansion
    );

  it('should be half of what the luxuries leave, and the leader’s lean', (): void => {
    expect(rate({})).equal(5);
    expect(rate({ luxuries: 1 })).equal(4);
    expect(rate({ luxuries: 4, scienceBias: 1 })).equal(4);
    expect(rate({ scienceBias: -1 })).equal(4);
  });

  it('should be more with gold to spare, and all with over 8000', (): void => {
    expect(rate({ gold: 150 })).equal(5);
    expect(rate({ gold: 151 })).equal(6);
    expect(rate({ gold: 2001 })).equal(7);
    expect(rate({ gold: 8001, luxuries: 2, scienceBias: -1 })).equal(8);
  });

  it('should be a step more with no land left to fill, up to 7', (): void => {
    expect(rate({}, false)).equal(6);
    expect(rate({ gold: 2001 }, false)).equal(7);
  });
});
