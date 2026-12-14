import { apiClient } from './client';

export interface UploadedImage {
  /** Relative path to store in `image_url`, e.g. "/uploads/2026/11/<uuid>.jpg". */
  path: string;
  size: number;
  mimetype: string;
}

export const ACCEPTED_IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp'] as const;
export const MAX_IMAGE_BYTES = 5 * 1024 * 1024;

/** POST /uploads/image (multipart field `file`). */
export async function uploadImage(
  file: File | Blob,
  onProgress?: (percent: number) => void,
): Promise<UploadedImage> {
  const body = new FormData();
  body.append('file', file);
  const { data } = await apiClient.post<UploadedImage>('/uploads/image', body, {
    // Let the browser set multipart/form-data with its boundary.
    headers: { 'Content-Type': undefined as unknown as string },
    timeout: 60000,
    onUploadProgress: (event) => {
      if (onProgress && event.total) onProgress(Math.round((event.loaded / event.total) * 100));
    },
  });
  return data;
}
