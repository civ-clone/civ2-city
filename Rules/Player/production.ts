import {
  BUILDS_SPACESHIP_PARTS_RULE,
  PRODUCTION_FUNDING_RULE,
} from '../../RuleIds';
import {
  CIVIL_DISORDER,
  ChooseProductionDependencies,
  chooseProductionState,
} from '../../lib/chooseProductionState';
import { ImprovementId } from '../../lib/chooseProduction';
import {
  PlayerTreasuryRegistry,
  instance as playerTreasuryRegistryInstance,
} from '@civ-clone/core-treasury/PlayerTreasuryRegistry';
import ProductionFunding, {
  Funding,
} from '@civ-clone/base-strategy-ai/Rules/ProductionFunding';
import {
  Turn,
  instance as turnInstance,
} from '@civ-clone/core-turn-based-game/Turn';
import {
  buildsPart,
  fundingOf,
  FundedBuild,
} from '../../lib/computerProduction';
import { partsCost, spaceRace } from '../../lib/spaceRace';
import { power, powerRanks } from '../../lib/capture';
import { Production, UnitSupportProduction } from '../../Yields';
import BuildItem from '@civ-clone/core-city-build/BuildItem';
import { IBuildable as Buildable } from '@civ-clone/core-city-build/Buildable';
import BuildsSpaceshipParts from '@civ-clone/base-strategy-ai/Rules/BuildsSpaceshipParts';
import City from '@civ-clone/core-city/City';
import Effect from '@civ-clone/core-rule/Effect';
import Gold from '@civ-clone/base-city-yield-gold/Gold';
import Nuclear from '@civ-clone/base-unit-nuclear/Nuclear';
import Palace from '@civ-clone/base-city-improvement-palace/Palace';
import Part from '@civ-clone/core-spaceship/Part';
import Player from '@civ-clone/core-player/Player';
import PlayerTreasury from '@civ-clone/core-treasury/PlayerTreasury';
import Unit from '@civ-clone/core-unit/Unit';
import Wonder from '@civ-clone/core-wonder/Wonder';
import Yield from '@civ-clone/core-yield/Yield';
import { cityStatus } from '@civ-clone/base-city-happiness-status/lib/cityStatus';
import { improvementIdOf } from '../City/build-priority';
import isBarbarian from '@civ-clone/base-civilization-barbarian/isBarbarian';
import isHuman from '@civ-clone/civ2-difficulty/isHuman';
import { levelOf } from '@civ-clone/civ2-difficulty/level';
import { wonderGroupOf } from '../../lib/wonderGroups';

export type ComputerProductionDependencies = Required<
  Pick<
    ChooseProductionDependencies,
    | 'cityBuildRegistry'
    | 'cityGrowthRegistry'
    | 'cityRegistry'
    | 'clientRegistry'
    | 'gameDifficultyRegistry'
    | 'pendingEffectRegistry'
    | 'playerRegistry'
    | 'playerResearchRegistry'
    | 'spaceshipRegistry'
    | 'unitRegistry'
    | 'wonderRegistry'
  >
> &
  ChooseProductionDependencies & {
    playerTreasuryRegistry?: PlayerTreasuryRegistry;
    turn?: Turn;
  };

const isA = (Type: unknown, Item: unknown): boolean =>
  Type === Item ||
  Object.prototype.isPrototypeOf.call(Type as object, Item as object);

const total = (
  yields: Yield[],
  Type: abstract new (...args: any[]) => Yield
): number =>
  yields
    .filter((cityYield: Yield): boolean => cityYield instanceof Type)
    .reduce((sum: number, cityYield: Yield) => sum + cityYield.value(), 0);

// Once a turn for each player: what the original works out as the turn starts.
const eachTurn = <T>(
  turn: Turn,
  work: (player: Player) => T
): ((player: Player) => T) => {
  const known = new WeakMap<Player, { turn: number; value: T }>();

  return (player: Player): T => {
    const cached = known.get(player);

    if (cached && cached.turn === turn.value()) {
      return cached.value;
    }

    const value = work(player);

    known.set(player, { turn: turn.value(), value });

    return value;
  };
};

/**
 * How Civilization II's computer players get their builds done (`lib/computerProduction`), for the shared AI to ask: what
 *  they pay into each city's build every turn, and which cities build their ships' parts.
 */
