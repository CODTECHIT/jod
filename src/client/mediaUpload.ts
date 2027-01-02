import { API_BASE } from './JodContext';

export type MediaFolder = 'avatars' | 'kyc' | 'gifts' | 'banners' | 'chat' | 'streams' | 'ai-avatars';

export async function uploadMediaFile(
  file: File,
  folder: MediaFolder,
  token?: string | null
): Promise<{ assetUrl: string; objectKey: string }> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
  };
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  let signRes: Response;
  try {
    signRes = await fetch(`${API_BASE}/api/media/upload-url`, {
      method: 'POST',
      headers,
      body: JSON.stringify({
        folder,
        contentType: file.type || 'image/jpeg',
        fileSize: file.size,
      }),
    });
  } catch {
    throw new Error('Network error while preparing upload. Please check your connection and try again.');
  }

  if (!signRes.ok) {
    const err = await signRes.json().catch(() => ({}));
    throw new Error(err.error || `Unable to prepare media upload (${signRes.status}). Please try again.`);
  }

  const { uploadUrl, objectKey, assetUrl } = (await signRes.json()) as {
    uploadUrl: string;
    objectKey: string;
    assetUrl: string;
  };

  let putRes: Response;
  try {
    putRes = await fetch(uploadUrl, {
      method: 'PUT',
      headers: {
        'Content-Type': file.type || 'image/jpeg',
      },
      body: file,
    });
  } catch {
    throw new Error('Network error while uploading media. Please try again.');
  }

  if (!putRes.ok) {
    throw new Error('Media upload failed. Please try again.');
  }

  const resolvedAssetUrl = assetUrl.startsWith('/') && API_BASE ? `${API_BASE}${assetUrl}` : assetUrl;
  return { assetUrl: resolvedAssetUrl, objectKey };
}
