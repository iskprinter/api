import { Router } from 'express';
import {
  AuthController,
  ProfileController,
  StationTradingController,
  ValidationController,
} from '#src/controllers/index.js';
import v0 from '#src/routes/characters/v0.js';

export default function (
  router: Router,
  authController: AuthController,
  profileController: ProfileController,
  stationTradingController: StationTradingController,
  validationController: ValidationController,
) {
  const v0Router = Router();
  v0(v0Router, authController, profileController, stationTradingController, validationController);
  router.use('/v0', v0Router);
}
