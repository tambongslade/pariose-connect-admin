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
  TimePicker,
  InputNumber,
  DatePicker,
} from 'antd';
import {
  PlusOutlined,
  EditOutlined,
  DeleteOutlined,
  SearchOutlined,
  ClockCircleOutlined,
  CalendarOutlined,
  HeartOutlined,
} from '@ant-design/icons';
import type { ColumnsType } from 'antd/es/table';
import {
  useCelebrations,
  useCreateCelebration,
  useUpdateCelebration,
  useDeleteCelebration,
  useCelebrationStats,
  useMassIntentions,
  useCreateMassIntention,
  useUpdateMassIntention,
  useDeleteMassIntention,
} from '../lib/hooks/useCelebrations';
import { useEcclesiasticalUnits } from '../lib/hooks/useEcclesiasticalUnits';
import type { Celebration, MassIntention } from '../lib/api/celebrations';
import dayjs from 'dayjs';
import { useTranslation } from 'react-i18next';
import { currentLocale } from '../i18n';

const { Title, Text } = Typography;
const { TextArea } = Input;

const CELEBRATION_TYPE_VALUES = [
  { value: 'regular', color: 'blue' },
  { value: 'special', color: 'purple' },
  { value: 'feast', color: 'gold' },
  { value: 'wedding', color: 'pink' },
  { value: 'funeral', color: 'default' },
  { value: 'baptism', color: 'cyan' },
];

const FREQUENCY_VALUES = ['daily', 'weekly', 'monthly', 'yearly', 'once'];

