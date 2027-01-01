import { Router } from 'express';
import { StationTradingController, ValidationController } from '#src/controllers/index.js';
import v0 from '#src/routes/constellations/v0.js';

export default function (
  router: Router,
  stationTradingController: StationTradingController,
  validationController: ValidationController,
) {
  const v0Router = Router();
  v0(v0Router, stationTradingController, validationController);
  router.use('/v0', v0Router);
}
