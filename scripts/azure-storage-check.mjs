import nextEnv from '@next/env';
const { loadEnvConfig } = nextEnv;
import { BlobServiceClient } from '@azure/storage-blob';
import { randomUUID } from 'node:crypto';
loadEnvConfig(process.cwd(), true);
const key = process.env.AZURE_STORAGE_CONNECTION_STRING?.trim();
const name = process.env.AZURE_STORAGE_CONTAINER?.trim();
let blob;
let created = false;
try {
  if (!key || !name || !/^(?!.*--)[a-z0-9][a-z0-9-]{1,61}[a-z0-9]$/.test(name)) {
    console.error('FAIL: missing connection string or invalid container name');
    process.exit(1);
  }
  const container = BlobServiceClient.fromConnectionString(key).getContainerClient(name);
  const policy = await container.getAccessPolicy();
  if (policy.blobPublicAccess) {
    console.error('FAIL: configured container is not private');
    process.exit(1);
  }
  console.log('PASS: private container access');
  blob = container.getBlockBlobClient(`diagnostics/${randomUUID()}.txt`);
  const payload = Buffer.from('cheongmac storage check');
  await blob.uploadData(payload, { conditions: { ifNoneMatch: '*' } });
  created = true;
  console.log('PASS: upload');
  if (!(await blob.downloadToBuffer()).equals(payload)) throw new Error('Read mismatch');
  console.log('PASS: download');
} catch (error) {
  console.error('FAIL: Azure storage check', error?.code ?? error?.statusCode ?? 'configuration or validation');
  process.exitCode = 1;
} finally {
  if (created) {
    try { await blob.delete(); console.log('PASS: cleanup'); }
    catch { console.error('FAIL: cleanup; remove diagnostic blob:', blob.name); process.exitCode = 1; }
  }
}
