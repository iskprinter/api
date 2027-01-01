import path from 'node:path';
import fs from 'node:fs/promises';
import url from 'node:url';

import cors from 'cors';
import env from 'env-var';
import
express,
{
  NextFunction,
  Request,
  Response,
  Router,
}
  from 'express';
import { pinoHttp } from 'pino-http';

import startServer from '#src/bin/startServer.js';
import { MongoDatabase } from '#src/databases/index.js';
import loadRoutes from '#src/routes/index.js';
import { HttpError } from '#src/errors/index.js';
import log, { redactionConfig } from '#src/tools/log.js';
import {
  Character,
  Constellation,
  EsiRequest,
  MarketGroup,
  Order,
  RecommendedTrade,
  Region,
  Station,
  System,
  Token,
  Transaction,
  Type
} from '#src/models/index.js';
import {
  AuthService,
  // DataProxy,
  EsiService,
  TradeRecommender
} from '#src/services/index.js';
import {
  AuthController,
  HealthcheckController,
  ProfileController,
  StationTradingController
} from '#src/controllers/index.js';
import { Structure } from '#src/models/index.js';
import { ValidationController } from '#src/controllers/index.js';

async function main(): Promise<void> {

  const database = new MongoDatabase()
  await database.connect();

  const app = express()

  // Enable CORS
  app.use(cors({
    origin: env.get('FRONTEND_URLS')
      .required()
      .asString()
      .split(',')
      .map((s) => s.trim()),
  }));

  // Enable pino logging
  const logger = pinoHttp({
    ...redactionConfig,
  });
  app.use(logger);

  // Enable body parsing
  app.use(express.json());
  app.use(express.urlencoded({ extended: false }));

  // Load Collections
  const charactersCollection = database.getCollection<Character>('characters');
  const constellationsCollection = database.getCollection<Constellation>('constellations');
  const esiRequestCollection = database.getCollection<EsiRequest>('esiRequests');
  const groupsCollection = database.getCollection<MarketGroup>('marketGroups');
  const ordersCollection = database.getCollection<Order>('orders');
  const recommendedTradesCollection = database.getCollection<RecommendedTrade>('recommendedTrades');
  const regionsCollection = database.getCollection<Region>('regions');
  const stationsCollection = database.getCollection<Station>('stations');
  const structuresCollection = database.getCollection<Structure>('structures');
  const systemsCollection = database.getCollection<System>('systems');
  const typesCollection = database.getCollection<Type>('types');
  const tokensCollection = database.getCollection<Token>('tokens');
  const transactionsCollection = database.getCollection<Transaction>('transactions');

  // Create indexes, if necessary
  await Promise.all([
    charactersCollection.createIndex({ character_id: 1 }),
    constellationsCollection.createIndex({ constellation_id: 1 }),
    esiRequestCollection.createIndex({ requestId: 1 }),
    groupsCollection.createIndex({ market_group_id: 1 }),
    ordersCollection.createIndex({ order_id: 1 }),
    recommendedTradesCollection.createIndex({ characterId: 1 }),
    regionsCollection.createIndex({ region_id: 1 }),
    stationsCollection.createIndex({ station_id: 1 }),
    structuresCollection.createIndex({ structure_id: 1 }),
    systemsCollection.createIndex({ system_id: 1 }),
    typesCollection.createIndex({ type_id: 1 }),
    tokensCollection.createIndex({ accessToken: 1 }),
    transactionsCollection.createIndex({ characterId: 1 }),
  ]);

  // Load Services
  const authService = new AuthService(tokensCollection);
  const esiService = new EsiService(esiRequestCollection);
  // const dataProxy = new DataProxy(
  //   esiService,
  //   charactersCollection,
  //   constellationsCollection,
  //   groupsCollection,
  //   ordersCollection,
  //   regionsCollection,
  //   stationsCollection,
  //   structuresCollection,
  //   systemsCollection,
  //   typesCollection,
  // );
  const tradeRecommender = new TradeRecommender(
    recommendedTradesCollection,
    transactionsCollection,
  )

  // Load Controllers
  const authController = new AuthController(authService, tokensCollection);
  const healthcheckController = new HealthcheckController();
  const profileController = new ProfileController(authService, esiService);
  const validationController = new ValidationController();
  const stationTradingController = new StationTradingController(
    authService,
    esiService,
    tradeRecommender,
  );

  app.get('/readyz', healthcheckController.announceHealth());
  app.get('/livez', healthcheckController.announceHealth());

  // Load the application routes
  const apiRouter = Router();
  loadRoutes(
    apiRouter,
    authController,
    profileController,
    validationController,
    stationTradingController,
  );
  app.use('/api', apiRouter);

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  app.use((err: any, req: Request, res: Response, next: NextFunction): void => {
    if (!err) {
      log.info(res);
      return next();
    }

    if (err instanceof HttpError) {
      res.status(err.statusCode).json(err.message);
      log.info(res);
      return;
    }

    log.error('Non-http error received. Returning 500.')
    res.sendStatus(500);
    log.info(res);
    log.error(err);
    return;
  });

  startServer(app);
}

if (process.argv[1] !== undefined) {
  const [importPath, firstArgPath] = await Promise.all([
    fs.realpath(url.fileURLToPath(import.meta.url)),
    fs.realpath(path.resolve(process.argv[1])),
  ]);
  const isMain =
    process.argv[1] !== undefined &&
    importPath === firstArgPath;
  if (isMain) {
    try {
      await main();
    } catch (err) {
      log.error(err);
      process.exit(1);
    }
  }
}
