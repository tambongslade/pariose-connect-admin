import { useState } from 'react';
import {
  Button,
  Card,
  DatePicker,
  Descriptions,
  Input,
  Select,
  Space,
  Switch,
  Table,
  Tabs,
  Tag,
  Tooltip,
  Typography,
} from 'antd';
import type { ColumnsType } from 'antd/es/table';
import { ReloadOutlined, CloseCircleOutlined } from '@ant-design/icons';
import { useQuery, keepPreviousData } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import dayjs, { type Dayjs } from 'dayjs';
import {
  getAuditModifications,
  getAuditOperations,
  getAuditTables,
  type AuditModification,
  type AuditOperation,
} from '../lib/api/audit';
import { useUsers } from '../lib/hooks/useUsers';

const { Title, Text } = Typography;
const { RangePicker } = DatePicker;

const METHOD_COLORS: Record<string, string> = {
  GET: 'blue',
  POST: 'green',
  PUT: 'orange',
  PATCH: 'orange',
  DELETE: 'red',
};
const OPERATION_COLORS: Record<string, string> = { INSERT: 'green', UPDATE: 'orange', DELETE: 'red' };

const fmtDate = (d: string) => dayjs(d).format('DD/MM/YYYY HH:mm:ss');

function statusColor(s: number) {
  if (s >= 500) return 'red';
  if (s >= 400) return 'orange';
  if (s >= 300) return 'blue';
  return 'green';
}

function showValue(v: unknown) {
  if (v === undefined) return <Text type="secondary">—</Text>;
  if (v === null) return <Text type="secondary">null</Text>;
  const s = typeof v === 'object' ? JSON.stringify(v) : String(v);
  return <Text style={{ wordBreak: 'break-all' }}>{s.length > 400 ? `${s.slice(0, 400)}…` : s}</Text>;
}

/** Column-by-column view of a changed row: before / after. */
function ChangeDetail({ row }: { row: AuditModification }) {
  const { t } = useTranslation();
  const before = row.anciennes_valeurs ?? {};
  const after = row.nouvelles_valeurs ?? {};
  const columns =
    row.operation === 'UPDATE'
      ? row.colonnes_modifiees ?? []
      : Object.keys(row.operation === 'DELETE' ? before : after).sort();
  const data = columns.map((c) => ({ key: c, col: c, before: before[c], after: after[c] }));
  return (
    <Table
      size="small"
      pagination={false}
      dataSource={data}
      columns={[
        { title: t('audit.column'), dataIndex: 'col', width: 200, render: (c) => <Text code>{c}</Text> },
        ...(row.operation !== 'INSERT'
          ? [{ title: t('audit.before'), dataIndex: 'before', render: showValue }]
          : []),
        ...(row.operation !== 'DELETE'
          ? [{ title: t('audit.after'), dataIndex: 'after', render: showValue }]
          : []),
      ]}
    />
  );
}

