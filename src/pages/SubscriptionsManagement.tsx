import { useState } from 'react';
import {
  Button,
  Card,
  Col,
  Form,
  Input,
  InputNumber,
  Modal,
  Row,
  Select,
  Space,
  Statistic,
  Switch,
  Table,
  Tabs,
  Tag,
  Typography,
  message,
  Alert,
} from 'antd';
import { EditOutlined, PlusOutlined } from '@ant-design/icons';
import type { ColumnsType } from 'antd/es/table';
import dayjs from 'dayjs';
import {
  usePayments,
  usePlans,
  useSavePlan,
  useSubscriptions,
  useSubscriptionStats,
  useTogglePlan,
} from '../lib/hooks/useV03';
import { useEcclesiasticalUnits } from '../lib/hooks/useEcclesiasticalUnits';
import type { Payment, Subscription, SubscriptionPlan } from '../lib/api/subscriptions';
import { useTranslation } from 'react-i18next';
import i18n, { currentLocale } from '../i18n';

const { Title, Text } = Typography;

const fcfa = (n: number) =>
  i18n.t('subscriptions.currency', { amount: Number(n).toLocaleString(currentLocale()) });
const userName = (u?: { prenoms?: string; noms?: string; username?: string; email?: string } | null) =>
  u ? `${u.prenoms ?? ''} ${u.noms ?? ''}`.trim() || u.email || u.username : '-';

/** Status code -> tag color; labels come from `subscriptions.subStatus.*` / `subscriptions.payStatus.*`. */
const SUB_STATUS_COLORS: Record<string, string> = {
  ACTIF: 'green',
  EXPIRE: 'orange',
  GRATUIT: 'default',
  ANNULE: 'red',
};

const PAY_STATUS_COLORS: Record<string, string> = {
  REUSSI: 'green',
  EN_ATTENTE: 'orange',
  ECHOUE: 'red',
};

function SubscribersTab() {
  const { t } = useTranslation();
  const subLabel = (code: string) => (code in SUB_STATUS_COLORS ? t(`subscriptions.subStatus.${code}`) : code);
  const [unit, setUnit] = useState<number>();
  const [statut, setStatut] = useState<string>();
  const [page, setPage] = useState(1);
  const { data: units } = useEcclesiasticalUnits({ limit: 100 });
  const { data, isLoading } = useSubscriptions({ code_unite_ecclesiale: unit, statut, page, limit: 20 });

  const columns: ColumnsType<Subscription> = [
    { title: t('subscriptions.subscribers.subscriber'), key: 'user', render: (_, s) => (
      <div>
        <Text strong>{userName(s.utilisateur)}</Text>
        <div><Text type="secondary" style={{ fontSize: 12 }}>{s.utilisateur?.email ?? s.utilisateur?.contact_1}</Text></div>
      </div>
    ) },
    { title: t('subscriptions.subscribers.parish'), key: 'unit', render: (_, s) => s.unite?.libelle ?? '-' },
    { title: t('subscriptions.subscribers.plan'), key: 'plan', render: (_, s) => s.formule?.libelle ?? '-' },
    { title: t('subscriptions.subscribers.status'), key: 'statut', render: (_, s) => <Tag color={SUB_STATUS_COLORS[s.statut]}>{subLabel(s.statut)}</Tag> },
    { title: t('subscriptions.subscribers.start'), dataIndex: 'date_debut', render: (d) => (d ? dayjs(d).format('DD/MM/YYYY') : '-') },
    { title: t('subscriptions.subscribers.end'), dataIndex: 'date_fin', render: (d) => (d ? dayjs(d).format('DD/MM/YYYY') : '-') },
    { title: t('subscriptions.subscribers.left'), key: 'left', render: (_, s) => (s.actif ? t('subscriptions.subscribers.daysLeft', { count: s.jours_restants }) : '-') },
  ];

  return (
    <Card
      title={
        <Space wrap>
          <Select
            allowClear
            placeholder={t('subscriptions.subscribers.allParishes')}
            style={{ width: 260 }}
            value={unit}
            onChange={(v) => { setUnit(v); setPage(1); }}
            options={units?.data?.map((u: any) => ({ value: u.code, label: u.libelle }))}
          />
          <Select
            allowClear
            placeholder={t('subscriptions.subscribers.allStatuses')}
            style={{ width: 180 }}
            value={statut}
            onChange={(v) => { setStatut(v); setPage(1); }}
            options={Object.keys(SUB_STATUS_COLORS).map((value) => ({ value, label: subLabel(value) }))}
          />
        </Space>
      }
    >
      <Table
        rowKey="code"
        columns={columns}
        dataSource={data?.data}
        loading={isLoading}
        pagination={{ current: page, pageSize: 20, total: data?.meta.total, onChange: setPage }}
      />
    </Card>
  );
}

