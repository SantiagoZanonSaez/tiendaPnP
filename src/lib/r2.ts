import {
  S3Client,
  GetObjectCommand,
  PutObjectCommand,
  DeleteObjectCommand,
} from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";

const accountId = process.env.R2_ACCOUNT_ID;
const accessKeyId = process.env.R2_ACCESS_KEY_ID;
const secretAccessKey = process.env.R2_SECRET_ACCESS_KEY;
const bucketName = process.env.R2_BUCKET_NAME || "tienda-pnp-files";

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
 * Generates a short-lived presigned inline URL for cover and gallery images in R2.
 */
export async function createPresignedMediaUrl(
  fileKey: string,
  expiresInSeconds = 3600
): Promise<string> {
  const client = getR2Client();
  const command = new GetObjectCommand({
    Bucket: bucketName,
    Key: fileKey,
    ResponseContentDisposition: "inline",
  });

  return getSignedUrl(client, command, { expiresIn: expiresInSeconds });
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

export function getPublicMediaUrl(fileKey: string): string {
  const base = process.env.R2_PUBLIC_MEDIA_URL?.replace(/\/+$/, "");
  if (base) {
    return `${base}/${fileKey}`;
  }
  return `/api/media/${encodeURIComponent(fileKey)}`;
}
