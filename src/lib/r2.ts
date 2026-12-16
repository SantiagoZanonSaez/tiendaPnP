import {
  S3Client,
  GetObjectCommand,
  PutObjectCommand,
  DeleteObjectCommand,
  ListObjectsV2Command,
} from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";

const accountId = process.env.R2_ACCOUNT_ID?.trim();
const accessKeyId = process.env.R2_ACCESS_KEY_ID?.trim();
const secretAccessKey = process.env.R2_SECRET_ACCESS_KEY?.trim();
const bucketName = (process.env.R2_BUCKET_NAME || "tienda-pnp-files").trim();

export function isR2Configured(): boolean {
  return Boolean(accountId && accessKeyId && secretAccessKey && bucketName);
}

function getR2Client(): S3Client {
  if (!accountId || !accessKeyId || !secretAccessKey) {
    throw new Error("Cloudflare R2 credentials are not configured.");
  }

  return new S3Client({
    region: "auto",
    endpoint: `https://${accountId}.r2.cloudflarestorage.com`,
    credentials: {
      accessKeyId,
      secretAccessKey,
    },
    requestChecksumCalculation: "WHEN_REQUIRED",
    responseChecksumValidation: "WHEN_REQUIRED",
  });
}

/**
 * Generates a short-lived presigned download URL for a private PnP deliverable.
 */
export async function createPresignedDownloadUrl(
  fileKey: string,
  downloadFileName?: string | null,
  expiresInSeconds = 300
): Promise<string> {
  const client = getR2Client();
  const safeName = (downloadFileName || "game-pnp.pdf").replace(/["\r\n]/g, "");

  const command = new GetObjectCommand({
    Bucket: bucketName,
    Key: fileKey,
    ResponseContentDisposition: `attachment; filename="${safeName}"`,
  });

  return getSignedUrl(client, command, { expiresIn: expiresInSeconds });
}

/**
 * Fetches an object directly from R2 for streaming public media (covers/gallery).
 */
export async function getR2Object(fileKey: string): Promise<{
  bytes: Uint8Array;
  contentType?: string;
}> {
  const client = getR2Client();
  const res = await client.send(
    new GetObjectCommand({
      Bucket: bucketName,
      Key: fileKey,
    })
  );

  if (!res.Body) {
    throw new Error(`Empty response body for R2 key: ${fileKey}`);
  }

  const bytes = await res.Body.transformToByteArray();
  return {
    bytes,
    contentType: res.ContentType,
  };
}

/**
 * Uploads an object directly from the server to R2 (no browser CORS needed).
 */
export async function uploadR2Object(
  fileKey: string,
  body: Uint8Array,
  contentType: string
): Promise<void> {
  const client = getR2Client();
  await client.send(
    new PutObjectCommand({
      Bucket: bucketName,
      Key: fileKey,
      Body: body,
      ContentType: contentType,
    })
  );
}

const IMAGE_EXTENSIONS = [".avif", ".webp", ".png", ".jpg", ".jpeg", ".gif", ".svg"];

export function isImageKey(fileKey: string): boolean {
  const lower = fileKey.toLowerCase();
  return IMAGE_EXTENSIONS.some((ext) => lower.endsWith(ext));
}

/**
 * Generates a short-lived presigned upload URL for admin uploads (covers/deliverables).
 */
export async function createPresignedUploadUrl(
  fileKey: string,
  contentType: string,
  expiresInSeconds = 600
): Promise<string> {
  const client = getR2Client();
  const command = new PutObjectCommand({
    Bucket: bucketName,
    Key: fileKey,
    ContentType: contentType,
  });

  return getSignedUrl(client, command, { expiresIn: expiresInSeconds });
}

export async function deleteR2Object(fileKey: string): Promise<void> {
  if (!isR2Configured()) return;
  const client = getR2Client();
  await client.send(
    new DeleteObjectCommand({
      Bucket: bucketName,
      Key: fileKey,
    })
  );
}

export interface R2ListedObject {
  key: string;
  name: string;
  size: number;
  lastModified: string | null;
}

/**
 * Lists objects in the R2 bucket under an optional prefix (e.g. "covers/" or "files/").
 */
export async function listR2Objects(prefix = ""): Promise<R2ListedObject[]> {
  const client = getR2Client();
  const cleanPrefix = prefix.replace(/^\/+/, "");
  const items: R2ListedObject[] = [];
  let continuationToken: string | undefined;

  do {
    const res = await client.send(
      new ListObjectsV2Command({
        Bucket: bucketName,
        Prefix: cleanPrefix || undefined,
        MaxKeys: 1000,
        ContinuationToken: continuationToken,
      })
    );

    for (const obj of res.Contents ?? []) {
      if (!obj.Key || obj.Key.endsWith("/")) continue;
      items.push({
        key: obj.Key,
        name: obj.Key.split("/").pop() || obj.Key,
        size: obj.Size ?? 0,
        lastModified: obj.LastModified ? obj.LastModified.toISOString() : null,
      });
    }

    continuationToken = res.IsTruncated ? res.NextContinuationToken : undefined;
  } while (continuationToken);

  items.sort((a, b) => a.key.localeCompare(b.key));
  return items;
}

export function getPublicMediaUrl(fileKey: string): string {
  const base = process.env.R2_PUBLIC_MEDIA_URL?.trim().replace(/\/+$/, "");
  // Private R2 S3 API endpoints (*.r2.cloudflarestorage.com) cannot be fetched directly by browsers
  if (base && !base.includes(".r2.cloudflarestorage.com")) {
    return `${base}/${fileKey}`;
  }
  const cleanKey = fileKey.replace(/^\/+/, "");
  return `/api/media/${cleanKey
    .split("/")
    .map((segment) => encodeURIComponent(segment))
    .join("/")}`;
}
