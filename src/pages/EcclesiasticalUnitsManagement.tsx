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
  InputNumber,
  DatePicker,
  Card,
  Row,
  Col,
  Statistic,
} from 'antd';
import {
  PlusOutlined,
  EditOutlined,
  DeleteOutlined,
  SearchOutlined,
  BankOutlined,
  EnvironmentOutlined,
} from '@ant-design/icons';
import type { ColumnsType } from 'antd/es/table';
import {
  useEcclesiasticalUnits,
  useCreateEcclesiasticalUnit,
  useUpdateEcclesiasticalUnit,
  useDeleteEcclesiasticalUnit,
  useEcclesiasticalUnitsStats,
} from '../lib/hooks/useEcclesiasticalUnits';
import type { EcclesiasticalUnit } from '../lib/api/ecclesiasticalUnits';
import dayjs from 'dayjs';
import { useTranslation } from 'react-i18next';
import { currentLocale } from '../i18n';
import { ImageUpload, ImageThumb } from '../components/ImageUpload';

const { Title, Text } = Typography;
const { TextArea } = Input;

const UNIT_TYPE_CODES = [1, 2, 3, 4];

export function EcclesiasticalUnitsManagement() {
  const { t } = useTranslation();
  const UNIT_TYPES = UNIT_TYPE_CODES.map((value) => ({ value, label: t(`units.types.${value}`) }));
  const [searchTerm, setSearchTerm] = useState('');
  const [typeFilter, setTypeFilter] = useState<number | undefined>();
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  const { data: unitsResponse, isLoading } = useEcclesiasticalUnits({
    search: searchTerm || undefined,
    code_type: typeFilter,
    page,
    limit: pageSize,
  });

  const { data: stats } = useEcclesiasticalUnitsStats();
  const createUnit = useCreateEcclesiasticalUnit();
  const updateUnit = useUpdateEcclesiasticalUnit();
  const deleteUnit = useDeleteEcclesiasticalUnit();

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingUnit, setEditingUnit] = useState<EcclesiasticalUnit | null>(null);
  const [form] = Form.useForm();

  const handleOpenModal = (unit?: EcclesiasticalUnit) => {
    if (unit) {
      setEditingUnit(unit);
      form.setFieldsValue({
        libelle: unit.libelle,
        image_url: unit.image_url || '',
        description: unit.description,
        titre: unit.titre,
        adresse: unit.adresse,
        code_type: unit.code_type,
        longitude: unit.longitude ? parseFloat(unit.longitude) : undefined,
        latitude: unit.latitude ? parseFloat(unit.latitude) : undefined,
        altitude: unit.altitude ? parseFloat(unit.altitude) : undefined,
        fidele: unit.fidele,
        date_creation_unite: unit.date_creation_unite ? dayjs(unit.date_creation_unite) : undefined,
        statut_canonique: unit.statut_canonique,
        code_unite_parent: unit.code_unite_parent,
        activite: unit.activite,
      });
    } else {
      setEditingUnit(null);
      form.resetFields();
    }
    setIsModalOpen(true);
  };

  const handleCloseModal = () => {
    setIsModalOpen(false);
    setEditingUnit(null);
    form.resetFields();
  };

  const handleSubmit = async (values: any) => {
    try {
      const unitData = {
        ...values,
        image_url: values.image_url || '',
        date_creation_unite: values.date_creation_unite
          ? values.date_creation_unite.format('YYYY-MM-DD')
          : undefined,
      };

      if (editingUnit) {
        await updateUnit.mutateAsync({
          id: editingUnit.code,
          data: unitData,
        });
        message.success(t('units.updated'));
      } else {
        await createUnit.mutateAsync(unitData);
        message.success(t('units.created'));
      }
      handleCloseModal();
    } catch (error: any) {
      message.error(error.response?.data?.message || t('common.error'));
    }
  };

  const handleDelete = (unit: EcclesiasticalUnit) => {
    Modal.confirm({
      title: t('common.confirmDeleteTitle'),
      content: t('units.deleteConfirm', { name: unit.libelle }),
      okText: t('common.deleteOk'),
      okType: 'danger',
      cancelText: t('common.cancel'),
      async onOk() {
        try {
          await deleteUnit.mutateAsync(unit.code);
          message.success(t('units.deleted'));
        } catch (error: any) {
          message.error(
            error.response?.data?.message || t('units.deleteError')
          );
        }
      },
    });
  };

  const getUnitTypeLabel = (code?: number) => {
    return UNIT_TYPES.find((type) => type.value === code)?.label || t('common.notSet');
  };

  const columns: ColumnsType<EcclesiasticalUnit> = [
    {
      title: t('common.image'),
      dataIndex: 'image_url',
      key: 'image_url',
      width: 72,
      render: (imageUrl: string | null) => <ImageThumb value={imageUrl} />,
    },
    {
      title: t('units.cols.name'),
      dataIndex: 'libelle',
      key: 'libelle',
      render: (libelle: string, record) => (
        <Space>
          <BankOutlined style={{ color: '#1677ff' }} />
          <div>
            <Text strong>{libelle}</Text>
            {record.titre && (
              <div>
                <Text type="secondary" style={{ fontSize: 12 }}>
                  {record.titre}
                </Text>
              </div>
            )}
          </div>
        </Space>
      ),
    },
    {
      title: t('units.cols.type'),
      dataIndex: 'code_type',
      key: 'code_type',
      render: (code_type: number) => (
        <Tag color="blue">{getUnitTypeLabel(code_type)}</Tag>
      ),
    },
    {
      title: t('units.cols.address'),
      dataIndex: 'adresse',
      key: 'adresse',
      render: (adresse: string) => adresse || '-',
    },
    {
      title: t('units.cols.canonicalStatus'),
      dataIndex: 'statut_canonique',
      key: 'statut_canonique',
      render: (statut: string) => statut || '-',
    },
    {
      title: t('units.cols.location'),
      key: 'location',
      render: (_, record) => {
        if (record.latitude && record.longitude) {
          return (
            <Space size="small">
              <EnvironmentOutlined />
              <Text style={{ fontSize: 12 }}>
                {parseFloat(record.latitude).toFixed(4)}, {parseFloat(record.longitude).toFixed(4)}
              </Text>
            </Space>
          );
        }
        return '-';
      },
    },
    {
      title: t('units.cols.createdAt'),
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
            {t('units.title')}
          </Title>
          <Text type="secondary">{t('units.subtitle')}</Text>
        </div>
        <Button type="primary" icon={<PlusOutlined />} onClick={() => handleOpenModal()}>
          {t('units.new')}
        </Button>
      </div>

      {/* Statistics */}
      {stats && (
        <Row gutter={16}>
          <Col xs={24} sm={8}>
            <Card>
              <Statistic
                title={t('units.stats.total')}
                value={typeof stats.total === 'number' ? stats.total : 0}
                prefix={<BankOutlined />}
              />
            </Card>
          </Col>
          <Col xs={24} sm={8}>
            <Card>
              <Statistic
                title={t('units.stats.dioceses')}
                value={typeof stats.byType === 'object' && stats.byType ? (stats.byType[1] || stats.byType['1'] || 0) : 0}
                styles={{ content: { color: '#3f8600' } }}
              />
            </Card>
          </Col>
          <Col xs={24} sm={8}>
            <Card>
              <Statistic
                title={t('units.stats.parishes')}
                value={typeof stats.byType === 'object' && stats.byType ? (stats.byType[2] || stats.byType['2'] || 0) : 0}
                styles={{ content: { color: '#1677ff' } }}
              />
            </Card>
          </Col>
        </Row>
      )}

      {/* Filters */}
      <Space style={{ width: '100%' }} orientation="vertical">
        <Space>
          <Input
            size="large"
            placeholder={t('common.search')}
            prefix={<SearchOutlined />}
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            style={{ width: 300 }}
          />
          <Select
            size="large"
            placeholder={t('units.typeFilter')}
            style={{ width: 200 }}
            allowClear
            value={typeFilter}
            onChange={setTypeFilter}
            options={UNIT_TYPES}
          />
        </Space>
      </Space>

      {/* Units Table */}
      <Table
        columns={columns}
        dataSource={unitsResponse?.data}
        rowKey="code"
        loading={isLoading}
        // Units carry a `children` array (hierarchy); don't render them as an expandable tree here.
        expandable={{ childrenColumnName: '__no_children__' }}
        pagination={{
          current: page,
          pageSize,
          total: unitsResponse?.meta.total,
          showSizeChanger: true,
          showTotal: (total) => t('units.total', { count: total }),
          onChange: (newPage, newPageSize) => {
            setPage(newPage);
            setPageSize(newPageSize);
          },
        }}
      />

      {/* Create/Edit Modal */}
      <Modal
        title={editingUnit ? t('units.edit') : t('units.newFull')}
        open={isModalOpen}
        onCancel={handleCloseModal}
        footer={null}
        width={800}
      >
        <Form form={form} layout="vertical" onFinish={handleSubmit} autoComplete="off">
          <Form.Item label={t('units.fields.photo')} name="image_url">
            <ImageUpload />
          </Form.Item>

          <Row gutter={16}>
            <Col span={12}>
              <Form.Item
                label={t('units.fields.name')}
                name="libelle"
                rules={[{ required: true, message: t('units.rules.name') }]}
              >
                <Input placeholder={t('units.placeholders.name')} />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item label={t('units.fields.title')} name="titre">
                <Input placeholder={t('units.placeholders.title')} />
              </Form.Item>
            </Col>
          </Row>

          <Form.Item label={t('units.fields.description')} name="description">
            <TextArea rows={3} placeholder={t('units.placeholders.description')} />
          </Form.Item>

          <Row gutter={16}>
            <Col span={12}>
              <Form.Item label={t('units.fields.type')} name="code_type">
                <Select placeholder={t('units.placeholders.type')} options={UNIT_TYPES} />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item label={t('units.fields.canonicalStatus')} name="statut_canonique">
                <Input placeholder={t('units.placeholders.canonicalStatus')} />
              </Form.Item>
            </Col>
          </Row>

          <Form.Item label={t('units.fields.address')} name="adresse">
            <Input placeholder={t('units.placeholders.address')} />
          </Form.Item>

          <Row gutter={16}>
            <Col span={8}>
              <Form.Item
                label={t('units.fields.latitude')}
                name="latitude"
                rules={[
                  { type: 'number', min: -90, max: 90, message: t('units.rules.latitude') },
                ]}
              >
                <InputNumber style={{ width: '100%' }} placeholder="4.0511" step={0.0001} />
              </Form.Item>
            </Col>
            <Col span={8}>
              <Form.Item
                label={t('units.fields.longitude')}
                name="longitude"
                rules={[
                  { type: 'number', min: -180, max: 180, message: t('units.rules.longitude') },
                ]}
              >
                <InputNumber style={{ width: '100%' }} placeholder="9.7679" step={0.0001} />
              </Form.Item>
            </Col>
            <Col span={8}>
              <Form.Item label={t('units.fields.altitude')} name="altitude">
                <InputNumber style={{ width: '100%' }} placeholder="750" />
              </Form.Item>
            </Col>
          </Row>

          <Row gutter={16}>
            <Col span={12}>
              <Form.Item label={t('units.fields.faithful')} name="fidele">
                <Input placeholder={t('units.placeholders.faithful')} />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item label={t('units.fields.foundedOn')} name="date_creation_unite">
                <DatePicker style={{ width: '100%' }} format="YYYY-MM-DD" />
              </Form.Item>
            </Col>
          </Row>

          <Form.Item label={t('units.fields.parent')} name="code_unite_parent">
            <Select
              placeholder={t('units.placeholders.parent')}
              allowClear
              showSearch
              options={unitsResponse?.data
                .filter((u) => u.code !== editingUnit?.code)
                .map((u) => ({
                  label: `${u.libelle} (${getUnitTypeLabel(u.code_type)})`,
                  value: u.code,
                }))}
            />
          </Form.Item>

          <Form.Item label={t('units.fields.activities')} name="activite">
            <TextArea rows={2} placeholder={t('units.placeholders.activities')} />
          </Form.Item>

          <Form.Item style={{ marginBottom: 0, marginTop: 24 }}>
            <Space style={{ width: '100%', justifyContent: 'flex-end' }}>
              <Button onClick={handleCloseModal}>{t('common.cancel')}</Button>
              <Button
                type="primary"
                htmlType="submit"
                loading={createUnit.isPending || updateUnit.isPending}
              >
                {editingUnit ? t('common.edit') : t('common.create')}
              </Button>
            </Space>
          </Form.Item>
        </Form>
      </Modal>
    </div>
  );
}