export function AuditLog() {
  const { t } = useTranslation();
  const [tab, setTab] = useState<'operations' | 'modifications'>('operations');

  // shared filters
  const [range, setRange] = useState<[Dayjs | null, Dayjs | null] | null>(null);
  const [user, setUser] = useState<number>();
  const [requestId, setRequestId] = useState<string>();
  // operations filters
  const [method, setMethod] = useState<string>();
  const [status, setStatus] = useState<string>();
  const [search, setSearch] = useState<string>();
  const [writesOnly, setWritesOnly] = useState(false);
  // modifications filters
  const [table, setTable] = useState<string>();
  const [operation, setOperation] = useState<string>();
  // paging
  const [opPage, setOpPage] = useState({ page: 1, limit: 50 });
  const [modPage, setModPage] = useState({ page: 1, limit: 50 });

  const { data: users } = useUsers();
  const { data: tables } = useQuery({ queryKey: ['audit', 'tables'], queryFn: getAuditTables });

  const common = {
    du: range?.[0]?.startOf('day').toISOString(),
    au: range?.[1]?.endOf('day').toISOString(),
    utilisateur: user,
    id_requete: requestId,
  };

  const ops = useQuery({
    queryKey: ['audit', 'operations', common, method, status, search, writesOnly, opPage],
    queryFn: () =>
      getAuditOperations({
        ...common,
        ...opPage,
        methode: method,
        statut: status,
        recherche: search,
        ecritures: writesOnly ? 'true' : undefined,
      }),
    placeholderData: keepPreviousData,
    enabled: tab === 'operations',
  });

  const mods = useQuery({
    queryKey: ['audit', 'modifications', common, table, operation, modPage],
    queryFn: () => getAuditModifications({ ...common, ...modPage, table, operation }),
    placeholderData: keepPreviousData,
    enabled: tab === 'modifications',
  });

  const resetPages = () => {
    setOpPage((p) => ({ ...p, page: 1 }));
    setModPage((p) => ({ ...p, page: 1 }));
  };

  const showChangesOf = (id: string) => {
    setRequestId(id);
    setModPage((p) => ({ ...p, page: 1 }));
    setTab('modifications');
  };

  const who = (code: number | null, identifiant: string | null, attempt = false) => {
    if (code) return <Text>{identifiant ?? `#${code}`}</Text>;
    if (identifiant && attempt) return <Text type="secondary">{t('audit.attempt', { id: identifiant })}</Text>;
    return <Text type="secondary">{t('audit.anonymous')}</Text>;
  };

  const opColumns: ColumnsType<AuditOperation> = [
    { title: t('audit.date'), dataIndex: 'date_operation', width: 165, render: fmtDate },
    {
      title: t('audit.user'),
      width: 190,
      render: (_, r) => who(r.code_utilisateur, r.identifiant, true),
    },
    { title: t('audit.ip'), dataIndex: 'adresse_ip', width: 130 },
    {
      title: t('audit.request'),
      render: (_, r) => (
        <Space size={6}>
          <Tag color={METHOD_COLORS[r.methode] ?? 'default'} style={{ margin: 0 }}>{r.methode}</Tag>
          <Text style={{ fontFamily: 'monospace', fontSize: 12, wordBreak: 'break-all' }}>{r.url}</Text>
        </Space>
      ),
    },
    {
      title: t('audit.status'),
      dataIndex: 'statut',
      width: 80,
      render: (s: number) => <Tag color={statusColor(s)}>{s}</Tag>,
    },
    { title: t('audit.duration'), dataIndex: 'duree_ms', width: 80, render: (d) => (d != null ? `${d} ms` : '') },
    {
      title: t('audit.changes'),
      dataIndex: 'nb_modifications',
      width: 130,
      render: (n: number, r) =>
        n > 0 && r.id_requete ? (
          <Button size="small" type="link" onClick={() => showChangesOf(r.id_requete!)}>
            {t('audit.seeChanges', { count: n })}
          </Button>
        ) : (
          <Text type="secondary">—</Text>
        ),
    },
  ];

  const modColumns: ColumnsType<AuditModification> = [
    { title: t('audit.date'), dataIndex: 'date_modification', width: 165, render: fmtDate },
    { title: t('audit.table'), dataIndex: 'nom_table', width: 170, render: (n) => <Text code>{n}</Text> },
    {
      title: t('audit.operation'),
      dataIndex: 'operation',
      width: 110,
      render: (o: string) => <Tag color={OPERATION_COLORS[o]}>{t(`audit.ops.${o}`)}</Tag>,
    },
    { title: t('audit.row'), dataIndex: 'code_ligne', width: 70 },
    {
      title: t('audit.changedColumns'),
      render: (_, r) =>
        r.operation === 'UPDATE' ? (
          <Space size={[4, 4]} wrap>
            {(r.colonnes_modifiees ?? []).map((c) => <Tag key={c}>{c}</Tag>)}
          </Space>
        ) : (
          <Text type="secondary">{t(r.operation === 'INSERT' ? 'audit.newRow' : 'audit.deletedRow')}</Text>
        ),
    },
    {
      title: t('audit.user'),
      width: 170,
      render: (_, r) =>
        r.code_utilisateur || r.adresse_ip ? who(r.code_utilisateur, r.identifiant) : (
          <Tooltip title={t('audit.systemHelp')}>
            <Tag>{t('audit.system')}</Tag>
          </Tooltip>
        ),
    },
    {
      title: t('audit.request'),
      width: 260,
      render: (_, r) =>
        r.methode ? (
          <Text style={{ fontFamily: 'monospace', fontSize: 12, wordBreak: 'break-all' }}>
            {r.methode} {r.url}
          </Text>
        ) : (
          <Text type="secondary">—</Text>
        ),
    },
  ];

  const opFilters = (
    <>
      <Select
        allowClear
        placeholder={t('audit.method')}
        style={{ width: 120 }}
        value={method}
        onChange={(v) => { setMethod(v); resetPages(); }}
        options={['GET', 'POST', 'PUT', 'PATCH', 'DELETE'].map((m) => ({ value: m, label: m }))}
      />
      <Select
        allowClear
        placeholder={t('audit.status')}
        style={{ width: 150 }}
        value={status}
        onChange={(v) => { setStatus(v); resetPages(); }}
        options={['2xx', '3xx', '4xx', '5xx'].map((s) => ({ value: s, label: t(`audit.statuses.${s}`) }))}
      />
      <Input.Search
        allowClear
        placeholder={t('audit.searchPlaceholder')}
        style={{ width: 240 }}
        onSearch={(v) => { setSearch(v || undefined); resetPages(); }}
      />
      <Space size={6}>
        <Switch size="small" checked={writesOnly} onChange={(v) => { setWritesOnly(v); resetPages(); }} />
        <Text>{t('audit.writesOnly')}</Text>
      </Space>
    </>
  );

  const modFilters = (
    <>
      <Select
        allowClear
        showSearch
        placeholder={t('audit.table')}
        style={{ width: 190 }}
        value={table}
        onChange={(v) => { setTable(v); resetPages(); }}
        options={tables?.map((n) => ({ value: n, label: n }))}
      />
      <Select
        allowClear
        placeholder={t('audit.operation')}
        style={{ width: 150 }}
        value={operation}
        onChange={(v) => { setOperation(v); resetPages(); }}
        options={['INSERT', 'UPDATE', 'DELETE'].map((o) => ({ value: o, label: t(`audit.ops.${o}`) }))}
      />
    </>
  );

  const active = tab === 'operations' ? ops : mods;

  return (
    <div className="space-y-6">
      <div>
        <Title level={2} style={{ margin: 0 }}>{t('audit.title')}</Title>
        <Text type="secondary">{t('audit.subtitle')}</Text>
      </div>

      <Card>
        <Tabs
          activeKey={tab}
          onChange={(k) => setTab(k as typeof tab)}
          items={[
            { key: 'operations', label: t('audit.tabOperations') },
            { key: 'modifications', label: t('audit.tabModifications') },
          ]}
        />

        <Space wrap style={{ marginBottom: 16 }}>
          <RangePicker
            value={range}
            onChange={(v) => { setRange(v); resetPages(); }}
            format="DD/MM/YYYY"
          />
          <Select
            allowClear
            showSearch
            optionFilterProp="label"
            placeholder={t('audit.user')}
            style={{ width: 220 }}
            value={user}
            onChange={(v) => { setUser(v); resetPages(); }}
            options={users?.map((u) => ({
              value: u.code,
              label: [u.prenoms, u.noms].filter(Boolean).join(' ') || u.username,
            }))}
          />
          {tab === 'operations' ? opFilters : modFilters}
          {requestId && (
            <Tag
              closable
              closeIcon={<CloseCircleOutlined />}
              color="purple"
              onClose={() => { setRequestId(undefined); resetPages(); }}
            >
              {t('audit.requestFilter', { id: requestId.slice(0, 8) })}
            </Tag>
          )}
          <Button icon={<ReloadOutlined />} onClick={() => active.refetch()} loading={active.isFetching}>
            {t('audit.refresh')}
          </Button>
        </Space>

        {tab === 'operations' ? (
          <Table<AuditOperation>
            rowKey="code"
            size="small"
            loading={ops.isLoading}
            columns={opColumns}
            dataSource={ops.data?.data}
            expandable={{
              expandedRowRender: (r) => (
                <Descriptions size="small" column={1} bordered>
                  <Descriptions.Item label={t('audit.requestId')}>
                    <Text copyable style={{ fontFamily: 'monospace' }}>{r.id_requete}</Text>
                  </Descriptions.Item>
                  <Descriptions.Item label={t('audit.client')}>{r.user_agent}</Descriptions.Item>
                  <Descriptions.Item label={t('audit.size')}>
                    {r.taille_reponse != null ? `${r.taille_reponse} o` : '—'}
                  </Descriptions.Item>
                </Descriptions>
              ),
            }}
            pagination={{
              current: opPage.page,
              pageSize: opPage.limit,
              total: ops.data?.total,
              showSizeChanger: true,
              pageSizeOptions: [20, 50, 100, 200],
              showTotal: (n) => t('audit.total', { count: n }),
              onChange: (page, limit) => setOpPage({ page, limit }),
            }}
          />
        ) : (
          <Table<AuditModification>
            rowKey="code"
            size="small"
            loading={mods.isLoading}
            columns={modColumns}
            dataSource={mods.data?.data}
            expandable={{ expandedRowRender: (r) => <ChangeDetail row={r} /> }}
            pagination={{
              current: modPage.page,
              pageSize: modPage.limit,
              total: mods.data?.total,
              showSizeChanger: true,
              pageSizeOptions: [20, 50, 100, 200],
              showTotal: (n) => t('audit.total', { count: n }),
              onChange: (page, limit) => setModPage({ page, limit }),
            }}
          />
        )}
      </Card>
    </div>
  );
}
