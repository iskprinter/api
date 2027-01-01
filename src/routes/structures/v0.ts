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
    '/structures',
    authController.validateAuth(),
    validationController.validate({
      query: Joi.object({
        // 'constellation-id': Joi.number(),
        // 'region-id': Joi.number(),
        'system-id': Joi.number().required(),
      })
        // .oxor('constellation-id, region-id', 'system-id')
    }),
    stationTradingController.getStructures(),
    // stationTradingController.updateStructures(),
  );
  router.get(
    '/structures/:structureId',
    validationController.validate({
      params: Joi.object({
        'structureId': Joi.number().required(),
      }),
    }),
    authController.validateAuth(),
    stationTradingController.getStructure(),
    // stationTradingController.updateStructures(),
  );
}
