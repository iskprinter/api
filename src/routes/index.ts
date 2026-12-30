import { Router } from 'express';

import {
  AuthController,
  ProfileController,
  StationTradingController,
} from '#src/controllers/index.js';
import { ValidationController } from '#src/controllers/index.js';
import loadCharacterRoutes from '#src/routes/characters/index.js';
import loadConstellationRoutes from '#src/routes/constellations/index.js';
import loadRecommendedTradesRoutes from '#src/routes/recommended-trades/index.js';
import loadRegionRoutes from '#src/routes/regions/index.js';
import loadStationRoutes from '#src/routes/stations/index.js';
import loadStructureRoutes from '#src/routes/structures/index.js';
import loadSystemRoutes from '#src/routes/systems/index.js';
import loadTokenRoutes from '#src/routes/tokens/index.js';

export default function (
  router: Router,
  authController: AuthController,
  profileController: ProfileController,
  validationController: ValidationController,
  stationTradingController: StationTradingController,
) {
  loadCharacterRoutes(router, authController, profileController, stationTradingController, validationController);
  loadConstellationRoutes(router, stationTradingController, validationController);
  loadRecommendedTradesRoutes(router, authController, stationTradingController, validationController);
  // loadOrderRoutes(router, authController, stationTradingController, validationController);
  loadRegionRoutes(router, stationTradingController, validationController);
  loadStationRoutes(router, stationTradingController, validationController);
  loadStructureRoutes(router, authController, stationTradingController, validationController);
  loadSystemRoutes(router, stationTradingController, validationController);
  loadTokenRoutes(router, authController);
}
