import { Router } from 'express';
import { AuthController } from '#src/controllers/index.js';
import v0 from '#src/routes/tokens/v0.js';

export default function (
  router: Router,
  authController: AuthController
) {
  const v0Router = Router();
  v0(v0Router, authController);
  router.use('/v0', v0Router);
}
