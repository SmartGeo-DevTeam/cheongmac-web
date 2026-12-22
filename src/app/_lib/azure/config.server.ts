import 'server-only';

export function getAzureStorageConfig() {
  const connectionString = process.env.AZURE_STORAGE_CONNECTION_STRING?.trim();
  const container = process.env.AZURE_STORAGE_CONTAINER?.trim();
  if (!connectionString || !container || !/^(?!.*--)[a-z0-9][a-z0-9-]{1,61}[a-z0-9]$/.test(container)) {
    throw new Error('Azure Storage configuration is missing or invalid');
  }
  return { connectionString, container };
}