export function CelebrationsManagement() {
  const { t } = useTranslation();
  const CELEBRATION_TYPES = CELEBRATION_TYPE_VALUES.map((type) => ({
    ...type,
    label: t(`celebrations.types.${type.value}`),
  }));
  const FREQUENCIES = FREQUENCY_VALUES.map((value) => ({ value, label: t(`celebrations.frequencies.${value}`) }));
  const [activeTab, setActiveTab] = useState('celebrations');
  const [searchTerm, setSearchTerm] = useState('');
  const [typeFilter, setTypeFilter] = useState<string | undefined>();
  const [unitFilter, setUnitFilter] = useState<number | undefined>();
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  const { data: celebrationsResponse, isLoading } = useCelebrations({
    search: searchTerm || undefined,
    code_type: typeFilter,
    code_unite_ecclesiale: unitFilter,
    page,
    limit: pageSize,
  });

  const { data: unitsResponse } = useEcclesiasticalUnits({ limit: 100 });
  const { data: stats } = useCelebrationStats();
  const { data: massIntentions } = useMassIntentions();

  const createCelebration = useCreateCelebration();
  const updateCelebration = useUpdateCelebration();
  const deleteCelebration = useDeleteCelebration();

  const createIntention = useCreateMassIntention();
  const updateIntention = useUpdateMassIntention();
  const deleteIntention = useDeleteMassIntention();

  const [isCelebrationModalOpen, setIsCelebrationModalOpen] = useState(false);
  const [isIntentionModalOpen, setIsIntentionModalOpen] = useState(false);
  const [editingCelebration, setEditingCelebration] = useState<Celebration | null>(null);
  const [editingIntention, setEditingIntention] = useState<MassIntention | null>(null);
  const [celebrationForm] = Form.useForm();
  const [intentionForm] = Form.useForm();

  const getTypeTag = (type?: string) => {
    const typeConfig = CELEBRATION_TYPES.find((c) => c.value === type);
    return typeConfig || { label: t('common.notSet'), color: 'default' };
  };

  const getFrequencyLabel = (granularite?: string) => {
    return FREQUENCIES.find((f) => f.value === granularite)?.label || t('common.notSet');
  };

  // Celebration handlers
  const handleOpenCelebrationModal = (celebration?: Celebration) => {
    if (celebration) {
      setEditingCelebration(celebration);
      celebrationForm.setFieldsValue({
        libelle: celebration.libelle,
        granularite: celebration.granularite,
        code_horaire: celebration.code_horaire ? dayjs(celebration.code_horaire, 'HH:mm') : undefined,
        code_type: celebration.code_type,
        code_unite_ecclesiale: celebration.code_unite_ecclesiale,
      });
    } else {
      setEditingCelebration(null);
      celebrationForm.resetFields();
    }
    setIsCelebrationModalOpen(true);
  };

  const handleCloseCelebrationModal = () => {
    setIsCelebrationModalOpen(false);
    setEditingCelebration(null);
    celebrationForm.resetFields();
  };

  const handleSubmitCelebration = async (values: any) => {
    try {
      const celebrationData = {
        ...values,
        code_horaire: values.code_horaire ? values.code_horaire.format('HH:mm') : undefined,
      };

      if (editingCelebration) {
        await updateCelebration.mutateAsync({
          id: editingCelebration.code,
          data: celebrationData,
        });
        message.success(t('celebrations.updated'));
      } else {
        await createCelebration.mutateAsync(celebrationData);
        message.success(t('celebrations.created'));
      }
      handleCloseCelebrationModal();
    } catch (error: any) {
      message.error(error.response?.data?.message || t('common.error'));
    }
  };

  const handleDeleteCelebration = (celebration: Celebration) => {
    Modal.confirm({
      title: t('common.confirmDeleteTitle'),
      content: t('celebrations.deleteConfirm', { name: celebration.libelle }),
      okText: t('common.deleteOk'),
      okType: 'danger',
      cancelText: t('common.cancel'),
      async onOk() {
        try {
          await deleteCelebration.mutateAsync(celebration.code);
          message.success(t('celebrations.deleted'));
        } catch (error: any) {
          message.error(error.response?.data?.message || t('celebrations.deleteError'));
        }
      },
    });
  };

  // Mass Intention handlers
  const handleOpenIntentionModal = (intention?: MassIntention) => {
    if (intention) {
      setEditingIntention(intention);
      intentionForm.setFieldsValue({
        intention_messe: intention.intention_messe,
        code_celebration_eucharistique: intention.code_celebration_eucharistique,
        montant_verse: intention.montant_verse ? parseFloat(intention.montant_verse) : undefined,
        date_versement: intention.date_versement ? dayjs(intention.date_versement) : undefined,
      });
    } else {
      setEditingIntention(null);
      intentionForm.resetFields();
    }
    setIsIntentionModalOpen(true);
  };

  const handleCloseIntentionModal = () => {
    setIsIntentionModalOpen(false);
    setEditingIntention(null);
    intentionForm.resetFields();
  };

  const handleSubmitIntention = async (values: any) => {
    try {
      const intentionData = {
        ...values,
        date_versement: values.date_versement ? values.date_versement.format('YYYY-MM-DD') : undefined,
      };

      if (editingIntention) {
        await updateIntention.mutateAsync({
          id: editingIntention.code,
          data: intentionData,
        });
        message.success(t('celebrations.intentionUpdated'));
      } else {
        await createIntention.mutateAsync(intentionData);
        message.success(t('celebrations.intentionCreated'));
      }
      handleCloseIntentionModal();
    } catch (error: any) {
      message.error(error.response?.data?.message || t('common.error'));
    }
  };

  const handleDeleteIntention = (intention: MassIntention) => {
    Modal.confirm({
      title: t('common.confirmDeleteTitle'),
      content: t('celebrations.intentionDeleteConfirm'),
      okText: t('common.deleteOk'),
      okType: 'danger',
      cancelText: t('common.cancel'),
      async onOk() {
        try {
          await deleteIntention.mutateAsync(intention.code);
          message.success(t('celebrations.intentionDeleted'));
        } catch (error: any) {
          message.error(error.response?.data?.message || t('celebrations.intentionDeleteError'));
        }
      },
    });
  };

  const celebrationColumns: ColumnsType<Celebration> = [
    {
      title: t('celebrations.cols.name'),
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
      title: t('celebrations.cols.type'),
      dataIndex: 'code_type',
      key: 'code_type',
      render: (code_type: string) => {
        const typeTag = getTypeTag(code_type);
        return <Tag color={typeTag.color}>{typeTag.label}</Tag>;
      },
    },
    {
      title: t('celebrations.cols.frequency'),
      dataIndex: 'granularite',
      key: 'granularite',
      render: (granularite: string) => getFrequencyLabel(granularite),
    },
    {
      title: t('celebrations.cols.time'),
      dataIndex: 'code_horaire',
      key: 'code_horaire',
      render: (code_horaire: string) => (
        code_horaire ? (
          <Space size="small">
            <ClockCircleOutlined />
            {code_horaire}
          </Space>
        ) : '-'
      ),
    },
    {
      title: t('celebrations.cols.unit'),
      key: 'unit',
      render: (_, record) => record.ecclesiasticalUnit?.libelle || '-',
    },
    {
      title: t('celebrations.cols.intentions'),
      key: 'intentions',
      render: (_, record) => (
        <Tag color="purple">{record.intentions?.length || 0}</Tag>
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
            onClick={() => handleOpenCelebrationModal(record)}
          />
          <Button
            type="text"
            danger
            icon={<DeleteOutlined />}
            onClick={() => handleDeleteCelebration(record)}
          />
        </Space>
      ),
    },
  ];

  const intentionColumns: ColumnsType<MassIntention> = [
    {
      title: t('celebrations.cols.intention'),
      dataIndex: 'intention_messe',
      key: 'intention_messe',
      render: (intention: string) => (
        <Space>
          <HeartOutlined style={{ color: '#ff4d4f' }} />
          <Text>{intention}</Text>
        </Space>
      ),
    },
    {
      title: t('celebrations.cols.requester'),
      key: 'demandeur',
      render: (_, record) =>
        record.nom_demandeur ? (
          <div>
            <Text>{record.nom_demandeur}</Text>
            {record.contact_demandeur && (
              <div>
                <Text type="secondary" style={{ fontSize: 12 }}>{record.contact_demandeur}</Text>
              </div>
            )}
          </div>
        ) : '-',
    },
    {
      title: t('celebrations.cols.celebration'),
      key: 'celebration',
      render: (_, record) =>
        record.celebration?.libelle ||
        (record.type_celebration && ['PROCHAINE', 'DOMINICALE', 'NEUVAINE'].includes(record.type_celebration)
          ? t(`celebrations.celebrationKinds.${record.type_celebration}`)
          : '-'),
    },
    {
      title: t('celebrations.cols.payment'),
      dataIndex: 'statut_paiement',
      key: 'statut_paiement',
      render: (s?: string) =>
        s === 'PAYE' ? (
          <Tag color="green">{t('celebrations.paymentStatus.PAYE')}</Tag>
        ) : s === 'EN_ATTENTE' ? (
          <Tag color="orange">{t('celebrations.paymentStatus.EN_ATTENTE')}</Tag>
        ) : (
          <Tag>{t('celebrations.paymentStatus.NON_PAYE')}</Tag>
        ),
    },
    {
      title: t('celebrations.cols.amount'),
      dataIndex: 'montant_verse',
      key: 'montant_verse',
      render: (montant: string) => montant ? t('celebrations.currency', { amount: parseFloat(montant).toLocaleString(currentLocale()) }) : '-',
    },
    {
      title: t('celebrations.cols.paymentDate'),
      dataIndex: 'date_versement',
      key: 'date_versement',
      render: (date: string) => date ? new Date(date).toLocaleDateString(currentLocale()) : '-',
    },
    {
      title: t('celebrations.cols.createdBy'),
      key: 'creator',
      render: (_, record) => {
        const creator = record.creator;
        return creator ? `${creator.prenoms} ${creator.noms}` : '-';
      },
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
            onClick={() => handleOpenIntentionModal(record)}
          />
          <Button
            type="text"
            danger
            icon={<DeleteOutlined />}
            onClick={() => handleDeleteIntention(record)}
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
            {t('celebrations.title')}
          </Title>
          <Text type="secondary">{t('celebrations.subtitle')}</Text>
        </div>
      </div>

      {/* Statistics */}
      {stats && (
        <Row gutter={16}>
          <Col xs={24} sm={6}>
            <Card>
              <Statistic
                title={t('celebrations.stats.total')}
                value={stats.total}
                prefix={<CalendarOutlined />}
              />
            </Card>
          </Col>
          <Col xs={24} sm={6}>
            <Card>
              <Statistic
                title={t('celebrations.stats.upcoming')}
                value={stats.upcoming}
                styles={{ content: { color: '#3f8600' } }}
              />
            </Card>
          </Col>
          <Col xs={24} sm={6}>
            <Card>
              <Statistic
                title={t('celebrations.stats.past')}
                value={stats.past}
                styles={{ content: { color: '#cf1322' } }}
              />
            </Card>
          </Col>
          <Col xs={24} sm={6}>
            <Card>
              <Statistic
                title={t('celebrations.stats.intentions')}
                value={massIntentions?.length || 0}
                prefix={<HeartOutlined />}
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
            key: 'celebrations',
            label: t('celebrations.tabs.celebrations'),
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
                      placeholder={t('celebrations.filters.type')}
                      style={{ width: 150 }}
                      allowClear
                      value={typeFilter}
                      onChange={setTypeFilter}
                      options={CELEBRATION_TYPES.map((c) => ({ label: c.label, value: c.value }))}
                    />
                    <Select
                      placeholder={t('celebrations.filters.unit')}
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
                  <Button
                    type="primary"
                    icon={<PlusOutlined />}
                    onClick={() => handleOpenCelebrationModal()}
                  >
                    {t('celebrations.new')}
                  </Button>
                </div>

                {/* Table */}
                <Table
                  columns={celebrationColumns}
                  dataSource={celebrationsResponse?.data}
                  rowKey="code"
                  loading={isLoading}
                  pagination={{
                    current: page,
                    pageSize,
                    total: celebrationsResponse?.meta.total,
                    showSizeChanger: true,
                    showTotal: (total) => t('celebrations.total', { count: total }),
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
            key: 'intentions',
            label: t('celebrations.tabs.intentions'),
            children: (
              <div className="space-y-4">
                <div className="flex justify-end">
                  <Button
                    type="primary"
                    icon={<PlusOutlined />}
                    onClick={() => handleOpenIntentionModal()}
                  >
                    {t('celebrations.newIntention')}
                  </Button>
                </div>

                <Table
                  columns={intentionColumns}
                  dataSource={massIntentions}
                  rowKey="code"
                  pagination={{
                    pageSize: 10,
                    showSizeChanger: true,
                    showTotal: (total) => t('celebrations.totalIntentions', { count: total }),
                  }}
                />
              </div>
            ),
          },
        ]}
      />

      {/* Celebration Modal */}
      <Modal
        title={editingCelebration ? t('celebrations.edit') : t('celebrations.new')}
        open={isCelebrationModalOpen}
        onCancel={handleCloseCelebrationModal}
        footer={null}
        width={700}
      >
        <Form
          form={celebrationForm}
          layout="vertical"
          onFinish={handleSubmitCelebration}
          autoComplete="off"
        >
          <Row gutter={16}>
            <Col span={12}>
              <Form.Item
                label={t('celebrations.fields.name')}
                name="libelle"
                rules={[{ required: true, message: t('celebrations.rules.name') }]}
              >
                <Input placeholder={t('celebrations.placeholders.name')} />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item label={t('celebrations.fields.time')} name="code_horaire">
                <TimePicker style={{ width: '100%' }} format="HH:mm" />
              </Form.Item>
            </Col>
          </Row>

          <Row gutter={16}>
            <Col span={12}>
              <Form.Item label={t('celebrations.fields.type')} name="code_type">
                <Select
                  placeholder={t('celebrations.placeholders.type')}
                  options={CELEBRATION_TYPES.map((c) => ({ label: c.label, value: c.value }))}
                />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item label={t('celebrations.fields.frequency')} name="granularite">
                <Select placeholder={t('celebrations.placeholders.frequency')} options={FREQUENCIES} />
              </Form.Item>
            </Col>
          </Row>

          <Form.Item
            label={t('celebrations.fields.unit')}
            name="code_unite_ecclesiale"
            rules={[{ required: true, message: t('celebrations.rules.unit') }]}
          >
            <Select
              placeholder={t('celebrations.placeholders.unit')}
              showSearch
              options={unitsResponse?.data.map((u) => ({
                label: u.libelle,
                value: u.code,
              }))}
            />
          </Form.Item>

          <Form.Item style={{ marginBottom: 0, marginTop: 24 }}>
            <Space style={{ width: '100%', justifyContent: 'flex-end' }}>
              <Button onClick={handleCloseCelebrationModal}>{t('common.cancel')}</Button>
              <Button
                type="primary"
                htmlType="submit"
                loading={createCelebration.isPending || updateCelebration.isPending}
              >
                {editingCelebration ? t('common.edit') : t('common.create')}
              </Button>
            </Space>
          </Form.Item>
        </Form>
      </Modal>

      {/* Mass Intention Modal */}
      <Modal
        title={editingIntention ? t('celebrations.editIntention') : t('celebrations.newIntentionFull')}
        open={isIntentionModalOpen}
        onCancel={handleCloseIntentionModal}
        footer={null}
        width={600}
      >
        <Form
          form={intentionForm}
          layout="vertical"
          onFinish={handleSubmitIntention}
          autoComplete="off"
        >
          <Form.Item
            label={t('celebrations.fields.celebration')}
            name="code_celebration_eucharistique"
            rules={[{ required: true, message: t('celebrations.rules.celebration') }]}
          >
            <Select
              placeholder={t('celebrations.placeholders.celebration')}
              showSearch
              options={celebrationsResponse?.data.map((c) => ({
                label: `${c.libelle} - ${c.code_horaire || ''}`,
                value: c.code,
              }))}
            />
          </Form.Item>

          <Form.Item
            label={t('celebrations.fields.intention')}
            name="intention_messe"
            rules={[{ required: true, message: t('celebrations.rules.intention') }]}
          >
            <TextArea
              rows={3}
              placeholder={t('celebrations.placeholders.intention')}
            />
          </Form.Item>

          <Row gutter={16}>
            <Col span={12}>
              <Form.Item label={t('celebrations.fields.amount')} name="montant_verse">
                <InputNumber
                  style={{ width: '100%' }}
                  min={0}
                  placeholder="5000"
                />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item label={t('celebrations.fields.paymentDate')} name="date_versement">
                <DatePicker style={{ width: '100%' }} format="YYYY-MM-DD" />
              </Form.Item>
            </Col>
          </Row>

          <Form.Item style={{ marginBottom: 0, marginTop: 24 }}>
            <Space style={{ width: '100%', justifyContent: 'flex-end' }}>
              <Button onClick={handleCloseIntentionModal}>{t('common.cancel')}</Button>
              <Button
                type="primary"
                htmlType="submit"
                loading={createIntention.isPending || updateIntention.isPending}
              >
                {editingIntention ? t('common.edit') : t('common.create')}
              </Button>
            </Space>
          </Form.Item>
        </Form>
      </Modal>
    </div>
  );
}
