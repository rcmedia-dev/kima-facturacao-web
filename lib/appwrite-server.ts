import { Client, Databases, Storage, TablesDB, Teams, Users } from 'node-appwrite';

/**
 * Cliente Appwrite server-side (API routes / server components).
 * Usa a API key, por isso nunca deve ser importado em código client-side.
 */
const endpoint =
  process.env.NEXT_PUBLIC_APPWRITE_ENDPOINT ?? 'https://fra.cloud.appwrite.io/v1';
const projectId = process.env.NEXT_PUBLIC_APPWRITE_PROJECT_ID ?? '';
const apiKey = process.env.APPWRITE_API_KEY ?? '';

export const hasAppwriteServerCredentials = Boolean(projectId && apiKey);

export const appwriteServerClient = new Client()
  .setEndpoint(endpoint)
  .setProject(projectId);

if (apiKey) {
  appwriteServerClient.setKey(apiKey);
}

export const serverDatabases = new Databases(appwriteServerClient);
export const serverTables = new TablesDB(appwriteServerClient);
export const serverStorage = new Storage(appwriteServerClient);
export const serverUsers = new Users(appwriteServerClient);
export const serverTeams = new Teams(appwriteServerClient);

export const APPWRITE_SERVER_DATABASE_ID =
  process.env.NEXT_PUBLIC_APPWRITE_DATABASE_ID ?? '';
