import { Router } from 'express'
import Joi from 'joi';

import { StationTradingController, ValidationController } from '#src/controllers/index.js'

export default function (
  router: Router,
  stationTradingController: StationTradingController,
  validationController: ValidationController,
) {
  router.get(
    '/regions',
    validationController.validate({
      query: Joi.object({
        'system-id': Joi.number(),
      }),
    }),
    stationTradingController.getRegions(),
  );
}
