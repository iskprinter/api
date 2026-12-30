import { Router } from 'express'
import Joi from 'joi';

import {
  AuthController,
  ValidationController,
} from '#src/controllers/index.js'

export default function (
  router: Router,
  authController: AuthController
) {
  const validator = new ValidationController();
  router.delete(
    '/tokens',
    validator.validate({
      headers: Joi.object({
        authorization: Joi.string().required(),
      })
    }),
    authController.deleteTokens()
  );
  router.post(
    '/tokens',
    validator.validate({
      body: Joi.object({
        proofType: Joi.string().required(),
        proof: Joi.string().required(),
      })
    }),
    authController.createTokens()
  );
}
