import {
  Account,
  Avatars,
  Client,
  Databases,
  Functions,
  Locale,
  Storage,
  TablesDB,
  Teams,
} from 'appwrite';

const endpoint =
  process.env.NEXT_PUBLIC_APPWRITE_ENDPOINT ?? 'https://fra.cloud.appwrite.io/v1';
const projectId = process.env.NEXT_PUBLIC_APPWRITE_PROJECT_ID ?? '';

export const appwriteClient = new Client().setEndpoint(endpoint);

if (projectId) {
  appwriteClient.setProject(projectId);
}

export const account = new Account(appwriteClient);
export const databases = new Databases(appwriteClient);
export const tables = new TablesDB(appwriteClient);
export const storage = new Storage(appwriteClient);
export const functions = new Functions(appwriteClient);
export const avatars = new Avatars(appwriteClient);
export const locale = new Locale(appwriteClient);
export const teams = new Teams(appwriteClient);

export const APPWRITE_ENDPOINT = endpoint;
export const APPWRITE_PROJECT_ID = projectId;
export const APPWRITE_DATABASE_ID = process.env.NEXT_PUBLIC_APPWRITE_DATABASE_ID ?? '';

/** Verifica se o endpoint/projeto do Appwrite estão acessíveis. */
export async function pingAppwrite(): Promise<boolean> {
  try {
    await appwriteClient.ping();
    return true;
  } catch {
    return false;
  }
}
