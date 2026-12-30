import { Router } from 'express'
import Joi from 'joi';

import { StationTradingController, ValidationController } from '#src/controllers/index.js'

export default function (
  router: Router,
  stationTradingController: StationTradingController,
  validationController: ValidationController,
) {
  router.get(
    '/systems',
    validationController.validate({
      query: Joi.object({
        // 'constellation-id': Joi.number(),
        'region-id': Joi.number().required(),
      })
        // .oxor('constellation-id', 'region-id')
    }),
    stationTradingController.getSystems(),
    // stationTradingController.updateSystems(),
  );
}
