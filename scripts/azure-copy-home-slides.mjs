import nextEnv from '@next/env';
import { BlobServiceClient } from '@azure/storage-blob';
import { createHash } from 'node:crypto';
nextEnv.loadEnvConfig(process.cwd());
const { AZURE_STORAGE_CONNECTION_STRING: connection, AZURE_STORAGE_CONTAINER: target } = process.env;
if (!connection || target !== 'resources') throw new Error('Expected private resources container');
const service=BlobServiceClient.fromConnectionString(connection);
const source=service.getContainerClient('assets'), dest=service.getContainerClient(target);
if ((await dest.getProperties()).blobPublicAccess) throw new Error('Destination must be private');
const names=['desktop-1','desktop-2','desktop-3','mobile-1'];
const hash=b=>createHash('sha256').update(b).digest('hex');
const plan=[];
for(const name of names){const filename=`home-cover-${name}.png`;const src=source.getBlobClient(`static/images/${filename}`);const props=await src.getProperties();if(props.contentType!=='image/png'||!props.contentLength||props.contentLength>10*1024*1024||!props.etag)throw new Error(`Invalid source: ${filename}`);const bytes=await src.downloadToBuffer(0,props.contentLength,{conditions:{ifMatch:props.etag}});if(!bytes.subarray(0,8).equals(Buffer.from([137,80,78,71,13,10,26,10])))throw new Error(`Invalid PNG: ${filename}`);const path=`home/slides/${name.split('-')[0]}/${filename}`;const blob=dest.getBlockBlobClient(path);const exists=await blob.exists();if(exists){const p=await blob.getProperties();if(p.contentType!=='image/png'||p.contentLength!==bytes.length||hash(await blob.downloadToBuffer())!==hash(bytes))throw new Error(`Destination conflict: ${path}`);}plan.push({path,blob,bytes,exists});}
for(const {path,blob,bytes,exists} of plan){if(!exists)await blob.uploadData(bytes,{conditions:{ifNoneMatch:'*'},blobHTTPHeaders:{blobContentType:'image/png'}});if(hash(await blob.downloadToBuffer())!==hash(bytes))throw new Error(`Verification failed: ${path}`);console.log(`PASS ${exists?'existing':'copied'} ${path} ${bytes.length} bytes`);}
console.log('PASS: all four images verified; source unchanged');
