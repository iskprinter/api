import { Router } from 'express'
import Joi from 'joi';

import { AuthController, StationTradingController, ValidationController } from '#src/controllers/index.js'

export default function (
  router: Router,
  authController: AuthController,
  stationTradingController: StationTradingController,
  validationController: ValidationController,
) {
  router.get(
    '/recommended-trades',
    authController.validateAuth(),
    stationTradingController.getRecommendedTrades(),
  );
  router.get(
    '/recommended-trades/:recommendedTradeId',
    validationController.validate({
      params: Joi.object({
        recommendedTradeId: Joi.string().required(),
      }),
    }),
    authController.validateAuth(),
    stationTradingController.getRecommendedTrade(),
  );
  router.post(
    '/recommended-trades',
    validationController.validate({
      body: Joi.object({
        stationId: Joi.number(),
        structureId: Joi.number(),
      })
        .xor('stationId', 'structureId')
    }),
    authController.validateAuth(),
    stationTradingController.createRecommendedTrade(),
  );
}
