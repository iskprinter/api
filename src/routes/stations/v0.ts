import { Router } from 'express'
import Joi from 'joi';

import { StationTradingController, ValidationController } from '#src/controllers/index.js'

export default function (
  router: Router,
  stationTradingController: StationTradingController,
  validationController: ValidationController,
) {
  router.get(
    '/stations',
    validationController.validate({
      query: Joi.object({
        // 'constellation-id': Joi.number(),
        // 'region-id': Joi.number(),
        'system-id': Joi.number().required(),
      })
        // .oxor('constellation-id, region-id', 'system-id')
    }),
    stationTradingController.getStations(),
    // stationTradingController.updateStations()
  );
  router.get(
    '/stations/:stationId',
    validationController.validate({
      params: Joi.object({
        stationId: Joi.number().required(),
      }),
    }),
    stationTradingController.getStation(),
    // stationTradingController.updateStations()
  );
}
