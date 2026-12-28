import {
  CityGoodsInput,
  demandScores,
  pickGoods,
  supplyScores,
} from '../lib/tradeGoods';
import { expect } from 'chai';
import { readFileSync } from 'fs';
import { resolve } from 'path';

type Row = Omit<CityGoodsInput, 'has' | 'knows'> & {
  has: string[];
  knows: string[];
  supply: number[];
  demand: number[];
  supplies: number[];
  demands: number[];
};

// Made by compiling OpenCiv2's `city_commodity_supply_scores`, `city_commodity_demand_scores` and `city_commodity_pick`
//  (`src/auto/city.cpp`, richardpenman/civ2@49f26ec) and giving them random cities. Only numbers are kept here. 20,000
//  more gave the same when this was written.
const rows: Row[] = JSON.parse(
    readFileSync(resolve(__dirname, 'fixtures/tradeGoods.json'), 'utf8')
  ),
  allOf = (names: string[]): any =>
    Object.fromEntries(names.map((name: string) => [name, true])),
  inputOf = (row: Row): CityGoodsInput => ({
    ...row,
    has: allOf(row.has),
    knows: allOf(row.knows),
  });

describe('tradeGoods', (): void => {
  it("gives the original's scores", (): void => {
    expect(rows.length).equal(60);

    rows.forEach((row: Row): void => {
      const input = inputOf(row),
        supply = supplyScores(input);

      expect(supply.map((score) => score + 0)).eql(row.supply);
      expect(demandScores(input, supply).map((score) => score + 0)).eql(
        row.demand
      );
    });
  });

  it('picks the goods the original picks', (): void => {
    rows.forEach((row: Row): void => {
      expect(pickGoods(inputOf(row))).eql({
        supplies: row.supplies,
        demands: row.demands,
      });
    });
  });

  it('gives three of each, never the same one twice', (): void => {
    rows.forEach((row: Row): void => {
      const { supplies, demands } = pickGoods(inputOf(row));

      expect(supplies.length).equal(3);
      expect(demands.length).equal(3);
      expect(new Set([...supplies]).size).equal(3);
    });
  });
});
