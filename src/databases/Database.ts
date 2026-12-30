import Collection from '#src/databases/Collection.js';

export default interface Database {
  connect(): Promise<Database>;
  getCollection<T extends object>(collectionName: string): Collection<T>;
}
