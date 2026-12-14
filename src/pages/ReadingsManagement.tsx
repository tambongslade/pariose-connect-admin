import { useMemo, useState } from 'react';
import {
  Alert,
  Button,
  Card,
  Checkbox,
  Col,
  DatePicker,
  Descriptions,
  Drawer,
  Modal,
  Progress,
  Row,
  Segmented,
  Space,
  Spin,
  Table,
  Tag,
  Tooltip,
  Typography,
  message,
} from 'antd';
import {
  CloudDownloadOutlined,
  ReloadOutlined,
  BookOutlined,
  DeleteOutlined,
  CheckCircleOutlined,
  ExclamationCircleOutlined,
  InfoCircleOutlined,
} from '@ant-design/icons';
import type { ColumnsType } from 'antd/es/table';
import dayjs, { type Dayjs } from 'dayjs';
import { useTranslation } from 'react-i18next';
import {
  useDeleteCachedReading,
  usePrefetchReadings,
  useReading,
  useReadingsCacheStatus,
  useReadingsRange,
} from '../lib/hooks/useV03';
import {
  READING_LANGS,
  type DailyReading,
  type PrefetchResult,
  type ReadingLang,
  type ReadingsCacheStatus,
  type ReadingsLanguageStatus,
} from '../lib/api/readings';

const { Title, Text, Paragraph } = Typography;

/** Liturgical color (French AELF or English value) -> [translation key, antd tag color]. */
const LITURGICAL_COLORS: Record<string, [string, string]> = {
  vert: ['vert', 'green'],
  green: ['vert', 'green'],
  blanc: ['blanc', 'default'],
  white: ['blanc', 'default'],
  rouge: ['rouge', 'red'],
  red: ['rouge', 'red'],
  violet: ['violet', 'purple'],
  purple: ['violet', 'purple'],
  rose: ['rose', 'magenta'],
  pink: ['rose', 'magenta'],
  noir: ['noir', 'black'],
  black: ['noir', 'black'],
  or: ['or', 'gold'],
  gold: ['or', 'gold'],
};

const KNOWN_READING_TYPES = ['lecture_1', 'lecture_2', 'psaume', 'cantique', 'evangile', 'sequence', 'epitre'];

/** Per-language status; French falls back to the legacy top-level fields. */
function languageStatus(status: ReadingsCacheStatus | undefined, lang: ReadingLang): ReadingsLanguageStatus | undefined {
  if (!status) return undefined;
  const fromLanguages = status.languages?.[lang];
  if (fromLanguages) return fromLanguages;
  if (lang === 'fr') {
    return {
      source: 'AELF',
      window: status.window,
      total_days_cached: status.total_days_cached,
      incomplete_days: status.incomplete_days ?? 0,
      first_date: status.first_date,
      last_date: status.last_date,
      last_fetch: status.last_fetch,
    };
  }
  return undefined;
}

