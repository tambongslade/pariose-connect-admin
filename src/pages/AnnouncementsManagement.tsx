import { useState } from 'react';
import {
  Table,
  Button,
  Input,
  Modal,
  Form,
  Space,
  Tag,
  Typography,
  Select,
  message,
  Tabs,
  Card,
  Row,
  Col,
  Statistic,
  DatePicker,
  Badge,
} from 'antd';
import {
  PlusOutlined,
  EditOutlined,
  DeleteOutlined,
  SearchOutlined,
  NotificationOutlined,
  BellOutlined,
} from '@ant-design/icons';
import type { ColumnsType } from 'antd/es/table';
import {
  useAnnouncements,
  useCreateAnnouncement,
  useUpdateAnnouncement,
  useDeleteAnnouncement,
  useAnnouncementStats,
  useAnnouncementTypes,
  useCreateAnnouncementType,
  useUpdateAnnouncementType,
  useDeleteAnnouncementType,
} from '../lib/hooks/useAnnouncements';
import { useEcclesiasticalUnits } from '../lib/hooks/useEcclesiasticalUnits';
import type { Announcement, AnnouncementType } from '../lib/api/announcements';
import dayjs from 'dayjs';
import { useTranslation } from 'react-i18next';
import { currentLocale } from '../i18n';
import { ImageUpload, ImageThumb } from '../components/ImageUpload';

const { Title, Text, Paragraph } = Typography;
const { TextArea } = Input;