function PlansTab() {
  const { t } = useTranslation();
  const { data: plans, isLoading } = usePlans();
  const save = useSavePlan();
  const toggle = useTogglePlan();
  const [editing, setEditing] = useState<SubscriptionPlan | null | undefined>(undefined);
  const [form] = Form.useForm();

  const open = (plan: SubscriptionPlan | null) => {
    setEditing(plan);
    form.resetFields();
    if (plan) form.setFieldsValue(plan);
    else form.setFieldsValue({ devise: 'XAF', actif: true, ordre: (plans?.length ?? 0) + 1 });
  };

  const submit = async (values: any) => {
    try {
      await save.mutateAsync({ code: editing?.code, data: values });
      message.success(t('subscriptions.plans.saved'));
      setEditing(undefined);
    } catch (e: any) {
      message.error(e.response?.data?.message || t('common.error'));
    }
  };

  const columns: ColumnsType<SubscriptionPlan> = [
    { title: t('subscriptions.plans.plan'), key: 'libelle', render: (_, p) => (
      <div><Text strong>{p.libelle}</Text><div><Text type="secondary" style={{ fontSize: 12 }}>{p.code_formule}</Text></div></div>
    ) },
    { title: t('subscriptions.plans.price'), key: 'montant', render: (_, p) => fcfa(p.montant) },
    { title: t('subscriptions.plans.duration'), dataIndex: 'duree_jours', render: (d) => t('subscriptions.plans.days', { count: d }) },
    { title: t('subscriptions.plans.description'), dataIndex: 'description' },
    { title: t('subscriptions.plans.active'), key: 'actif', render: (_, p) => (
      <Switch checked={p.actif} loading={toggle.isPending} onChange={(actif) => toggle.mutate({ code: p.code, actif })} />
    ) },
    { title: '', key: 'edit', render: (_, p) => <Button icon={<EditOutlined />} onClick={() => open(p)} /> },
  ];

  return (
    <Card extra={<Button type="primary" icon={<PlusOutlined />} onClick={() => open(null)}>{t('subscriptions.plans.new')}</Button>}>
      <Table rowKey="code" columns={columns} dataSource={plans} loading={isLoading} pagination={false} />
      <Modal
        open={editing !== undefined}
        title={editing ? t('subscriptions.plans.edit', { name: editing.libelle }) : t('subscriptions.plans.new')}
        onCancel={() => setEditing(undefined)}
        onOk={() => form.submit()}
        confirmLoading={save.isPending}
        okText={t('common.save')}
        cancelText={t('common.cancel')}
      >
        <Form form={form} layout="vertical" onFinish={submit}>
          <Form.Item name="code_formule" label={t('subscriptions.plans.code')} rules={[{ required: true, message: t('common.required') }]}>
            <Input disabled={!!editing} placeholder="MENSUEL" />
          </Form.Item>
          <Form.Item name="libelle" label={t('subscriptions.plans.label')} rules={[{ required: true, message: t('common.required') }]}>
            <Input />
          </Form.Item>
          <Form.Item name="description" label={t('subscriptions.plans.description')}>
            <Input.TextArea rows={2} />
          </Form.Item>
          <Row gutter={12}>
            <Col span={8}>
              <Form.Item name="montant" label={t('subscriptions.plans.priceField')} rules={[{ required: true, message: t('common.required') }]}>
                <InputNumber min={0} step={100} style={{ width: '100%' }} />
              </Form.Item>
            </Col>
            <Col span={8}>
              <Form.Item name="duree_jours" label={t('subscriptions.plans.durationField')} rules={[{ required: true, message: t('common.required') }]}>
                <InputNumber min={1} style={{ width: '100%' }} />
              </Form.Item>
            </Col>
            <Col span={8}>
              <Form.Item name="ordre" label={t('subscriptions.plans.order')}>
                <InputNumber min={0} style={{ width: '100%' }} />
              </Form.Item>
            </Col>
          </Row>
          <Form.Item name="devise" hidden><Input /></Form.Item>
          <Form.Item name="actif" label={t('subscriptions.plans.active')} valuePropName="checked">
            <Switch />
          </Form.Item>
        </Form>
      </Modal>
    </Card>
  );
}

