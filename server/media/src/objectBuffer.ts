import { readFile, stat } from 'node:fs/promises';
import { GetObjectCommand } from '@aws-sdk/client-s3';
import { resolveLocalUploadFilePath } from './localOrigin';
import { getMediaCdnS3Client, isS3ObjectNotFoundError } from './s3Origin';
import { mediaCdnConfig } from './config';
import { echoUploadPrefersS3ObjectStore } from './uploadBackend';

export const MAX_VARIANT_SOURCE_BYTES = 25 * 1024 * 1024;

export async function fetchObjectBuffer(
  storageKey: string,
): Promise<Buffer | null> {
  if (echoUploadPrefersS3ObjectStore(storageKey)) {
    const client = getMediaCdnS3Client();
    const bucket = mediaCdnConfig.s3Bucket;
    if (!client || !bucket) return null;
    try {
      const obj = await client.send(
        new GetObjectCommand({ Bucket: bucket, Key: storageKey }),
      );
      if (
        typeof obj.ContentLength === 'number' &&
        obj.ContentLength > MAX_VARIANT_SOURCE_BYTES
      ) {
        return null;
      }
      const body = obj.Body;
      if (!body) return null;
      const chunks: Buffer[] = [];
      let totalBytes = 0;
      for await (const chunk of body as AsyncIterable<Buffer | Uint8Array>) {
        const buf = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk);
        totalBytes += buf.byteLength;
        if (totalBytes > MAX_VARIANT_SOURCE_BYTES) {
          return null;
        }
        chunks.push(buf);
      }
      return Buffer.concat(chunks);
    } catch (err) {
      if (isS3ObjectNotFoundError(err)) return null;
      throw err;
    }
  }

  const absPath = resolveLocalUploadFilePath(storageKey);
  if (!absPath) return null;
  try {
    const st = await stat(absPath);
    if (st.size > MAX_VARIANT_SOURCE_BYTES) return null;
    return await readFile(absPath);
  } catch {
    return null;
  }
}
