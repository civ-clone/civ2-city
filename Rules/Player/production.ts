import { PRODUCTION_FUNDING_RULE } from '../../RuleIds';
import {
  CIVIL_DISORDER,
  ChooseProductionDependencies,
} from '../../lib/chooseProductionState';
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
import { FundedBuild, fundingOf } from '../../lib/computerProduction';
import { isCapitalization } from '@civ-clone/base-city-improvement-capitalization/lib/capitalizationRules';
import { spaceRace } from '../../lib/spaceRace';
import { power, powerRanks } from '../../lib/capture';
import { IBuildable as Buildable } from '@civ-clone/core-city-build/Buildable';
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
import { cityStatus } from '@civ-clone/base-city-happiness-status/lib/cityStatus';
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
> & {
  /** The players the original has none of, who buy as the shared AI does and have no power rank. None by default. */
  isCityState?: (player: Player) => boolean;
  playerTreasuryRegistry?: PlayerTreasuryRegistry;
  turn?: Turn;
};

const isA = (Type: unknown, Item: unknown): boolean =>
  Type === Item ||
  Object.prototype.isPrototypeOf.call(Type as object, Item as object);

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

/** What Civilization II's computer players pay into their cities' builds (`lib/computerProduction`), for the shared AI. */
export const getRules = (
  dependencies: ComputerProductionDependencies
): ProductionFunding[] => {
  const {
      cityBuildRegistry,
      cityGrowthRegistry,
      cityRegistry,
      clientRegistry,
      gameDifficultyRegistry,
      isCityState = () => false,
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
    // A person who has lost everything may still be among the players: the original has nobody there.
    people = (): Player[] =>
      race
        .people()
        .filter(
          (person: Player): boolean =>
            cityRegistry.getByPlayer(person).length > 0 ||
            unitRegistry.getByPlayer(person).length > 0
        ),
    // People by power (`civ_update_power_ranks`), strongest first, with the rank of each.
    rankedPeople = eachTurn(turn, (): [Player, number][] => {
      const living = people();

      if (living.length === 0) {
        return [];
      }

      const ranks = powerRanks(
        playerRegistry
          .entries()
          .filter(
            (player: Player): boolean =>
              !isBarbarian(player) && !isCityState(player)
          )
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

      return living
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
        : 'unit';

  return [
    new ProductionFunding(
      PRODUCTION_FUNDING_RULE,
      new Effect((city: City, treasury: PlayerTreasury): Funding | null => {
        const player = city.player();

        if (
          treasury.yield() !== Gold ||
          isHuman(player, clientRegistry) ||
          isCityState(player)
        ) {
          return null;
        }

        const cityBuild = cityBuildRegistry.getByCity(city),
          item = itemOf(city),
          gold = Math.floor(treasury.value());

        // What's in Capitalization's box becomes gold as it is.
        if (item === null || isCapitalization(item)) {
          return { shields: 0, cost: 0 };
        }

        const ranked = rankedPeople(player),
          build = buildOf(player, item),
          group =
            build === 'wonder'
              ? wonderGroupOf(item as unknown as typeof Wonder)
              : null,
          counts =
            build === 'wonder'
              ? ranked.map(([person]): number => wondersOf(person, group))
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
            ranked.some(([person]): boolean => race.exists(person)),
          behind: build === 'part' && race.behind(player),
          difficulty: levelOf(gameDifficultyRegistry),
          bestHumanRank: ranked[0]?.[1] ?? 0,
          worstHumanGold:
            ranked.length > 0 ? goldOf(ranked[ranked.length - 1][0]) : 0,
        });
      })
    ),
  ];
};

export default getRules;
