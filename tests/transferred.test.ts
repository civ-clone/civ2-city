import CapitalLink from '../lib/capitalLink';
import City from '@civ-clone/core-city/City';
import CityBuild from '@civ-clone/core-city-build/CityBuild';
import PendingEffectRegistry from '@civ-clone/core-pending-effect/PendingEffectRegistry';
import Player from '@civ-clone/core-player/Player';
import RuleRegistry from '@civ-clone/core-rule/RuleRegistry';
import { Trade } from '../Yields';
import Transferred from '@civ-clone/core-city/Rules/Transferred';
import { autoModeOf, setAutoMode } from '../lib/autoMode';
import { storeBaseTrade, storedBaseTrade } from '../lib/baseTrade';
import autoBuild from '../Rules/City/auto-build';
import corruption from '../Rules/City/corruption';
import { expect } from 'chai';
import tradeRoutes from '../Rules/City/trade-routes';
import { instanceOf } from './lib/stubs';

// A city handed over as it stands, by a civil war or on a deal (`City#transfer`): no `Captured` rule runs.
describe('city:transferred', (): void => {
  it('works out the capitals and links again', (): void => {
    const rules = new RuleRegistry();

    let count = 0;

    rules.register(
      ...corruption({
        capitalLink: instanceOf(CapitalLink, {
          invalidateCapitals: () => count++,
        }),
      }).filter((rule) => rule instanceof Transferred)
    );
    rules.process(
      Transferred,
      instanceOf(City, {}),
      new Player(rules),
      new Player(rules)
    );

    expect(count).equal(1);
  });

  it('forgets its Auto mode, which was its last owner’s', (): void => {
    const rules = new RuleRegistry(),
      pendingEffectRegistry = new PendingEffectRegistry(),
      city = instanceOf(City, { id: () => 'city', yields: () => [] }),
      cityBuild = new CityBuild(city, undefined, rules);

    setAutoMode(cityBuild, 'units', rules, pendingEffectRegistry);
    rules.register(
      ...autoBuild({ pendingEffectRegistry, ruleRegistry: rules }).filter(
        (rule) => rule instanceof Transferred
      )
    );
    expect(autoModeOf(cityBuild, pendingEffectRegistry)).equal('units');

    rules.process(Transferred, city, new Player(rules), new Player(rules));
    expect(autoModeOf(cityBuild, pendingEffectRegistry)).equal('any');
  });

  it('keeps its base trade again, under its new owner', (): void => {
    const rules = new RuleRegistry(),
      pendingEffectRegistry = new PendingEffectRegistry(),
      trade = [new Trade(3)],
      city = instanceOf(City, { id: () => 'city', yields: () => trade });

    storeBaseTrade(city, { pendingEffectRegistry });
    rules.register(
      ...tradeRoutes({
        capitalLink: instanceOf(CapitalLink, {}),
        pendingEffectRegistry,
      } as any).filter((rule) => rule instanceof Transferred)
    );
    expect(storedBaseTrade(city, { pendingEffectRegistry })).equal(3);

    trade[0] = new Trade(5);
    rules.process(Transferred, city, new Player(rules), new Player(rules));
    expect(storedBaseTrade(city, { pendingEffectRegistry })).equal(5);
  });
});
