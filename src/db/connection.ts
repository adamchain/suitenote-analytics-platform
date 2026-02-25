import { MongoClient, type MongoClientOptions } from 'mongodb';

const uri = process.env.MONGODB_URI;
if (!uri) throw new Error('MONGODB_URI is required');

const options: MongoClientOptions = {
  maxPoolSize: 10,
  // Prefer read preference for analytics (read-only usage)
  readPreference: 'secondaryPreferred',
};

let client: MongoClient | null = null;

export async function getDb() {
  if (!client) {
    client = new MongoClient(uri!, options);
    await client.connect();
  }
  const dbName = new URL(uri!).pathname.slice(1) || 'test';
  return client.db(dbName);
}

export async function closeConnection(): Promise<void> {
  if (client) {
    await client.close();
    client = null;
  }
}
