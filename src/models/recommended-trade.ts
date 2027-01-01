interface RecommendedTrade {
  action?: {
    buyVolume: number;
    buyPrice: number;
  };
  characterId: number;
  state?: {
    budget: number;
    buyVolume: number;
    maxBuyPrice?: number;
    minSellPrice?: number;
    sellVolume: number;
  };
  nextState?: {
    budget: number;
    buyVolume: number;
    maxBuyPrice?: number;
    minSellPrice?: number;
    sellVolume: number;
  };
  recommendedTradeId: string;
  reward?: number;
  status: string;
  dateCreated: number;
  typeId?: number;
  typeName?: string;
}

const RecommendedTrade = {
  getProfit(trade: RecommendedTrade): number {
    if (!trade.action || !trade.state) {
      return 0;
    }
    return trade.action?.buyVolume * (
      (trade.state.minSellPrice || Infinity)
      - (trade.state.maxBuyPrice || 0)
    );
  }
}

export default RecommendedTrade;
