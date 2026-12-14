import { useState } from 'react';
import {
  Table,
  Button,
  Input,
  Modal,
  Form,
  Space,
  Typography,
  message,
  Tag,
  Checkbox,
  Dropdown,
} from 'antd';
import {
  PlusOutlined,
  EditOutlined,
  DeleteOutlined,
  CheckCircleOutlined,
  CloseCircleOutlined,
  StarOutlined,
  MoreOutlined,
  GlobalOutlined,
} from '@ant-design/icons';
import type { ColumnsType } from 'antd/es/table';
import type { MenuProps } from 'antd';
import {
  useLanguages,
  useCreateLanguage,
  useUpdateLanguage,
  useDeleteLanguage,
  useSetDefaultLanguage,
  useActivateLanguage,
  useDeactivateLanguage,
} from '../lib/hooks/useLanguages';
import type { Language } from '../lib/api/languages';
import { useTranslation } from 'react-i18next';
import { currentLocale } from '../i18n';

const { Title, Text } = Typography;

export function LanguagesManagement() {
  const { t } = useTranslation();
  const { data: languages, isLoading } = useLanguages();

  const createLanguage = useCreateLanguage();
  const updateLanguage = useUpdateLanguage();
  const deleteLanguage = useDeleteLanguage();
  const setDefaultLanguage = useSetDefaultLanguage();
  const activateLanguage = useActivateLanguage();
  const deactivateLanguage = useDeactivateLanguage();

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingLanguage, setEditingLanguage] = useState<Language | null>(null);
  const [form] = Form.useForm();

  const handleOpenModal = (language?: Language) => {
    if (language) {
      setEditingLanguage(language);
      form.setFieldsValue({
        code: language.code,
        name: language.name,
        is_default: language.is_default,
        is_active: language.is_active,
      });
    } else {
      setEditingLanguage(null);
      form.resetFields();
      form.setFieldsValue({
        is_active: true,
        is_default: false,
      });
    }
    setIsModalOpen(true);
  };

  const handleCloseModal = () => {
    setIsModalOpen(false);
    setEditingLanguage(null);
    form.resetFields();
  };

  const handleSubmit = async (values: any) => {
    try {
      if (editingLanguage) {
        await updateLanguage.mutateAsync({
          code: editingLanguage.code,
          data: {
            name: values.name,
            is_active: values.is_active,
          },
        });
        message.success(t('languages.updated'));
      } else {
        await createLanguage.mutateAsync(values);
        message.success(t('languages.created'));
      }
      handleCloseModal();
    } catch (error: any) {
      message.error(error.response?.data?.message || t('common.error'));
    }
  };

  const handleDelete = (language: Language) => {
    if (language.is_default) {
      message.error(t('languages.cannotDeleteDefault'));
      return;
    }

    Modal.confirm({
      title: t('common.confirmDeleteTitle'),
      content: t('languages.deleteConfirm', { name: language.name, code: language.code }),
      okText: t('common.deleteOk'),
      okType: 'danger',
      cancelText: t('common.cancel'),
      async onOk() {
        try {
          await deleteLanguage.mutateAsync(language.code);
          message.success(t('languages.deleted'));
        } catch (error: any) {
          message.error(error.response?.data?.message || t('languages.deleteError'));
        }
      },
    });
  };

  const handleSetDefault = async (language: Language) => {
    if (!language.is_active) {
      message.error(t('languages.cannotDefaultInactive'));
      return;
    }

    try {
      await setDefaultLanguage.mutateAsync(language.code);
      message.success(t('languages.nowDefault', { name: language.name }));
    } catch (error: any) {
      message.error(error.response?.data?.message || t('common.error'));
    }
  };

  const handleToggleActive = async (language: Language) => {
    if (language.is_default && language.is_active) {
      message.error(t('languages.cannotDeactivateDefault'));
      return;
    }

    try {
      if (language.is_active) {
        await deactivateLanguage.mutateAsync(language.code);
        message.success(t('languages.deactivated', { name: language.name }));
      } else {
        await activateLanguage.mutateAsync(language.code);
        message.success(t('languages.activated', { name: language.name }));
      }
    } catch (error: any) {
      message.error(error.response?.data?.message || t('common.error'));
    }
  };

  const getActionMenuItems = (language: Language): MenuProps['items'] => {
    const items: MenuProps['items'] = [
      {
        key: 'edit',
        label: t('common.edit'),
        icon: <EditOutlined />,
        onClick: () => handleOpenModal(language),
      },
    ];

    if (!language.is_default) {
      items.push({
        key: 'set-default',
        label: t('languages.setDefault'),
        icon: <StarOutlined />,
        onClick: () => handleSetDefault(language),
        disabled: !language.is_active,
      });
    }

    items.push({
      key: 'toggle-active',
      label: language.is_active ? t('languages.deactivate') : t('languages.activate'),
      icon: language.is_active ? <CloseCircleOutlined /> : <CheckCircleOutlined />,
      onClick: () => handleToggleActive(language),
      disabled: language.is_default && language.is_active,
    });

    if (!language.is_default) {
      items.push({
        type: 'divider',
      });
      items.push({
        key: 'delete',
        label: t('common.delete'),
        icon: <DeleteOutlined />,
        danger: true,
        onClick: () => handleDelete(language),
      });
    }

    return items;
  };

  const columns: ColumnsType<Language> = [
    {
      title: t('languages.cols.code'),
      dataIndex: 'code',
      key: 'code',
      render: (code: string) => (
        <Tag color="blue" icon={<GlobalOutlined />}>
          {code.toUpperCase()}
        </Tag>
      ),
    },
    {
      title: t('languages.cols.name'),
      dataIndex: 'name',
      key: 'name',
      render: (name: string) => <Text strong>{name}</Text>,
    },
    {
      title: t('languages.cols.default'),
      dataIndex: 'is_default',
      key: 'is_default',
      align: 'center',
      render: (isDefault: boolean) =>
        isDefault ? (
          <Tag color="gold" icon={<StarOutlined />}>
            {t('languages.defaultTag')}
          </Tag>
        ) : (
          '-'
        ),
    },
    {
      title: t('languages.cols.status'),
      dataIndex: 'is_active',
      key: 'is_active',
      align: 'center',
      render: (isActive: boolean) =>
        isActive ? (
          <Tag color="success" icon={<CheckCircleOutlined />}>
            {t('languages.active')}
          </Tag>
        ) : (
          <Tag color="default" icon={<CloseCircleOutlined />}>
            {t('languages.inactive')}
          </Tag>
        ),
    },
    {
      title: t('languages.cols.createdAt'),
      dataIndex: 'created_at',
      key: 'created_at',
      render: (date: string) => new Date(date).toLocaleDateString(currentLocale()),
    },
    {
      title: t('common.actions'),
      key: 'actions',
      align: 'right',
      render: (_, record) => (
        <Dropdown menu={{ items: getActionMenuItems(record) }} trigger={['click']}>
          <Button type="text" icon={<MoreOutlined />} />
        </Dropdown>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <Title level={2} style={{ margin: 0 }}>
            {t('languages.title')}
          </Title>
          <Text type="secondary">
            {t('languages.subtitle')}
          </Text>
        </div>
        <Button type="primary" icon={<PlusOutlined />} onClick={() => handleOpenModal()}>
          {t('languages.new')}
        </Button>
      </div>

      {/* Table */}
      <Table
        columns={columns}
        dataSource={languages}
        rowKey="code"
        loading={isLoading}
        pagination={false}
      />

      {/* Create/Edit Modal */}
      <Modal
        title={editingLanguage ? t('languages.edit') : t('languages.new')}
        open={isModalOpen}
        onCancel={handleCloseModal}
        footer={null}
        width={600}
      >
        <Form form={form} layout="vertical" onFinish={handleSubmit} autoComplete="off">
          <Form.Item
            label={t('languages.fields.code')}
            name="code"
            rules={[
              { required: true, message: t('languages.rules.code') },
              { min: 2, max: 5, message: t('languages.rules.codeLength') },
              { pattern: /^[a-z]{2}(-[A-Z]{2})?$/, message: t('languages.rules.codeFormat') },
            ]}
            tooltip={t('languages.tooltips.code')}
          >
            <Input
              placeholder={t('languages.placeholders.code')}
              disabled={!!editingLanguage}
              style={{ textTransform: 'lowercase' }}
            />
          </Form.Item>

          <Form.Item
            label={t('languages.fields.name')}
            name="name"
            rules={[{ required: true, message: t('languages.rules.name') }]}
            tooltip={t('languages.tooltips.name')}
          >
            <Input placeholder={t('languages.placeholders.name')} />
          </Form.Item>

          {!editingLanguage && (
            <Form.Item name="is_default" valuePropName="checked">
              <Checkbox>{t('languages.fields.isDefault')}</Checkbox>
            </Form.Item>
          )}

          <Form.Item name="is_active" valuePropName="checked">
            <Checkbox>{t('languages.fields.isActive')}</Checkbox>
          </Form.Item>

          <Form.Item style={{ marginBottom: 0, marginTop: 24 }}>
            <Space style={{ width: '100%', justifyContent: 'flex-end' }}>
              <Button onClick={handleCloseModal}>{t('common.cancel')}</Button>
              <Button
                type="primary"
                htmlType="submit"
                loading={createLanguage.isPending || updateLanguage.isPending}
              >
                {editingLanguage ? t('common.edit') : t('common.create')}
              </Button>
            </Space>
          </Form.Item>
        </Form>
      </Modal>
    </div>
  );
}
