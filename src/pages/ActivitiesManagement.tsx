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
} from 'antd';
import {
  PlusOutlined,
  EditOutlined,
  DeleteOutlined,
  SearchOutlined,
  CalendarOutlined,
  EnvironmentOutlined,
} from '@ant-design/icons';
import type { ColumnsType } from 'antd/es/table';
import {
  useActivities,
  useCreateActivity,
  useUpdateActivity,
  useDeleteActivity,
  useActivityStats,
  useActivityTypes,
  useCreateActivityType,
  useUpdateActivityType,
  useDeleteActivityType,
} from '../lib/hooks/useActivities';
import { useEcclesiasticalUnits } from '../lib/hooks/useEcclesiasticalUnits';
import type { Activity, ActivityType } from '../lib/api/activities';
import dayjs from 'dayjs';
import { useTranslation } from 'react-i18next';
import { currentLocale } from '../i18n';
import { ImageUpload, ImageThumb } from '../components/ImageUpload';

const { Title, Text } = Typography;
const { TextArea } = Input;

const FREQUENCY_VALUES = ['once', 'daily', 'weekly', 'monthly', 'yearly'] as const;

const STATUS_VALUES = [
  { value: 0, color: 'blue' },
  { value: 1, color: 'green' },
  { value: 2, color: 'default' },
];

