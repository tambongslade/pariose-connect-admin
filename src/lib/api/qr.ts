import { apiClient } from './client';

export type QrKind = 'abonnement' | 'evenement' | 'intention';

export interface QrResult {
  url: string;
  label: string;
  qr_data_url: string;
}

function path(kind: QrKind, id: number, celebration?: number) {
  return `/qr/${kind}/${id}${kind === 'intention' && celebration ? `?celebration=${celebration}` : ''}`;
}

export async function getQr(kind: QrKind, id: number, celebration?: number) {
  const { data } = await apiClient.get<QrResult>(path(kind, id, celebration), {
    params: { size: 768 },
  });
  return data;
}

/** Download the QR as a PNG/SVG file. */
export async function downloadQr(kind: QrKind, id: number, format: 'png' | 'svg', celebration?: number) {
  const { data } = await apiClient.get<Blob>(path(kind, id, celebration), {
    params: { format, size: 1024 },
    responseType: 'blob',
  });
  const href = URL.createObjectURL(data);
  const a = document.createElement('a');
  a.href = href;
  a.download = `qr-${kind}-${id}${celebration ? `-${celebration}` : ''}.${format}`;
  a.click();
  URL.revokeObjectURL(href);
}
