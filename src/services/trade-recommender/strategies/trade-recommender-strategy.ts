import { MarketSummary, RecommendedTrade } from "#src/models/index.js";
import Trade from "#src/models/trade.js";

export default interface TradeRecommenderStrategy {
  recommendTrade(characterId: number, budget: number, marketSummary: MarketSummary, priorTrades: Trade[]): RecommendedTrade;
}
