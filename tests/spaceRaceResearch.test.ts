import Advance from '@civ-clone/core-science/Advance';
import ApolloProgram from '@civ-clone/base-wonder-apolloprogram/ApolloProgram';
import Plastics from '@civ-clone/base-science-advance-plastics/Plastics';
import Player from '@civ-clone/core-player/Player';
import PlayerResearch from '@civ-clone/core-science/PlayerResearch';
import RuleRegistry from '@civ-clone/core-rule/RuleRegistry';
import SpaceFlight from '@civ-clone/base-science-advance-spaceflight/SpaceFlight';
import Superconductor from '@civ-clone/base-science-advance-superconductor/Superconductor';
import { atLevel, instanceOf, playedBy } from './lib/stubs';
import { expect } from 'chai';
import multiplier from '../Rules/Research/multiplier';
import { researchMultiplier } from '@civ-clone/civ2-science/lib/researchMultiplier';

// OpenCiv2 `src/auto/city.cpp:4297` `city_add_science`: the race is on with the Apollo Program built, and a computer
//  player is behind a person knowing Space Flight whose ship has as much in it as its own.
describe('research in the space race', (): void => {
  const computer = instanceOf(Player),
    person = instanceOf(Player);

  const factor = ({
    level = 2,
    own = [] as (typeof Advance)[],
    theirs = [SpaceFlight] as (typeof Advance)[],
    of: player = computer,
    launched = null as Player | null,
  } = {}): number => {
    const ruleRegistry = new RuleRegistry(),
      researchOf = (who: Player): PlayerResearch =>
        instanceOf(PlayerResearch, {
          completed: (Type: typeof Advance) =>
            (who === computer ? own : theirs).includes(Type),
          player: () => who,
          researching: () => null,
        });

    ruleRegistry.register(
      ...multiplier({
        clientRegistry: playedBy(person),
        gameDifficultyRegistry: atLevel(level),
        playerRegistry: { entries: () => [computer, person] } as any,
        playerResearchRegistry: { getByPlayer: researchOf } as any,
        spaceshipRegistry: {
          getActiveByPlayer: () => null,
          getBy: (key: string, who: Player) =>
            who === launched
              ? [{ launched: () => 100, successful: () => null }]
              : [],
        } as any,
        wonderRegistry: { entries: () => [instanceOf(ApolloProgram)] } as any,
      })
    );

    return researchMultiplier(ruleRegistry, researchOf(player));
  };

  it('is doubled from Prince up for a computer player that is behind', (): void => {
    expect([0, 1, 2, 5].map((level) => factor({ level }))).to.deep.equal([
      1, 1, 2, 2,
    ]);
  });

  it('is doubled until it knows what every kind of part needs', (): void => {
    expect(factor({ own: [SpaceFlight, Plastics] })).equal(2);
    expect(factor({ own: [SpaceFlight, Plastics, Superconductor] })).equal(1);
  });

  it('is not doubled for a person, one not behind, or one whose ship is on its way', (): void => {
    expect(factor({ of: person })).equal(1);
    expect(factor({ theirs: [] })).equal(1);
    expect(factor({ launched: person, theirs: [] })).equal(2);
    expect(factor({ launched: computer })).equal(1);
  });
});