export function AnnouncementsManagement() {
  const { t } = useTranslation();
  const [activeTab, setActiveTab] = useState('announcements');
  const [searchTerm, setSearchTerm] = useState('');
  const [typeFilter, setTypeFilter] = useState<number | undefined>();
  const [unitFilter, setUnitFilter] = useState<number | undefined>();
  const [activeOnly, setActiveOnly] = useState(false);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  const { data: announcementsResponse, isLoading } = useAnnouncements({
    search: searchTerm || undefined,
    code_type: typeFilter,
    code_unite_ecclesiale: unitFilter,
    active_only: activeOnly,
    page,
    limit: pageSize,
  });

  const { data: unitsResponse } = useEcclesiasticalUnits({ limit: 100 });
  const { data: announcementTypes } = useAnnouncementTypes();
  const { data: stats } = useAnnouncementStats();

  const createAnnouncement = useCreateAnnouncement();
  const updateAnnouncement = useUpdateAnnouncement();
  const deleteAnnouncement = useDeleteAnnouncement();

  const createType = useCreateAnnouncementType();
  const updateType = useUpdateAnnouncementType();
  const deleteType = useDeleteAnnouncementType();

  const [isAnnouncementModalOpen, setIsAnnouncementModalOpen] = useState(false);
  const [isTypeModalOpen, setIsTypeModalOpen] = useState(false);
  const [editingAnnouncement, setEditingAnnouncement] = useState<Announcement | null>(null);
  const [editingType, setEditingType] = useState<AnnouncementType | null>(null);
  const [announcementForm] = Form.useForm();
  const [typeForm] = Form.useForm();

  const isActive = (announcement: Announcement) => {
    if (!announcement.date_expiration) return true;
    return new Date(announcement.date_expiration) > new Date();
  };

  // Announcement handlers
  const handleOpenAnnouncementModal = (announcement?: Announcement) => {
    if (announcement) {
      setEditingAnnouncement(announcement);
      announcementForm.setFieldsValue({
        libelle: announcement.libelle,
        image_url: announcement.image_url || '',
        contenu: announcement.contenu,
        code_type: announcement.code_type,
        code_unite_ecclesiale: announcement.code_unite_ecclesiale,
        date_publication: announcement.date_publication ? dayjs(announcement.date_publication) : undefined,
        date_expiration: announcement.date_expiration ? dayjs(announcement.date_expiration) : undefined,
      });
    } else {
      setEditingAnnouncement(null);
      announcementForm.resetFields();
    }
    setIsAnnouncementModalOpen(true);
  };

  const handleCloseAnnouncementModal = () => {
    setIsAnnouncementModalOpen(false);
    setEditingAnnouncement(null);
    announcementForm.resetFields();
  };

  const handleSubmitAnnouncement = async (values: any) => {
    try {
      const announcementData = {
        ...values,
        image_url: values.image_url || '',
        date_publication: values.date_publication ? values.date_publication.format('YYYY-MM-DD') : undefined,
        date_expiration: values.date_expiration ? values.date_expiration.format('YYYY-MM-DD') : undefined,
      };

      if (editingAnnouncement) {
        await updateAnnouncement.mutateAsync({
          id: editingAnnouncement.code,
          data: announcementData,
        });
        message.success(t('announcements.updated'));
      } else {
        await createAnnouncement.mutateAsync(announcementData);
        message.success(t('announcements.created'));
      }
      handleCloseAnnouncementModal();
    } catch (error: any) {
      message.error(error.response?.data?.message || t('common.error'));
    }
  };

  const handleDeleteAnnouncement = (announcement: Announcement) => {
    Modal.confirm({
      title: t('common.confirmDeleteTitle'),
      content: t('announcements.deleteConfirm', { name: announcement.libelle }),
      okText: t('common.deleteOk'),
      okType: 'danger',
      cancelText: t('common.cancel'),
      async onOk() {
        try {
          await deleteAnnouncement.mutateAsync(announcement.code);
          message.success(t('announcements.deleted'));
        } catch (error: any) {
          message.error(error.response?.data?.message || t('announcements.deleteError'));
        }
      },
    });
  };

  // Announcement Type handlers
  const handleOpenTypeModal = (type?: AnnouncementType) => {
    if (type) {
      setEditingType(type);
      typeForm.setFieldsValue({
        libelle: type.libelle,
        description: type.description,
      });
    } else {
      setEditingType(null);
      typeForm.resetFields();
    }
    setIsTypeModalOpen(true);
  };

  const handleCloseTypeModal = () => {
    setIsTypeModalOpen(false);
    setEditingType(null);
    typeForm.resetFields();
  };

  const handleSubmitType = async (values: any) => {
    try {
      if (editingType) {
        await updateType.mutateAsync({
          id: editingType.code,
          data: values,
        });
        message.success(t('announcements.typeUpdated'));
      } else {
        await createType.mutateAsync(values);
        message.success(t('announcements.typeCreated'));
      }
      handleCloseTypeModal();
    } catch (error: any) {
      message.error(error.response?.data?.message || t('common.error'));
    }
  };

  const handleDeleteType = (type: AnnouncementType) => {
    Modal.confirm({
      title: t('common.confirmDeleteTitle'),
      content: t('announcements.deleteConfirm', { name: type.libelle }),
      okText: t('common.deleteOk'),
      okType: 'danger',
      cancelText: t('common.cancel'),
      async onOk() {
        try {
          await deleteType.mutateAsync(type.code);
          message.success(t('announcements.typeDeleted'));
        } catch (error: any) {
          message.error(error.response?.data?.message || t('announcements.typeDeleteError'));
        }
      },
    });
  };

  const announcementColumns: ColumnsType<Announcement> = [
    {
      title: t('common.image'),
      dataIndex: 'image_url',
      key: 'image_url',
      width: 72,
      render: (imageUrl: string | null) => <ImageThumb value={imageUrl} />,
    },
    {
      title: t('announcements.cols.title'),
      dataIndex: 'libelle',
      key: 'libelle',
      render: (libelle: string, record) => (
        <Space>
          <NotificationOutlined style={{ color: isActive(record) ? '#1677ff' : '#999' }} />
          <div>
            <Text strong>{libelle}</Text>
            {!isActive(record) && (
              <div>
                <Tag color="default" style={{ marginTop: 4 }}>
                  {t('announcements.expired')}
                </Tag>
              </div>
            )}
          </div>
        </Space>
      ),
    },
    {
      title: t('announcements.cols.content'),
      dataIndex: 'contenu',
      key: 'contenu',
      render: (contenu: string) => (
        <Paragraph
          ellipsis={{ rows: 2, expandable: false }}
          style={{ marginBottom: 0, maxWidth: 300 }}
        >
          {contenu || '-'}
        </Paragraph>
      ),
    },
    {
      title: t('announcements.cols.type'),
      key: 'type',
      render: (_, record) => record.announcementType?.libelle || '-',
    },
    {
      title: t('announcements.cols.unit'),
      key: 'unit',
      render: (_, record) => record.ecclesiasticalUnit?.libelle || '-',
    },
    {
      title: t('announcements.cols.publication'),
      dataIndex: 'date_publication',
      key: 'date_publication',
      render: (date: string) => date ? new Date(date).toLocaleDateString(currentLocale()) : '-',
    },
    {
      title: t('announcements.cols.expiration'),
      dataIndex: 'date_expiration',
      key: 'date_expiration',
      render: (date: string) => date ? new Date(date).toLocaleDateString(currentLocale()) : t('announcements.noExpiration'),
    },
    {
      title: t('announcements.cols.status'),
      key: 'status',
      render: (_, record) => (
        isActive(record) ? (
          <Badge status="success" text={t('announcements.activeBadge')} />
        ) : (
          <Badge status="default" text={t('announcements.expired')} />
        )
      ),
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
            onClick={() => handleOpenAnnouncementModal(record)}
          />
          <Button
            type="text"
            danger
            icon={<DeleteOutlined />}
            onClick={() => handleDeleteAnnouncement(record)}
          />
        </Space>
      ),
    },
  ];

  const typeColumns: ColumnsType<AnnouncementType> = [
    {
      title: t('announcements.cols.name'),
      dataIndex: 'libelle',
      key: 'libelle',
      render: (libelle: string) => <Text strong>{libelle}</Text>,
    },
    {
      title: t('announcements.cols.description'),
      dataIndex: 'description',
      key: 'description',
      render: (description: string) => description || '-',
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
            onClick={() => handleOpenTypeModal(record)}
          />
          <Button
            type="text"
            danger
            icon={<DeleteOutlined />}
            onClick={() => handleDeleteType(record)}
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
            {t('announcements.title')}
          </Title>
          <Text type="secondary">{t('announcements.subtitle')}</Text>
        </div>
      </div>

      {/* Statistics */}
      {stats && (
        <Row gutter={16}>
          <Col xs={24} sm={6}>
            <Card>
              <Statistic
                title={t('announcements.stats.total')}
                value={stats.total}
                prefix={<BellOutlined />}
              />
            </Card>
          </Col>
          <Col xs={24} sm={6}>
            <Card>
              <Statistic
                title={t('announcements.stats.active')}
                value={stats.active}
                styles={{ content: { color: '#3f8600' } }}
              />
            </Card>
          </Col>
          <Col xs={24} sm={6}>
            <Card>
              <Statistic
                title={t('announcements.stats.expired')}
                value={stats.expired}
                styles={{ content: { color: '#cf1322' } }}
              />
            </Card>
          </Col>
          <Col xs={24} sm={6}>
            <Card>
              <Statistic
                title={t('announcements.stats.types')}
                value={Object.keys(stats.byType || {}).length}
                styles={{ content: { color: '#1677ff' } }}
              />
            </Card>
          </Col>
        </Row>
      )}

      {/* Tabs */}
      <Tabs
        activeKey={activeTab}
        onChange={setActiveTab}
        items={[
          {
            key: 'announcements',
            label: t('announcements.tabs.announcements'),
            children: (
              <div className="space-y-4">
                {/* Filters */}
                <div className="flex items-center justify-between">
                  <Space>
                    <Input
                      placeholder={t('common.search')}
                      prefix={<SearchOutlined />}
                      value={searchTerm}
                      onChange={(e) => setSearchTerm(e.target.value)}
                      style={{ width: 250 }}
                    />
                    <Select
                      placeholder={t('announcements.filters.type')}
                      style={{ width: 180 }}
                      allowClear
                      showSearch
                      value={typeFilter}
                      onChange={setTypeFilter}
                      options={announcementTypes?.map((type) => ({ label: type.libelle, value: type.code }))}
                    />
                    <Select
                      placeholder={t('announcements.filters.unit')}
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
                    <Select
                      placeholder={t('announcements.filters.all')}
                      style={{ width: 150 }}
                      value={activeOnly}
                      onChange={setActiveOnly}
                      options={[
                        { label: t('announcements.filters.all'), value: false },
                        { label: t('announcements.filters.activeOnly'), value: true },
                      ]}
                    />
                  </Space>
                  <Button
                    type="primary"
                    icon={<PlusOutlined />}
                    onClick={() => handleOpenAnnouncementModal()}
                  >
                    {t('announcements.new')}
                  </Button>
                </div>

                {/* Table */}
                <Table
                  columns={announcementColumns}
                  dataSource={announcementsResponse?.data}
                  rowKey="code"
                  loading={isLoading}
                  pagination={{
                    current: page,
                    pageSize,
                    total: announcementsResponse?.meta.total,
                    showSizeChanger: true,
                    showTotal: (total) => t('announcements.total', { count: total }),
                    onChange: (newPage, newPageSize) => {
                      setPage(newPage);
                      setPageSize(newPageSize);
                    },
                  }}
                />
              </div>
            ),
          },
          {
            key: 'types',
            label: t('announcements.tabs.types'),
            children: (
              <div className="space-y-4">
                <div className="flex justify-end">
                  <Button
                    type="primary"
                    icon={<PlusOutlined />}
                    onClick={() => handleOpenTypeModal()}
                  >
                    {t('announcements.newType')}
                  </Button>
                </div>

                <Table
                  columns={typeColumns}
                  dataSource={announcementTypes}
                  rowKey="code"
                  pagination={{
                    pageSize: 10,
                    showSizeChanger: true,
                    showTotal: (total) => t('announcements.totalTypes', { count: total }),
                  }}
                />
              </div>
            ),
          },
        ]}
      />

      {/* Announcement Modal */}
      <Modal
        title={editingAnnouncement ? t('announcements.edit') : t('announcements.new')}
        open={isAnnouncementModalOpen}
        onCancel={handleCloseAnnouncementModal}
        footer={null}
        width={800}
      >
        <Form
          form={announcementForm}
          layout="vertical"
          onFinish={handleSubmitAnnouncement}
          autoComplete="off"
        >
          <Form.Item label={t('announcements.fields.photo')} name="image_url">
            <ImageUpload />
          </Form.Item>

          <Form.Item
            label={t('announcements.fields.title')}
            name="libelle"
            rules={[{ required: true, message: t('announcements.rules.title') }]}
          >
            <Input placeholder={t('announcements.placeholders.title')} />
          </Form.Item>

          <Form.Item label={t('announcements.fields.content')} name="contenu">
            <TextArea
              rows={6}
              placeholder={t('announcements.placeholders.content')}
            />
          </Form.Item>

          <Row gutter={16}>
            <Col span={12}>
              <Form.Item label={t('announcements.fields.type')} name="code_type">
                <Select
                  placeholder={t('announcements.placeholders.select')}
                  showSearch
                  allowClear
                  options={announcementTypes?.map((type) => ({
                    label: type.libelle,
                    value: type.code,
                  }))}
                />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item label={t('announcements.fields.unit')} name="code_unite_ecclesiale">
                <Select
                  placeholder={t('announcements.placeholders.select')}
                  showSearch
                  allowClear
                  options={unitsResponse?.data.map((u) => ({
                    label: u.libelle,
                    value: u.code,
                  }))}
                />
              </Form.Item>
            </Col>
          </Row>

          <Row gutter={16}>
            <Col span={12}>
              <Form.Item label={t('announcements.fields.publication')} name="date_publication">
                <DatePicker style={{ width: '100%' }} format="YYYY-MM-DD" />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item label={t('announcements.fields.expiration')} name="date_expiration">
                <DatePicker style={{ width: '100%' }} format="YYYY-MM-DD" />
              </Form.Item>
            </Col>
          </Row>

          <Form.Item style={{ marginBottom: 0, marginTop: 24 }}>
            <Space style={{ width: '100%', justifyContent: 'flex-end' }}>
              <Button onClick={handleCloseAnnouncementModal}>{t('common.cancel')}</Button>
              <Button
                type="primary"
                htmlType="submit"
                loading={createAnnouncement.isPending || updateAnnouncement.isPending}
              >
                {editingAnnouncement ? t('common.edit') : t('common.create')}
              </Button>
            </Space>
          </Form.Item>
        </Form>
      </Modal>

      {/* Announcement Type Modal */}
      <Modal
        title={editingType ? t('announcements.editType') : t('announcements.newTypeFull')}
        open={isTypeModalOpen}
        onCancel={handleCloseTypeModal}
        footer={null}
        width={600}
      >
        <Form
          form={typeForm}
          layout="vertical"
          onFinish={handleSubmitType}
          autoComplete="off"
        >
          <Form.Item
            label={t('announcements.fields.name')}
            name="libelle"
            rules={[{ required: true, message: t('announcements.rules.name') }]}
          >
            <Input placeholder={t('announcements.placeholders.typeName')} />
          </Form.Item>

          <Form.Item label={t('announcements.fields.description')} name="description">
            <TextArea rows={4} placeholder={t('announcements.placeholders.typeDescription')} />
          </Form.Item>

          <Form.Item style={{ marginBottom: 0, marginTop: 24 }}>
            <Space style={{ width: '100%', justifyContent: 'flex-end' }}>
              <Button onClick={handleCloseTypeModal}>{t('common.cancel')}</Button>
              <Button
                type="primary"
                htmlType="submit"
                loading={createType.isPending || updateType.isPending}
              >
                {editingType ? t('common.edit') : t('common.create')}
              </Button>
            </Space>
          </Form.Item>
        </Form>
      </Modal>
    </div>
  );
}
