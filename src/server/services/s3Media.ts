import crypto from 'crypto';
import { GetObjectCommand, PutObjectCommand, S3Client } from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';

const AWS_REGION = process.env.AWS_REGION || 'ap-south-2';
const AWS_S3_BUCKET = process.env.AWS_S3_BUCKET || 'jod-codtech-mediauploads';
const CLOUDFRONT_URL = (process.env.CLOUDFRONT_URL || '').replace(/\/+$/, '');

const s3Client = new S3Client({
  region: AWS_REGION,
  requestChecksumCalculation: 'WHEN_REQUIRED',
  credentials:
    process.env.AWS_ACCESS_KEY_ID && process.env.AWS_SECRET_ACCESS_KEY
      ? {
          accessKeyId: process.env.AWS_ACCESS_KEY_ID,
          secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY,
        }
      : undefined,
});

export type MediaFolder = 'avatars' | 'kyc' | 'gifts' | 'banners' | 'chat' | 'streams' | 'ai-avatars';

const ALLOWED_FOLDERS = new Set<MediaFolder>([
  'avatars',
  'kyc',
  'gifts',
  'banners',
  'chat',
  'streams',
  'ai-avatars',
]);

const MIME_TO_EXT: Record<string, string> = {
  'image/jpeg': 'jpg',
  'image/jpg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
  'image/gif': 'gif',
  'image/heic': 'heic',
  'image/heif': 'heif',
  'video/mp4': 'mp4',
  'video/webm': 'webm',
  'audio/mpeg': 'mp3',
  'audio/webm': 'webm',
};

const MAX_FILE_SIZE_BYTES = 20 * 1024 * 1024; // 20 MB

export async function createPresignedUpload(opts: {
  folder: string;
  contentType: string;
  fileSize?: number;
  userId: string;
}) {
  const folder = opts.folder as MediaFolder;
  if (!ALLOWED_FOLDERS.has(folder)) {
    throw new Error('Unsupported media folder');
  }
  const mime = (opts.contentType || 'image/jpeg').toLowerCase().trim();
  const ext =
    MIME_TO_EXT[mime] ||
    (mime.startsWith('image/') ? mime.split('/')[1].replace(/[^a-z0-9]/g, '') || 'jpg' : undefined);
  if (!ext) {
    throw new Error('Unsupported file format. Allowed: JPG, PNG, WEBP, GIF, HEIC, MP4, MP3.');
  }
  if (opts.fileSize && opts.fileSize > MAX_FILE_SIZE_BYTES) {
    throw new Error('File exceeds maximum allowed size of 20 MB.');
  }

  const objectKey = `${folder}/${opts.userId}/${crypto.randomUUID()}.${ext}`;
  const command = new PutObjectCommand({
    Bucket: AWS_S3_BUCKET,
    Key: objectKey,
    ContentType: mime,
  });

  const uploadUrl = await getSignedUrl(s3Client, command, { expiresIn: 60 });
  const assetUrl =
    folder === 'kyc'
      ? `/api/media/view?key=${encodeURIComponent(objectKey)}`
      : CLOUDFRONT_URL
        ? `${CLOUDFRONT_URL}/${objectKey}`
        : `/api/media/view?key=${encodeURIComponent(objectKey)}`;

  return { uploadUrl, objectKey, assetUrl };
}

export async function createPresignedViewUrl(objectKey: string): Promise<string> {
  const cleanKey = objectKey.replace(/^\/+/, '');
  if (!cleanKey || cleanKey.includes('..')) {
    throw new Error('Invalid media key');
  }
  const command = new GetObjectCommand({
    Bucket: AWS_S3_BUCKET,
    Key: cleanKey,
  });
  return getSignedUrl(s3Client, command, { expiresIn: 900 }); // 15 minutes
}