export function ReadingsManagement() {
  const { t, i18n } = useTranslation();
  const uiLang: ReadingLang = i18n.resolvedLanguage === 'en' ? 'en' : 'fr';

  const [month, setMonth] = useState<Dayjs>(dayjs());
  const [lang, setLang] = useState<ReadingLang>(uiLang);
  const [fetchLangs, setFetchLangs] = useState<ReadingLang[]>(['fr', 'en']);
  const [previewDate, setPreviewDate] = useState<string | null>(null);
  const [previewLang, setPreviewLang] = useState<ReadingLang>(lang);

  const from = month.startOf('month').format('YYYY-MM-DD');
  const to = month.endOf('month').format('YYYY-MM-DD');

  const { data: status, refetch: refetchStatus } = useReadingsCacheStatus();
  const { data: days, isLoading } = useReadingsRange(from, to, lang);
  const prefetch = usePrefetchReadings();
  const remove = useDeleteCachedReading();

  const cachedSet = useMemo(() => new Set((days ?? []).map((d) => d.date_lecture)), [days]);
  const daysInMonth = month.daysInMonth();
  const windowDays = status?.window_days ?? 31;
  const prefetching = prefetch.isPending || !!status?.prefetching;
  const langName = (l: ReadingLang) => t(`readings.langs.${l}`);

  const formatDay = (d: string) => dayjs(d).format('dddd D MMMM YYYY');

  const summarize = (result: PrefetchResult) => {
    const lines: string[] = [];
    let failures = 0;
    for (const l of READING_LANGS) {
      const r = result[l];
      if (!r) continue;
      lines.push(t('readings.prefetch.langSummary', { lang: langName(l), fetched: r.fetched, cached: r.already_cached }));
      if (r.failed?.length) {
        failures += r.failed.length;
        lines.push(t('readings.prefetch.langFailed', { lang: langName(l), count: r.failed.length, dates: r.failed.join(', ') }));
      }
    }
    return { lines, failures };
  };

  const runPrefetch = async (force = false) => {
    if (fetchLangs.length === 0) {
      message.warning(t('readings.prefetch.selectLang'));
      return;
    }
    const key = 'readings-prefetch';
    message.loading({ key, content: t('readings.prefetchingTitle'), duration: 0 });
    // Status polling picks up `prefetching: true` while the long request runs.
    setTimeout(() => refetchStatus(), 1500);
    try {
      const result = await prefetch.mutateAsync({
        year: month.year(),
        month: month.month() + 1,
        force,
        langs: fetchLangs,
      });
      const { lines, failures } = summarize(result);
      const content = (
        <span>
          <strong>{failures ? t('readings.prefetch.partial') : t('readings.prefetch.success')}</strong>
          {lines.map((line) => (
            <span key={line} style={{ display: 'block' }}>
              {line}
            </span>
          ))}
        </span>
      );
      if (failures) message.warning({ key, content, duration: 10 });
      else message.success({ key, content, duration: 6 });
    } catch (e: any) {
      message.error({ key, content: e.response?.data?.message || t('readings.prefetch.error'), duration: 6 });
    }
  };

  const openPreview = (date: string) => {
    setPreviewLang(lang);
    setPreviewDate(date);
  };

  const confirmRemove = (r: DailyReading) =>
    Modal.confirm({
      title: t('readings.remove.title', { lang: langName(lang) }),
      content: t('readings.remove.content'),
      okText: t('readings.remove.ok'),
      okType: 'danger',
      cancelText: t('common.cancel'),
      onOk: async () => {
        await remove.mutateAsync({ date: r.date_lecture, lang });
        message.success(t('readings.remove.done'));
      },
    });

  const colorTag = (couleur?: string) => {
    if (!couleur) return '-';
    const entry = LITURGICAL_COLORS[couleur.toLowerCase()];
    return <Tag color={entry?.[1] ?? 'default'}>{entry ? t(`readings.colors.${entry[0]}`) : couleur}</Tag>;
  };

  const columns: ColumnsType<DailyReading> = [
    {
      title: t('readings.cols.date'),
      dataIndex: 'date_lecture',
      key: 'date',
      render: (d: string) => <Text strong>{formatDay(d)}</Text>,
    },
    {
      title: t('readings.cols.day'),
      key: 'ligne',
      render: (_, r) => (
        <div>
          <Text>{r.informations?.ligne1}</Text>
          {r.informations?.fete && (
            <div>
              <Text type="secondary" style={{ fontSize: 12 }}>
                {r.informations.fete}
              </Text>
            </div>
          )}
        </div>
      ),
    },
    {
      title: t('readings.cols.color'),
      key: 'couleur',
      render: (_, r) => colorTag(r.informations?.couleur),
    },
    {
      title: t('readings.cols.gospel'),
      key: 'evangile',
      render: (_, r) => {
        const gospel = r.messes?.[0]?.lectures?.find((l) => l.type === 'evangile');
        if (!gospel) return '-';
        return (
          <div>
            <Text>{gospel.ref ?? '-'}</Text>
            {lang === 'en' && gospel.ref_fr && (
              <div>
                <Text type="secondary" style={{ fontSize: 12 }}>
                  {gospel.ref_fr}
                </Text>
              </div>
            )}
          </div>
        );
      },
    },
    ...(lang === 'en'
      ? [
          {
            title: t('readings.cols.texts'),
            key: 'texts',
            render: (_: unknown, r: DailyReading) =>
              (r.textes_manquants ?? 0) > 0 ? (
                <Tooltip title={t('readings.incompleteTooltip', { count: r.textes_manquants })}>
                  <Tag color="orange" icon={<ExclamationCircleOutlined />} data-testid="incomplete-tag">
                    {t('readings.incomplete', { count: r.textes_manquants })}
                  </Tag>
                </Tooltip>
              ) : (
                <Tag color="green" icon={<CheckCircleOutlined />}>
                  {t('readings.complete')}
                </Tag>
              ),
          },
        ]
      : []),
    {
      title: t('readings.cols.fetchedAt'),
      dataIndex: 'date_recuperation',
      key: 'fetch',
      render: (d: string) => dayjs(d).format('DD/MM/YYYY HH:mm'),
    },
    {
      title: t('readings.cols.actions'),
      key: 'actions',
      render: (_, r) => (
        <Space>
          <Button size="small" icon={<BookOutlined />} onClick={() => openPreview(r.date_lecture)}>
            {t('readings.view')}
          </Button>
          <Button size="small" danger icon={<DeleteOutlined />} onClick={() => confirmRemove(r)} />
        </Space>
      ),
    },
  ];

  const missingLangs = READING_LANGS.map((l) => ({ l, s: languageStatus(status, l) })).filter(
    ({ s }) => s && s.window.missing > 0,
  );

  return (
    // flex+gap instead of space-y: antd Alert resets its margins, which defeats space-y.
    <div className="flex flex-col gap-6">
      <div className="flex items-center justify-between gap-4">
        <div>
          <Title level={2} style={{ margin: 0 }}>
            {t('readings.title')}
          </Title>
          <Text type="secondary">
            {t('readings.subtitle', { zone: status?.zone ?? 'afrique', days: windowDays })}
          </Text>
        </div>
        <Button icon={<ReloadOutlined />} onClick={() => refetchStatus()}>
          {t('common.refresh')}
        </Button>
      </div>

      <Alert
        type="info"
        showIcon
        icon={<InfoCircleOutlined />}
        title={t('readings.englishNoteTitle')}
        description={t('readings.englishNote')}
      />

      {prefetching && (
        <Alert
          type="info"
          showIcon
          icon={<Spin size="small" />}
          title={t('readings.prefetchingTitle')}
          description={t('readings.prefetchingText')}
          data-testid="prefetching-alert"
        />
      )}

      {missingLangs.map(({ l, s }) => (
        <Alert
          key={l}
          type="warning"
          showIcon
          title={t('readings.missingWarning', { lang: langName(l), count: s!.window.missing, days: windowDays })}
          description={t('readings.missingHint')}
        />
      ))}

      <Row gutter={[16, 16]}>
        {READING_LANGS.map((l) => (
          <Col xs={24} lg={12} key={l}>
            <LanguageStatusCard lang={l} status={languageStatus(status, l)} windowDays={windowDays} />
          </Col>
        ))}
      </Row>

      <Card
        title={
          <Space wrap>
            <DatePicker
              picker="month"
              value={month}
              onChange={(v) => v && setMonth(v)}
              allowClear={false}
              format="MMMM YYYY"
              style={{ width: 170 }}
            />
            <Segmented<ReadingLang>
              value={lang}
              onChange={setLang}
              options={READING_LANGS.map((l) => ({ value: l, label: `${t(`readings.langShort.${l}`)} · ${langName(l)}` }))}
              data-testid="readings-lang-switch"
            />
            <Text type="secondary">
              {t('readings.month.cachedCount', { cached: cachedSet.size, total: daysInMonth })}
            </Text>
          </Space>
        }
        extra={
          <Space wrap>
            <Text type="secondary">{t('readings.month.languagesToFetch')}</Text>
            <Checkbox.Group<ReadingLang>
              value={fetchLangs}
              onChange={setFetchLangs}
              options={READING_LANGS.map((l) => ({ value: l, label: t(`readings.langShort.${l}`) }))}
            />
            <Button
              type="primary"
              icon={<CloudDownloadOutlined />}
              loading={prefetch.isPending}
              disabled={prefetching && !prefetch.isPending}
              onClick={() => runPrefetch(false)}
            >
              {t('readings.month.download')}
            </Button>
            <Button loading={prefetch.isPending} disabled={prefetching && !prefetch.isPending} onClick={() => runPrefetch(true)}>
              {t('readings.month.redownload')}
            </Button>
          </Space>
        }
      >
        <Table
          rowKey="date_lecture"
          columns={columns}
          dataSource={days}
          loading={isLoading}
          pagination={false}
          size="middle"
          locale={{ emptyText: t('readings.month.empty') }}
        />
      </Card>

      <ReadingDrawer
        date={previewDate}
        lang={previewLang}
        onLangChange={setPreviewLang}
        onClose={() => setPreviewDate(null)}
        formatDay={formatDay}
      />
    </div>
  );
}

