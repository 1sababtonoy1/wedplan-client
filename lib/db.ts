import { MongoClient } from "mongodb"

const uri = process.env.BETTER_AUTH_DB_URI as string

const globalForMongo = globalThis as unknown as {
  mongoClient?: MongoClient
}

export async function getDb() {
  if (!uri) {
    throw new Error("BETTER_AUTH_DB_URI is not configured.")
  }

  if (!globalForMongo.mongoClient) {
    globalForMongo.mongoClient = new MongoClient(uri)
    await globalForMongo.mongoClient.connect()
  }

  return globalForMongo.mongoClient.db("wedplandb")
}