function PaymentsTab() {
  const { t } = useTranslation();
  const payLabel = (code: string) => (code in PAY_STATUS_COLORS ? t(`subscriptions.payStatus.${code}`) : code);
  const [filters, setFilters] = useState<{ statut?: string; objet?: string; operateur?: string }>({});
  const [page, setPage] = useState(1);
  const { data, isLoading } = usePayments({ ...filters, page, limit: 20 });

  const columns: ColumnsType<Payment> = [
    { title: t('subscriptions.payments.date'), dataIndex: 'date_creation', render: (d) => dayjs(d).format('DD/MM/YYYY HH:mm') },
    { title: t('subscriptions.payments.object'), key: 'objet', render: (_, p) => (
      <div>
        <Tag color={p.objet === 'ABONNEMENT' ? 'blue' : 'purple'}>{p.objet === 'ABONNEMENT' ? t('subscriptions.payments.subscription') : t('subscriptions.payments.intention')}</Tag>
        {p.formule && <Text type="secondary" style={{ fontSize: 12 }}>{p.formule.libelle}</Text>}
      </div>
    ) },
    { title: t('subscriptions.payments.payer'), key: 'user', render: (_, p) => userName(p.utilisateur) },
    { title: t('subscriptions.payments.parish'), key: 'unit', render: (_, p) => p.unite?.libelle ?? '-' },
    { title: t('subscriptions.payments.operator'), key: 'op', render: (_, p) => (
      <div><Tag color={p.operateur === 'MTN' ? 'gold' : 'orange'}>{p.operateur === 'MTN' ? 'MTN MoMo' : 'Orange Money'}</Tag>
      <div><Text type="secondary" style={{ fontSize: 12 }}>{p.telephone}</Text></div></div>
    ) },
    { title: t('subscriptions.payments.amount'), key: 'montant', render: (_, p) => <Text strong>{fcfa(p.montant)}</Text> },
    { title: t('subscriptions.payments.status'), key: 'statut', render: (_, p) => (
      <div><Tag color={PAY_STATUS_COLORS[p.statut]}>{payLabel(p.statut)}</Tag>
      {p.statut === 'ECHOUE' && p.message && <div><Text type="secondary" style={{ fontSize: 12 }}>{p.message}</Text></div>}</div>
    ) },
    { title: t('subscriptions.payments.operatorRef'), dataIndex: 'reference_operateur', render: (r) => <Text copyable={!!r} style={{ fontSize: 12 }}>{r ?? '-'}</Text> },
  ];

  const set = (k: string) => (v?: string) => { setFilters((f) => ({ ...f, [k]: v })); setPage(1); };

  return (
    <div className="flex flex-col gap-4">
      {data?.simulation && (
        <Alert
          type="info"
          showIcon
          title={t('subscriptions.payments.simulationTitle')}
          description={t('subscriptions.payments.simulationText')}
        />
      )}
      <Row gutter={16}>
        <Col xs={24} sm={12}><Card><Statistic title={t('subscriptions.payments.totalCollected')} value={data?.summary.total_encaisse ?? 0} suffix={t('subscriptions.currencySuffix')} /></Card></Col>
        <Col xs={24} sm={12}><Card><Statistic title={t('subscriptions.payments.pending')} value={data?.summary.en_attente ?? 0} /></Card></Col>
      </Row>
      <Card
        title={
          <Space wrap>
            <Select allowClear placeholder={t('subscriptions.payments.status')} style={{ width: 150 }} onChange={set('statut')}
              options={Object.keys(PAY_STATUS_COLORS).map((value) => ({ value, label: payLabel(value) }))} />
            <Select allowClear placeholder={t('subscriptions.payments.object')} style={{ width: 150 }} onChange={set('objet')}
              options={[{ value: 'ABONNEMENT', label: t('subscriptions.payments.subscription') }, { value: 'INTENTION', label: t('subscriptions.payments.intention') }]} />
            <Select allowClear placeholder={t('subscriptions.payments.operator')} style={{ width: 160 }} onChange={set('operateur')}
              options={[{ value: 'MTN', label: 'MTN MoMo' }, { value: 'ORANGE', label: 'Orange Money' }]} />
          </Space>
        }
      >
        <Table rowKey="code" columns={columns} dataSource={data?.data} loading={isLoading}
          pagination={{ current: page, pageSize: 20, total: data?.meta.total, onChange: setPage }} />
      </Card>
    </div>
  );
}

export function SubscriptionsManagement() {
  const { t } = useTranslation();
  const { data: stats } = useSubscriptionStats();
  return (
    <div className="space-y-6">
      <div>
        <Title level={2} style={{ margin: 0 }}>{t('subscriptions.title')}</Title>
        <Text type="secondary">{t('subscriptions.subtitle')}</Text>
      </div>
      <Row gutter={16}>
        <Col xs={24} sm={8}><Card><Statistic title={t('subscriptions.stats.active')} value={stats?.actifs ?? 0} styles={{ content: { color: '#16a34a' } }} /></Card></Col>
        <Col xs={24} sm={8}><Card><Statistic title={t('subscriptions.stats.expired')} value={stats?.expires ?? 0} /></Card></Col>
        <Col xs={24} sm={8}><Card><Statistic title={t('subscriptions.stats.free')} value={stats?.gratuits ?? 0} /></Card></Col>
      </Row>
      <Tabs
        items={[
          { key: 'subs', label: t('subscriptions.tabs.subscribers'), children: <SubscribersTab /> },
          { key: 'plans', label: t('subscriptions.tabs.plans'), children: <PlansTab /> },
          { key: 'payments', label: t('subscriptions.tabs.payments'), children: <PaymentsTab /> },
        ]}
      />
    </div>
  );
}
