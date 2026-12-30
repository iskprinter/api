import env from 'env-var';
import { Db, MongoClient } from 'mongodb';

import Collection from '#src/databases/Collection.js';
import Database from "#src/databases/Database.js";
import log from '#src/tools/log.js';
import MongoCollection from '#src/databases/MongoCollection.js';

export default class MongoDatabase implements Database {
  static DB_NAME = 'iskprinter';
  db: Db | undefined;

  async connect(): Promise<Database> {
    const dbUrl = env.get('DB_URL').required().asUrlString();
    const dbClient = new MongoClient(dbUrl);
    log.info(`Connecting to MongoDB at URL ${dbUrl}...`);
    await dbClient.connect();
    log.info('Successfully connected to MongoDB.');
    this.db = dbClient.db(MongoDatabase.DB_NAME);
    return this;
  }

  getCollection<T extends object>(collectionName: string): Collection<T> {
    if (this.db === undefined) {
      throw new Error('The database has not yet been connected.');
    }
    return new MongoCollection<T>(this.db.collection(collectionName));
  }
}
