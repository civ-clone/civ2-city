import { Engine } from '@civ-clone/core-engine/Engine';
import { TradeRouteRegistry } from '@civ-clone/core-city/TradeRouteRegistry';
import FoodExhausted from '@civ-clone/core-city-growth/Rules/FoodExhausted';
import TradeGoods from '../../lib/cityGoods';
export declare const getRules: (
  engine?: Engine,
  tradeRouteRegistry?: TradeRouteRegistry,
  tradeGoods?: TradeGoods
) => FoodExhausted[];
export default getRules;