function LanguageStatusCard({
  lang,
  status,
  windowDays,
}: {
  lang: ReadingLang;
  status?: ReadingsLanguageStatus;
  windowDays: number;
}) {
  const { t } = useTranslation();
  const cached = status?.window.cached ?? 0;
  const percent = windowDays ? Math.round((cached / windowDays) * 100) : 0;

  return (
    <Card
      data-testid={`readings-status-${lang}`}
      title={
        <Space>
          <Tag color={lang === 'fr' ? 'blue' : 'geekblue'}>{t(`readings.langShort.${lang}`)}</Tag>
          {t(`readings.langs.${lang}`)}
        </Space>
      }
      extra={
        status && status.window.missing === 0 && status.incomplete_days === 0 ? (
          <Tag color="green" icon={<CheckCircleOutlined />}>
            {t('readings.complete')}
          </Tag>
        ) : null
      }
    >
      {!status ? (
        <Text type="secondary">{t('readings.card.notAvailable')}</Text>
      ) : (
        <>
          <div className="mb-4">
            <div className="flex justify-between text-sm mb-1">
              <Text>{t('readings.card.nextDays', { days: windowDays })}</Text>
              <Text strong>
                {cached} / {windowDays}
              </Text>
            </div>
            <Progress percent={percent} showInfo={false} status={status.window.missing > 0 ? 'exception' : 'success'} />
          </div>
          <Descriptions size="small" column={1} colon>
            <Descriptions.Item label={t('readings.card.source')}>{status.source}</Descriptions.Item>
            <Descriptions.Item label={t('readings.card.totalCached')}>{status.total_days_cached}</Descriptions.Item>
            <Descriptions.Item label={t('readings.card.incomplete')}>
              {status.incomplete_days > 0 ? <Tag color="orange">{status.incomplete_days}</Tag> : 0}
            </Descriptions.Item>
            <Descriptions.Item label={t('readings.card.coverage')}>
              {status.first_date
                ? `${dayjs(status.first_date).format('DD/MM/YY')} → ${dayjs(status.last_date).format('DD/MM/YY')}`
                : '-'}
            </Descriptions.Item>
            <Descriptions.Item label={t('readings.card.lastFetch')}>
              {status.last_fetch ? dayjs(status.last_fetch).format('DD/MM/YYYY HH:mm') : '-'}
            </Descriptions.Item>
          </Descriptions>
        </>
      )}
    </Card>
  );
}

