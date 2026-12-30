import { Router } from 'express'
import Joi from 'joi';

import {
  AuthController,
  ProfileController,
  StationTradingController,
  ValidationController
} from '#src/controllers/index.js'

export default function (
  router: Router,
  authController: AuthController,
  profileController: ProfileController,
  stationTradingController: StationTradingController,
  validationController: ValidationController,
) {
  router.get(
    '/characters',
    authController.validateAuth(),
    stationTradingController.getCharacters(),
  );
  router.get(
    '/characters/:characterId/orders',
    validationController.validate({
      params: Joi.object({
        characterId: Joi.number().required(),
      }),
    }),
    authController.validateAuth(),
    stationTradingController.getCharactersOrders(),
  );
  router.get(
    '/characters/:characterId/portrait',
    validationController.validate({
      params: Joi.object({
        characterId: Joi.number().required(),
      }),
    }),
    profileController.getCharacterPortrait(),
  );
  router.get(
    '/characters/:characterId/trades',
    validationController.validate({
      params: Joi.object({
        characterId: Joi.number().required(),
      }),
    }),
    authController.validateAuth(),
    stationTradingController.getCharactersTrades(),
  );
}