export function ActivitiesManagement() {
  const { t } = useTranslation();
  const FREQUENCIES = FREQUENCY_VALUES.map((value) => ({ value, label: t(`activities.frequencies.${value}`) }));
  const STATUS_OPTIONS = STATUS_VALUES.map((s) => ({ ...s, label: t(`activities.statuses.${s.value}`) }));
  const [activeTab, setActiveTab] = useState('activities');
  const [searchTerm, setSearchTerm] = useState('');
  const [typeFilter, setTypeFilter] = useState<number | undefined>();
  const [unitFilter, setUnitFilter] = useState<number | undefined>();
  const [statusFilter, setStatusFilter] = useState<number | undefined>();
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  const { data: activitiesResponse, isLoading } = useActivities({
    search: searchTerm || undefined,
    code_type_activite: typeFilter,
    code_unite_ecclesiale: unitFilter,
    statut: statusFilter,
    page,
    limit: pageSize,
  });

  const { data: unitsResponse } = useEcclesiasticalUnits({ limit: 100 });
  const { data: activityTypes } = useActivityTypes();
  const { data: stats } = useActivityStats();

  const createActivity = useCreateActivity();
  const updateActivity = useUpdateActivity();
  const deleteActivity = useDeleteActivity();

  const createType = useCreateActivityType();
  const updateType = useUpdateActivityType();
  const deleteType = useDeleteActivityType();

  const [isActivityModalOpen, setIsActivityModalOpen] = useState(false);
  const [isTypeModalOpen, setIsTypeModalOpen] = useState(false);
  const [editingActivity, setEditingActivity] = useState<Activity | null>(null);
  const [editingType, setEditingType] = useState<ActivityType | null>(null);
  const [activityForm] = Form.useForm();
  const [typeForm] = Form.useForm();

  const getFrequencyLabel = (frequence?: string) => {
    return FREQUENCIES.find((f) => f.value === frequence)?.label || t('common.notSet');
  };

  const getStatusTag = (statut?: number) => {
    const status = STATUS_OPTIONS.find((s) => s.value === statut);
    return status || { label: t('common.notSet'), color: 'default' };
  };

  // Activity handlers
  const handleOpenActivityModal = (activity?: Activity) => {
    if (activity) {
      setEditingActivity(activity);
      activityForm.setFieldsValue({
        libelle: activity.libelle,
        image_url: activity.image_url || '',
        date_activite: activity.date_activite ? dayjs(activity.date_activite) : undefined,
        description: activity.description,
        frequence: activity.frequence,
        date_debut: activity.date_debut ? dayjs(activity.date_debut) : undefined,
        date_fin: activity.date_fin ? dayjs(activity.date_fin) : undefined,
        statut: activity.statut,
        lieu: activity.lieu,
        code_unite_ecclesiale: activity.code_unite_ecclesiale,
        code_type_activite: activity.code_type_activite,
      });
    } else {
      setEditingActivity(null);
      activityForm.resetFields();
    }
    setIsActivityModalOpen(true);
  };

  const handleCloseActivityModal = () => {
    setIsActivityModalOpen(false);
    setEditingActivity(null);
    activityForm.resetFields();
  };

  const handleSubmitActivity = async (values: any) => {
    try {
      const activityData = {
        ...values,
        image_url: values.image_url || '',
        date_activite: values.date_activite ? values.date_activite.format('YYYY-MM-DD') : undefined,
        date_debut: values.date_debut ? values.date_debut.format('YYYY-MM-DD') : undefined,
        date_fin: values.date_fin ? values.date_fin.format('YYYY-MM-DD') : undefined,
      };

      if (editingActivity) {
        await updateActivity.mutateAsync({
          id: editingActivity.code,
          data: activityData,
        });
        message.success(t('activities.updated'));
      } else {
        await createActivity.mutateAsync(activityData);
        message.success(t('activities.created'));
      }
      handleCloseActivityModal();
    } catch (error: any) {
      message.error(error.response?.data?.message || t('common.error'));
    }
  };

  const handleDeleteActivity = (activity: Activity) => {
    Modal.confirm({
      title: t('common.confirmDeleteTitle'),
      content: t('activities.deleteConfirm', { name: activity.libelle }),
      okText: t('common.deleteOk'),
      okType: 'danger',
      cancelText: t('common.cancel'),
      async onOk() {
        try {
          await deleteActivity.mutateAsync(activity.code);
          message.success(t('activities.deleted'));
        } catch (error: any) {
          message.error(error.response?.data?.message || t('activities.deleteError'));
        }
      },
    });
  };

  // Activity Type handlers
  const handleOpenTypeModal = (type?: ActivityType) => {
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
        message.success(t('activities.typeUpdated'));
      } else {
        await createType.mutateAsync(values);
        message.success(t('activities.typeCreated'));
      }
      handleCloseTypeModal();
    } catch (error: any) {
      message.error(error.response?.data?.message || t('common.error'));
    }
  };

  const handleDeleteType = (type: ActivityType) => {
    Modal.confirm({
      title: t('common.confirmDeleteTitle'),
      content: t('activities.deleteConfirm', { name: type.libelle }),
      okText: t('common.deleteOk'),
      okType: 'danger',
      cancelText: t('common.cancel'),
      async onOk() {
        try {
          await deleteType.mutateAsync(type.code);
          message.success(t('activities.typeDeleted'));
        } catch (error: any) {
          message.error(error.response?.data?.message || t('activities.typeDeleteError'));
        }
      },
    });
  };

  const activityColumns: ColumnsType<Activity> = [
    {
      title: t('common.image'),
      dataIndex: 'image_url',
      key: 'image_url',
      width: 72,
      render: (imageUrl: string | null) => <ImageThumb value={imageUrl} />,
    },
    {
      title: t('activities.cols.name'),
      dataIndex: 'libelle',
      key: 'libelle',
      render: (libelle: string) => (
        <Space>
          <CalendarOutlined style={{ color: '#1677ff' }} />
          <Text strong>{libelle}</Text>
        </Space>
      ),
    },
    {
      title: t('activities.cols.type'),
      key: 'type',
      render: (_, record) => record.activityType?.libelle || '-',
    },
    {
      title: t('activities.cols.frequency'),
      dataIndex: 'frequence',
      key: 'frequence',
      render: (frequence: string) => getFrequencyLabel(frequence),
    },
    {
      title: t('activities.cols.status'),
      dataIndex: 'statut',
      key: 'statut',
      render: (statut: number) => {
        const status = getStatusTag(statut);
        return <Tag color={status.color}>{status.label}</Tag>;
      },
    },
    {
      title: t('activities.cols.place'),
      dataIndex: 'lieu',
      key: 'lieu',
      render: (lieu: string) => lieu ? (
        <Space size="small">
          <EnvironmentOutlined />
          {lieu}
        </Space>
      ) : '-',
    },
    {
      title: t('activities.cols.unit'),
      key: 'unit',
      render: (_, record) => record.ecclesiasticalUnit?.libelle || '-',
    },
    {
      title: t('activities.cols.date'),
      dataIndex: 'date_activite',
      key: 'date_activite',
      render: (date: string) => date ? new Date(date).toLocaleDateString(currentLocale()) : '-',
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
            onClick={() => handleOpenActivityModal(record)}
          />
          <Button
            type="text"
            danger
            icon={<DeleteOutlined />}
            onClick={() => handleDeleteActivity(record)}
          />
        </Space>
      ),
    },
  ];

  const typeColumns: ColumnsType<ActivityType> = [
    {
      title: t('activities.cols.name'),
      dataIndex: 'libelle',
      key: 'libelle',
      render: (libelle: string) => <Text strong>{libelle}</Text>,
    },
    {
      title: t('activities.cols.description'),
      dataIndex: 'description',
      key: 'description',
      render: (description: string) => description || '-',
    },
    {
      title: t('activities.cols.createdAt'),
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
            {t('activities.title')}
          </Title>
          <Text type="secondary">{t('activities.subtitle')}</Text>
        </div>
      </div>

      {/* Statistics */}
      {stats && (
        <Row gutter={16}>
          <Col xs={24} sm={6}>
            <Card>
              <Statistic
                title={t('activities.stats.total')}
                value={stats.total}
                prefix={<CalendarOutlined />}
              />
            </Card>
          </Col>
          <Col xs={24} sm={6}>
            <Card>
              <Statistic
                title={t('activities.stats.upcoming')}
                value={stats.upcoming}
                styles={{ content: { color: '#3f8600' } }}
              />
            </Card>
          </Col>
          <Col xs={24} sm={6}>
            <Card>
              <Statistic
                title={t('activities.stats.past')}
                value={stats.past}
                styles={{ content: { color: '#cf1322' } }}
              />
            </Card>
          </Col>
          <Col xs={24} sm={6}>
            <Card>
              <Statistic
                title={t('activities.stats.ongoing')}
                value={stats.byStatus.ongoing}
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
            key: 'activities',
            label: t('activities.tabs.activities'),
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
                      placeholder={t('activities.filters.type')}
                      style={{ width: 180 }}
                      allowClear
                      showSearch
                      value={typeFilter}
                      onChange={setTypeFilter}
                      options={activityTypes?.map((type) => ({ label: type.libelle, value: type.code }))}
                    />
                    <Select
                      placeholder={t('activities.filters.unit')}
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
                      placeholder={t('activities.filters.status')}
                      style={{ width: 130 }}
                      allowClear
                      value={statusFilter}
                      onChange={setStatusFilter}
                      options={STATUS_OPTIONS}
                    />
                  </Space>
                  <Button
                    type="primary"
                    icon={<PlusOutlined />}
                    onClick={() => handleOpenActivityModal()}
                  >
                    {t('activities.new')}
                  </Button>
                </div>

                {/* Table */}
                <Table
                  columns={activityColumns}
                  dataSource={activitiesResponse?.data}
                  rowKey="code"
                  loading={isLoading}
                  pagination={{
                    current: page,
                    pageSize,
                    total: activitiesResponse?.meta.total,
                    showSizeChanger: true,
                    showTotal: (total) => t('activities.total', { count: total }),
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
            label: t('activities.tabs.types'),
            children: (
              <div className="space-y-4">
                <div className="flex justify-end">
                  <Button
                    type="primary"
                    icon={<PlusOutlined />}
                    onClick={() => handleOpenTypeModal()}
                  >
                    {t('activities.newType')}
                  </Button>
                </div>

                <Table
                  columns={typeColumns}
                  dataSource={activityTypes}
                  rowKey="code"
                  pagination={{
                    pageSize: 10,
                    showSizeChanger: true,
                    showTotal: (total) => t('activities.totalTypes', { count: total }),
                  }}
                />
              </div>
            ),
          },
        ]}
      />

      {/* Activity Modal */}
      <Modal
        title={editingActivity ? t('activities.edit') : t('activities.new')}
        open={isActivityModalOpen}
        onCancel={handleCloseActivityModal}
        footer={null}
        width={800}
      >
        <Form
          form={activityForm}
          layout="vertical"
          onFinish={handleSubmitActivity}
          autoComplete="off"
        >
          <Form.Item label={t('activities.fields.photo')} name="image_url">
            <ImageUpload />
          </Form.Item>

          <Row gutter={16}>
            <Col span={12}>
              <Form.Item
                label={t('activities.fields.name')}
                name="libelle"
                rules={[{ required: true, message: t('activities.rules.name') }]}
              >
                <Input placeholder={t('activities.placeholders.name')} />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item label={t('activities.fields.date')} name="date_activite">
                <DatePicker style={{ width: '100%' }} format="YYYY-MM-DD" />
              </Form.Item>
            </Col>
          </Row>

          <Form.Item label={t('activities.fields.description')} name="description">
            <TextArea rows={3} placeholder={t('activities.placeholders.description')} />
          </Form.Item>

          <Row gutter={16}>
            <Col span={8}>
              <Form.Item label={t('activities.fields.frequency')} name="frequence">
                <Select placeholder={t('activities.placeholders.select')} options={FREQUENCIES} />
              </Form.Item>
            </Col>
            <Col span={8}>
              <Form.Item label={t('activities.fields.start')} name="date_debut">
                <DatePicker style={{ width: '100%' }} format="YYYY-MM-DD" />
              </Form.Item>
            </Col>
            <Col span={8}>
              <Form.Item label={t('activities.fields.end')} name="date_fin">
                <DatePicker style={{ width: '100%' }} format="YYYY-MM-DD" />
              </Form.Item>
            </Col>
          </Row>

          <Row gutter={16}>
            <Col span={12}>
              <Form.Item label={t('activities.fields.status')} name="statut" initialValue={1}>
                <Select placeholder={t('activities.placeholders.select')} options={STATUS_OPTIONS} />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item label={t('activities.fields.place')} name="lieu">
                <Input placeholder={t('activities.placeholders.place')} />
              </Form.Item>
            </Col>
          </Row>

          <Row gutter={16}>
            <Col span={12}>
              <Form.Item
                label={t('activities.fields.unit')}
                name="code_unite_ecclesiale"
                rules={[{ required: true, message: t('activities.rules.unit') }]}
              >
                <Select
                  placeholder={t('activities.placeholders.select')}
                  showSearch
                  options={unitsResponse?.data.map((u) => ({
                    label: u.libelle,
                    value: u.code,
                  }))}
                />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item label={t('activities.fields.type')} name="code_type_activite">
                <Select
                  placeholder={t('activities.placeholders.select')}
                  showSearch
                  allowClear
                  options={activityTypes?.map((type) => ({
                    label: type.libelle,
                    value: type.code,
                  }))}
                />
              </Form.Item>
            </Col>
          </Row>

          <Form.Item style={{ marginBottom: 0, marginTop: 24 }}>
            <Space style={{ width: '100%', justifyContent: 'flex-end' }}>
              <Button onClick={handleCloseActivityModal}>{t('common.cancel')}</Button>
              <Button
                type="primary"
                htmlType="submit"
                loading={createActivity.isPending || updateActivity.isPending}
              >
                {editingActivity ? t('common.edit') : t('common.create')}
              </Button>
            </Space>
          </Form.Item>
        </Form>
      </Modal>

      {/* Activity Type Modal */}
      <Modal
        title={editingType ? t('activities.editType') : t('activities.newTypeFull')}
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
            label={t('activities.fields.name')}
            name="libelle"
            rules={[{ required: true, message: t('activities.rules.name') }]}
          >
            <Input placeholder={t('activities.placeholders.name')} />
          </Form.Item>

          <Form.Item label={t('activities.fields.description')} name="description">
            <TextArea rows={4} placeholder={t('activities.placeholders.typeDescription')} />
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