function ReadingDrawer({
  date,
  lang,
  onLangChange,
  onClose,
  formatDay,
}: {
  date: string | null;
  lang: ReadingLang;
  onLangChange: (lang: ReadingLang) => void;
  onClose: () => void;
  formatDay: (d: string) => string;
}) {
  const { t } = useTranslation();
  const { data: reading, isLoading, isError } = useReading(date, lang);
  const readingLabel = (type: string) => (KNOWN_READING_TYPES.includes(type) ? t(`readings.labels.${type}`) : type);

  return (
    <Drawer
      size={680}
      open={!!date}
      onClose={onClose}
      title={date ? formatDay(date) : ''}
      extra={
        <Segmented<ReadingLang>
          value={lang}
          onChange={onLangChange}
          options={READING_LANGS.map((l) => ({ value: l, label: t(`readings.langShort.${l}`) }))}
          data-testid="drawer-lang-switch"
        />
      }
    >
      {isLoading && (
        <div className="flex justify-center py-12">
          <Spin tip={t('readings.drawer.loading')}>
            <div style={{ width: 200, height: 60 }} />
          </Spin>
        </div>
      )}
      {isError && <Alert type="error" showIcon title={t('readings.drawer.loadError')} />}
      {reading && !isLoading && (
        <div>
          <Paragraph>
            <Text strong>{reading.informations?.ligne1}</Text>
            <br />
            <Text type="secondary">{reading.informations?.ligne2}</Text>
          </Paragraph>
          {lang === 'en' && (
            <Paragraph type="secondary" style={{ fontSize: 12 }}>
              {t('readings.drawer.source', { source: reading.source ?? 'WEBBE' })}
            </Paragraph>
          )}
          {lang === 'en' && (reading.textes_manquants ?? 0) > 0 && (
            <Alert
              className="mb-4"
              type="warning"
              showIcon
              title={t('readings.drawer.missingTexts', { count: reading.textes_manquants })}
            />
          )}
          {reading.messes.map((m) => (
            <div key={m.nom} className="mb-6">
              {reading.messes.length > 1 && <Title level={4}>{m.nom}</Title>}
              {m.lectures.map((l, i) => (
                <div key={i} className="mb-5">
                  <Tag color="blue">{readingLabel(l.type)}</Tag>
                  <Text strong>{l.ref}</Text>
                  {lang === 'en' && l.ref_fr && (
                    <Text type="secondary" style={{ fontSize: 12, marginLeft: 8 }}>
                      {t('readings.drawer.frRef', { ref: l.ref_fr })}
                    </Text>
                  )}
                  {l.intro_lue && (
                    <Paragraph italic type="secondary" style={{ marginTop: 8, marginBottom: 4 }}>
                      {l.intro_lue}
                    </Paragraph>
                  )}
                  {l.titre && (
                    <Paragraph italic style={{ marginTop: 8 }}>
                      {l.titre}
                    </Paragraph>
                  )}
                  {l.refrain_psalmique && (
                    <div className="text-indigo-700 mb-2" dangerouslySetInnerHTML={{ __html: l.refrain_psalmique }} />
                  )}
                  {l.texte_indisponible ? (
                    <Alert className="mt-2" type="warning" showIcon title={t('readings.drawer.textUnavailable')} />
                  ) : (
                    // Liturgical content comes from our own backend (AELF / WEBBE), trusted HTML.
                    <div className="text-sm leading-6" dangerouslySetInnerHTML={{ __html: l.contenu ?? '' }} />
                  )}
                  {l.verset_evangile && (
                    <div className="mt-2 text-sm text-gray-600">
                      <Text type="secondary" style={{ fontSize: 12 }}>
                        {t('readings.drawer.alleluia')}
                        {l.ref_verset ? ` (${l.ref_verset})` : ''}
                      </Text>
                      <div dangerouslySetInnerHTML={{ __html: l.verset_evangile }} />
                    </div>
                  )}
                </div>
              ))}
            </div>
          ))}
        </div>
      )}
    </Drawer>
  );
}
