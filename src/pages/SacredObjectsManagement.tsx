import { useState } from 'react';
import {
  Table,
  Button,
  Input,
  Modal,
  Form,
  Space,
  Typography,
  Select,
  message,
  Card,
  Row,
  Col,
  Statistic,
  Image,
  Tooltip,
} from 'antd';
import {
  PlusOutlined,
  EditOutlined,
  DeleteOutlined,
  SearchOutlined,
  CameraOutlined,
  InboxOutlined,
} from '@ant-design/icons';
import type { ColumnsType } from 'antd/es/table';
import {
  useSacredObjects,
  useCreateSacredObject,
  useUpdateSacredObject,
  useDeleteSacredObject,
  useSacredObjectStats,
} from '../lib/hooks/useSacredObjects';
import { useEcclesiasticalUnits } from '../lib/hooks/useEcclesiasticalUnits';
import type { SacredObject } from '../lib/api/sacredObjects';
import { useTranslation } from 'react-i18next';
import { currentLocale } from '../i18n';

const { Title, Text, Paragraph } = Typography;

export function SacredObjectsManagement() {
  const { t } = useTranslation();
  const [searchTerm, setSearchTerm] = useState('');
  const [unitFilter, setUnitFilter] = useState<number | undefined>();
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  const { data: sacredObjectsResponse, isLoading } = useSacredObjects({
    search: searchTerm || undefined,
    code_unite_ecclesiale: unitFilter,
    page,
    limit: pageSize,
  });

  const { data: unitsResponse } = useEcclesiasticalUnits({ limit: 100 });
  const { data: stats } = useSacredObjectStats();

  const createSacredObject = useCreateSacredObject();
  const updateSacredObject = useUpdateSacredObject();
  const deleteSacredObject = useDeleteSacredObject();

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingSacredObject, setEditingSacredObject] = useState<SacredObject | null>(null);
  const [form] = Form.useForm();

  const handleOpenModal = (sacredObject?: SacredObject) => {
    if (sacredObject) {
      setEditingSacredObject(sacredObject);
      form.setFieldsValue({
        libelle: sacredObject.libelle,
        description: sacredObject.description,
        photo: sacredObject.photo,
        code_unite_ecclesiale: sacredObject.code_unite_ecclesiale,
      });
    } else {
      setEditingSacredObject(null);
      form.resetFields();
    }
    setIsModalOpen(true);
  };

  const handleCloseModal = () => {
    setIsModalOpen(false);
    setEditingSacredObject(null);
    form.resetFields();
  };

  const handleSubmit = async (values: any) => {
    try {
      if (editingSacredObject) {
        await updateSacredObject.mutateAsync({
          id: editingSacredObject.code,
          data: values,
        });
        message.success(t('sacredObjects.updated'));
      } else {
        await createSacredObject.mutateAsync(values);
        message.success(t('sacredObjects.created'));
      }
      handleCloseModal();
    } catch (error: any) {
      message.error(error.response?.data?.message || t('common.error'));
    }
  };

  const handleDelete = (sacredObject: SacredObject) => {
    Modal.confirm({
      title: t('common.confirmDeleteTitle'),
      content: t('sacredObjects.deleteConfirm', { name: sacredObject.libelle }),
      okText: t('common.deleteOk'),
      okType: 'danger',
      cancelText: t('common.cancel'),
      async onOk() {
        try {
          await deleteSacredObject.mutateAsync(sacredObject.code);
          message.success(t('sacredObjects.deleted'));
        } catch (error: any) {
          message.error(error.response?.data?.message || t('sacredObjects.deleteError'));
        }
      },
    });
  };

  const columns: ColumnsType<SacredObject> = [
    {
      title: t('sacredObjects.cols.photo'),
      dataIndex: 'photo',
      key: 'photo',
      width: 80,
      render: (photo: string) =>
        photo ? (
          <Image
            src={photo}
            alt={t('sacredObjects.photoAlt')}
            width={50}
            height={50}
            style={{ objectFit: 'cover', borderRadius: 4 }}
            fallback="data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mN8/5+hHgAHggJ/PchI7wAAAABJRU5ErkJggg=="
          />
        ) : (
          <div
            style={{
              width: 50,
              height: 50,
              background: '#f0f0f0',
              borderRadius: 4,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <CameraOutlined style={{ color: '#bfbfbf' }} />
          </div>
        ),
    },
    {
      title: t('sacredObjects.cols.name'),
      dataIndex: 'libelle',
      key: 'libelle',
      render: (libelle: string) => <Text strong>{libelle}</Text>,
    },
    {
      title: t('sacredObjects.cols.description'),
      dataIndex: 'description',
      key: 'description',
      render: (description: string) =>
        description ? (
          <Tooltip title={description}>
            <Paragraph
              ellipsis={{ rows: 2 }}
              style={{ marginBottom: 0, maxWidth: 300 }}
            >
              {description}
            </Paragraph>
          </Tooltip>
        ) : (
          '-'
        ),
    },
    {
      title: t('sacredObjects.cols.unit'),
      key: 'unit',
      render: (_, record) => record.ecclesiasticalUnit?.libelle || '-',
    },
    {
      title: t('sacredObjects.cols.createdAt'),
      dataIndex: 'date_creation',
      key: 'date_creation',
      render: (date: string) => new Date(date).toLocaleDateString(currentLocale()),
    },
    {
      title: t('common.actions'),
      key: 'actions',
      align: 'right',
      render: (_, record) => (
        <Space>
          <Button
            type="text"
            icon={<EditOutlined />}
            onClick={() => handleOpenModal(record)}
          />
          <Button
            type="text"
            danger
            icon={<DeleteOutlined />}
            onClick={() => handleDelete(record)}
          />
        </Space>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <Title level={2} style={{ margin: 0 }}>
            {t('sacredObjects.title')}
          </Title>
          <Text type="secondary">
            {t('sacredObjects.subtitle')}
          </Text>
        </div>
        <Button type="primary" icon={<PlusOutlined />} onClick={() => handleOpenModal()}>
          {t('sacredObjects.new')}
        </Button>
      </div>

      {/* Statistics */}
      {stats && (
        <Row gutter={16}>
          <Col xs={24} sm={12}>
            <Card>
              <Statistic
                title={t('sacredObjects.stats.total')}
                value={stats.total}
                prefix={<InboxOutlined />}
              />
            </Card>
          </Col>
          <Col xs={24} sm={12}>
            <Card>
              <Statistic
                title={t('sacredObjects.stats.units')}
                value={Object.keys(stats.byUnit).length}
                prefix={<InboxOutlined />}
                styles={{ content: { color: '#3f8600' } }}
              />
            </Card>
          </Col>
        </Row>
      )}

      {/* Filters */}
      <Space>
        <Input
          placeholder={t('sacredObjects.searchPlaceholder')}
          prefix={<SearchOutlined />}
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          style={{ width: 250 }}
        />
        <Select
          placeholder={t('sacredObjects.unitFilter')}
          style={{ width: 200 }}
          allowClear
          showSearch
          value={unitFilter}
          onChange={setUnitFilter}
          options={unitsResponse?.data.map((u) => ({
            label: u.libelle,
            value: u.code,
          }))}
        />
      </Space>

      {/* Table */}
      <Table
        columns={columns}
        dataSource={sacredObjectsResponse?.data}
        rowKey="code"
        loading={isLoading}
        pagination={{
          current: page,
          pageSize,
          total: sacredObjectsResponse?.meta.total,
          showSizeChanger: true,
          showTotal: (total) => t('sacredObjects.total', { count: total }),
          onChange: (newPage, newPageSize) => {
            setPage(newPage);
            setPageSize(newPageSize);
          },
        }}
      />

      {/* Create/Edit Modal */}
      <Modal
        title={editingSacredObject ? t('sacredObjects.edit') : t('sacredObjects.new')}
        open={isModalOpen}
        onCancel={handleCloseModal}
        footer={null}
        width={700}
      >
        <Form form={form} layout="vertical" onFinish={handleSubmit} autoComplete="off">
          <Form.Item
            label={t('sacredObjects.fields.name')}
            name="libelle"
            rules={[{ required: true, message: t('sacredObjects.rules.name') }]}
          >
            <Input placeholder={t('sacredObjects.placeholders.name')} />
          </Form.Item>

          <Form.Item label={t('sacredObjects.fields.description')} name="description">
            <Input.TextArea
              rows={4}
              placeholder={t('sacredObjects.placeholders.description')}
            />
          </Form.Item>

          <Form.Item label={t('sacredObjects.fields.photoUrl')} name="photo">
            <Input placeholder="https://example.com/photos/monstrance.jpg" />
          </Form.Item>

          <Form.Item label={t('sacredObjects.fields.unit')} name="code_unite_ecclesiale">
            <Select
              placeholder={t('sacredObjects.placeholders.unit')}
              showSearch
              allowClear
              options={unitsResponse?.data.map((u) => ({
                label: u.libelle,
                value: u.code,
              }))}
            />
          </Form.Item>

          <Form.Item style={{ marginBottom: 0, marginTop: 24 }}>
            <Space style={{ width: '100%', justifyContent: 'flex-end' }}>
              <Button onClick={handleCloseModal}>{t('common.cancel')}</Button>
              <Button
                type="primary"
                htmlType="submit"
                loading={createSacredObject.isPending || updateSacredObject.isPending}
              >
                {editingSacredObject ? t('common.edit') : t('common.create')}
              </Button>
            </Space>
          </Form.Item>
        </Form>
      </Modal>
    </div>
  );
}