export const getRules = (
  dependencies: ComputerProductionDependencies
): (BuildsSpaceshipParts | ProductionFunding)[] => {
  const {
      cityBuildRegistry,
      cityGrowthRegistry,
      cityRegistry,
      clientRegistry,
      gameDifficultyRegistry,
      pendingEffectRegistry,
      playerRegistry,
      playerResearchRegistry,
      playerTreasuryRegistry = playerTreasuryRegistryInstance,
      spaceshipRegistry,
      turn = turnInstance,
      unitRegistry,
      wonderRegistry,
    } = dependencies,
    race = spaceRace({
      clientRegistry,
      gameDifficultyRegistry,
      playerRegistry,
      playerResearchRegistry,
      spaceshipRegistry,
      wonderRegistry,
    }),
    goldOf = (player: Player): number =>
      playerTreasuryRegistry
        .getByPlayer(player)
        .find((treasury: PlayerTreasury) => treasury.yield() === Gold)
        ?.value() ?? 0,
    advancesOf = (player: Player): number => {
      try {
        return playerResearchRegistry.getByPlayer(player).complete().length;
      } catch (e) {
        return 0;
      }
    },
    // People by power (`civ_update_power_ranks`), strongest first, with the rank of each.
    rankedPeople = eachTurn(turn, (): [Player, number][] => {
      const people = race.people();

      if (people.length === 0) {
        return [];
      }

      const ranks = powerRanks(
        playerRegistry
          .entries()
          .filter((player: Player): boolean => !isBarbarian(player))
          .map((player: Player): [Player, number] => [
            player,
            power(
              advancesOf(player),
              cityRegistry
                .getByPlayer(player)
                .reduce(
                  (size: number, city: City): number =>
                    size + cityGrowthRegistry.getByCity(city).size(),
                  0
                ),
              goldOf(player)
            ),
          ])
      );

      return people
        .map((person: Player): [Player, number] => [
          person,
          ranks.get(person) ?? 0,
        ])
        .sort(([, a], [, b]): number => b - a);
    }),
    wondersOf = (player: Player, group: number | null): number =>
      group === null
        ? 0
        : wonderRegistry
            .getByPlayer(player)
            .filter(
              (wonder: Wonder): boolean =>
                wonderGroupOf(wonder.constructor as typeof Wonder) === group
            ).length,
    itemOf = (city: City): Buildable | null =>
      (cityBuildRegistry.getByCity(city).building()?.item() as unknown as
        | Buildable
        | undefined) ?? null,
    buildOf = (player: Player, item: Buildable): FundedBuild =>
      isA(Wonder, item)
        ? 'wonder'
        : isA(Part, item)
        ? 'part'
        : isA(Palace, item)
        ? 'palace'
        : !isA(Unit, item)
        ? 'improvement'
        : isA(Nuclear, item) &&
          !unitRegistry
            .getByPlayer(player)
            .some((unit: Unit): boolean => unit instanceof Nuclear)
        ? 'first-nuclear'
        : 'unit',
    // `best_shield_surplus`: the shields before support twice over, less the support, as the original adds them up.
    bestSurplus = eachTurn(turn, (player: Player): number =>
      cityRegistry
        .getByPlayer(player)
        .reduce((best: number, city: City): number => {
          const yields = city.yields(),
            net = total(yields, Production),
            support = total(yields, UnitSupportProduction);

          return Math.max(best, (net - support) * 2 + support);
        }, 0)
    ),
    partBuilders = (cities: City[]): number =>
      cities.filter((city: City): boolean => {
        const item = itemOf(city);

        return item !== null && isA(Part, item);
      }).length;

  return [
    new ProductionFunding(
      PRODUCTION_FUNDING_RULE,
      new Effect((city: City, treasury: PlayerTreasury): Funding | null => {
        const player = city.player();

        if (treasury.yield() !== Gold || isHuman(player, clientRegistry)) {
          return null;
        }

        const cityBuild = cityBuildRegistry.getByCity(city),
          item = itemOf(city),
          gold = Math.floor(treasury.value());

        if (item === null || !(cityBuild.remaining() > 0) || gold <= 0) {
          return { shields: 0, cost: 0 };
        }

        const people = rankedPeople(player),
          build = buildOf(player, item),
          group =
            build === 'wonder'
              ? wonderGroupOf(item as unknown as typeof Wonder)
              : null,
          counts =
            build === 'wonder'
              ? people.map(([person]): number => wondersOf(person, group))
              : [];

        return fundingOf({
          build,
          gold,
          progress: cityBuild.progress().value(),
          remaining: cityBuild.remaining(),
          disorder:
            cityStatus(CIVIL_DISORDER, city, pendingEffectRegistry) !== null,
          undefended: unitRegistry.getByTile(city.tile()).length === 0,
          wonders: build === 'wonder' ? wondersOf(player, group) : 0,
          fewestOfPeople: Math.min(99, ...counts),
          mostOfPeople: Math.max(0, ...counts),
          humanShipExists:
            build === 'part' &&
            people.some(([person]): boolean => race.exists(person)),
          behind: build === 'part' && race.behind(player),
          difficulty: levelOf(gameDifficultyRegistry),
          bestHumanRank: people[0]?.[1] ?? 0,
          worstHumanGold:
            people.length > 0 ? goldOf(people[people.length - 1][0]) : 0,
        });
      })
    ),

    new BuildsSpaceshipParts(
      BUILDS_SPACESHIP_PARTS_RULE,
      new Effect((city: City): boolean => {
        const player = city.player();

        if (isHuman(player, clientRegistry)) {
          return false;
        }

        const yields = city.yields(),
          people = race.people(),
          [best] = rankedPeople(player);

        return buildsPart(
          chooseProductionState(city, yields, dependencies),
          {
            builders: partBuilders(
              cityRegistry
                .getByPlayer(player)
                .filter((other: City): boolean => other !== city)
            ),
            humanBuilders: partBuilders(
              people.flatMap((person: Player): City[] =>
                cityRegistry.getByPlayer(person)
              )
            ),
            partsCost: partsCost(race.shipOf(player)),
            bestHumanPartsCost: best ? partsCost(race.shipOf(best[0])) : 0,
            surplus: total(yields, Production),
            bestSurplus: bestSurplus(player),
          },
          cityBuildRegistry
            .getByCity(city)
            .available()
            .map((item: BuildItem): ImprovementId | null =>
              improvementIdOf(item.item() as unknown as Buildable)
            )
            .filter(
              (id: ImprovementId | null): id is ImprovementId =>
                id !== null && id !== ImprovementId.SpaceshipStructural
            )
        );
      })
    ),
  ];
};

export default getRules;
