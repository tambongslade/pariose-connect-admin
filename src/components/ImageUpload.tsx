import { useState } from 'react';
import { Upload, Progress, Button, Image, Space, Typography, message } from 'antd';
import type { UploadProps } from 'antd';
import { InboxOutlined, DeleteOutlined, SwapOutlined, PictureOutlined } from '@ant-design/icons';
import { useTranslation } from 'react-i18next';
import { resolveMediaUrl } from '../lib/api/client';
import { ACCEPTED_IMAGE_TYPES, MAX_IMAGE_BYTES, uploadImage } from '../lib/api/uploads';

const { Text } = Typography;

export interface ImageUploadProps {
  /** Stored `image_url` (relative "/uploads/..." path). Empty string / null / undefined = no photo. */
  value?: string | null;
  onChange?: (value: string) => void;
  disabled?: boolean;
}

/**
 * Photo field for antd Forms (`<Form.Item name="image_url"><ImageUpload /></Form.Item>`).
 * Uploads immediately to POST /uploads/image and stores the returned path; removing sets "".
 */
export function ImageUpload({ value, onChange, disabled }: ImageUploadProps) {
  const { t } = useTranslation();
  const [progress, setProgress] = useState<number | null>(null);
  const uploading = progress !== null;
  const url = resolveMediaUrl(value);

  const validate = (file: File): boolean => {
    if (!(ACCEPTED_IMAGE_TYPES as readonly string[]).includes(file.type)) {
      message.error(t('upload.invalidType'));
      return false;
    }
    if (file.size > MAX_IMAGE_BYTES) {
      message.error(t('upload.tooLarge', { max: 5 }));
      return false;
    }
    return true;
  };

  const customRequest: UploadProps['customRequest'] = async ({ file, onSuccess, onError }) => {
    setProgress(0);
    try {
      const result = await uploadImage(file as File, setProgress);
      onChange?.(result.path);
      onSuccess?.(result);
      message.success(t('upload.success'));
    } catch (err: any) {
      const apiMessage = err?.response?.data?.message;
      message.error(apiMessage ? t('common.errorWithMessage', { message: apiMessage }) : t('upload.failed'));
      onError?.(err);
    } finally {
      setProgress(null);
    }
  };

  const uploadProps: UploadProps = {
    accept: ACCEPTED_IMAGE_TYPES.join(','),
    multiple: false,
    showUploadList: false,
    disabled: disabled || uploading,
    beforeUpload: (file) => (validate(file) ? true : Upload.LIST_IGNORE),
    customRequest,
  };

  if (url && !uploading) {
    return (
      <div className="flex items-start gap-4" data-testid="image-upload">
        <Image
          src={url}
          alt={t('upload.previewAlt')}
          width={160}
          height={110}
          style={{ objectFit: 'cover', borderRadius: 8, border: '1px solid #f0f0f0' }}
          fallback="data:image/gif;base64,R0lGODlhAQABAAAAACw="
        />
        <Space orientation="vertical">
          <Upload {...uploadProps}>
            <Button icon={<SwapOutlined />} disabled={disabled}>
              {t('upload.replace')}
            </Button>
          </Upload>
          <Button danger icon={<DeleteOutlined />} disabled={disabled} onClick={() => onChange?.('')}>
            {t('upload.remove')}
          </Button>
          <Text type="secondary" style={{ fontSize: 12 }}>
            {t('upload.hint')}
          </Text>
        </Space>
      </div>
    );
  }

  return (
    <div data-testid="image-upload">
      <Upload.Dragger {...uploadProps} style={{ padding: '8px 0' }}>
        {uploading ? (
          <div className="px-6">
            <p className="mb-2">{t('upload.uploading')}</p>
            <Progress percent={progress ?? 0} size="small" />
          </div>
        ) : (
          <>
            <p className="ant-upload-drag-icon">
              <InboxOutlined />
            </p>
            <p className="ant-upload-text">{t('upload.dragText')}</p>
            <p className="ant-upload-hint">{t('upload.hint')}</p>
          </>
        )}
      </Upload.Dragger>
    </div>
  );
}

/** Small table thumbnail for an `image_url`, with click-to-preview. */
export function ImageThumb({ value, size = 48 }: { value?: string | null; size?: number }) {
  const { t } = useTranslation();
  const url = resolveMediaUrl(value);
  if (!url) {
    return (
      <div
        className="flex items-center justify-center rounded bg-gray-100 text-gray-400"
        style={{ width: size, height: size }}
        title={t('upload.noPhoto')}
      >
        <PictureOutlined />
      </div>
    );
  }
  return (
    <Image
      src={url}
      alt={t('upload.previewAlt')}
      width={size}
      height={size}
      style={{ objectFit: 'cover', borderRadius: 6 }}
      data-testid="image-thumb"
    />
  );
}
