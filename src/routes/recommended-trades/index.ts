import { Router } from 'express';
import { AuthController, StationTradingController, ValidationController } from '#src/controllers/index.js';
import v0 from '#src/routes/recommended-trades/v0.js';

export default function (
  router: Router,
  authController: AuthController,
  stationTradingController: StationTradingController,
  validationController: ValidationController,
) {
  const v0Router = Router();
  v0(v0Router, authController, stationTradingController, validationController);
  router.use('/v0', v0Router);
}
