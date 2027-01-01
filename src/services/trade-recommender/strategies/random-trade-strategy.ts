import { RecommendedTrade, Order, Type, MarketSummary } from "#src/models/index.js";
import TradeRecommenderStrategy from "#src/services/trade-recommender/strategies/trade-recommender-strategy.js";
import { BadRequestError } from "#src/errors/index.js";

export default class RandomTradeStrategy implements TradeRecommenderStrategy {

  constructor(
    public marketTypes: Type[],
    public marketOrders: Order[],
  ) { }

  recommendTrade(characterId: number, budget: number, marketSummary: MarketSummary): RecommendedTrade {
    const selectedType = this._getRandomTypeWithinBudget(budget, marketSummary);
    const maxBuyPrice = marketSummary[selectedType.type_id]?.maxBuyPrice || 1;
    const buyVolume = Math.floor(budget / maxBuyPrice);
    const recommendedTrade = {
      action: {
        buyVolume,
        buyPrice: maxBuyPrice,
      },
      characterId,
      dateCreated: Date.now(),
      recommendedTradeId: 'placeholder',
      state: {
        budget,
        buyVolume: marketSummary[selectedType.type_id]?.buyVolume || 0,
        maxBuyPrice,
        minSellPrice: marketSummary[selectedType.type_id]?.minSellPrice || Infinity,
        sellVolume: marketSummary[selectedType.type_id]?.sellVolume || 0,
      },
      status: 'Complete',
      tradeId: crypto.randomUUID(),
      typeId: selectedType.type_id,
      typeName: String(this.marketTypes.find((t) => t.type_id === selectedType.type_id)?.name),
    };
    return recommendedTrade;
  }

  _getRandomTypeWithinBudget(budget: number, marketSummary: MarketSummary) {
    if (budget <= 1) {
      throw new BadRequestError("Your character's budget is less than 1");
    }

    const typeIsWithinBudget = (budget: number, type: Type): boolean => {
      const maxBuyPrice = marketSummary[type.type_id]?.maxBuyPrice || 1;
      const buyVolume = Math.floor(budget / maxBuyPrice);
      return buyVolume > 0;
    }

    let selectedType: Type;
    do {
      selectedType = this.marketTypes[Math.floor(Math.random() * this.marketTypes.length)];
    } while (!typeIsWithinBudget(budget, selectedType));
    return selectedType;
  }

}
