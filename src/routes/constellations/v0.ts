import { Router } from 'express'
import Joi from 'joi';

import { StationTradingController, ValidationController } from '#src/controllers/index.js'

export default function (
  router: Router,
  stationTradingController: StationTradingController,
  validationController: ValidationController,
) {
  router.get(
    '/constellations',
    validationController.validate({
        query: Joi.object({
            'region-id': Joi.number(),
        })
    }),
    stationTradingController.getConstellations(),
    // stationTradingController.updateConstellations(),
  );
}
