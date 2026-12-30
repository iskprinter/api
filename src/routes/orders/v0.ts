// import { Router } from 'express'
// import Joi from 'joi';

// import { AuthController, StationTradingController, ValidationController } from '#src/controllers/index'

// export default function (
//   router: Router,
//   authController: AuthController,
//   stationTradingController: StationTradingController,
//   validationController: ValidationController,
// ) {
//   router.get(
//     '/orders',
//     authController.validateAuth(),
//     validationController.validate({
//       query: Joi.object({
//         'order-type': Joi.allow('all', 'buy', 'sell').required(),
//         'region-id': Joi.number().required(),
//         'structure-id': Joi.number(),
//       })
//     }),
//     stationTradingController.getOrders(),
//     stationTradingController.updateOrders(),
//   );
// }
