import 'server-only';
import { BlobServiceClient } from '@azure/storage-blob';
import { getAzureStorageConfig } from './config.server';

export function getAssetContainer() {
  const { connectionString, container } = getAzureStorageConfig();
  return BlobServiceClient.fromConnectionString(connectionString).getContainerClient(container);
}
