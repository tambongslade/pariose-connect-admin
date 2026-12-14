import { useState } from 'react';
import { Button, Card, Col, Empty, Row, Segmented, Select, Space, Typography, message } from 'antd';
import { DownloadOutlined, PrinterOutlined, QrcodeOutlined } from '@ant-design/icons';
import { useQuery } from '@tanstack/react-query';
import { useEcclesiasticalUnits } from '../lib/hooks/useEcclesiasticalUnits';
import { useActivities } from '../lib/hooks/useActivities';
import { useCelebrations } from '../lib/hooks/useCelebrations';
import { downloadQr, getQr, type QrKind } from '../lib/api/qr';
import { useTranslation } from 'react-i18next';

const { Title, Text, Paragraph } = Typography;

const KIND_VALUES: QrKind[] = ['abonnement', 'evenement', 'intention'];

export function QrCodes() {
  const { t } = useTranslation();
  const KINDS = KIND_VALUES.map((value) => ({ value, label: t(`qr.kinds.${value}`), help: t(`qr.help.${value}`) }));
  const [kind, setKind] = useState<QrKind>('abonnement');
  const [unit, setUnit] = useState<number>();
  const [activity, setActivity] = useState<number>();
  const [celebration, setCelebration] = useState<number>();

  const { data: units } = useEcclesiasticalUnits({ limit: 100 });
  const { data: activities } = useActivities({ limit: 100, code_unite_ecclesiale: unit } as any);
  const { data: celebrations } = useCelebrations({ limit: 100, code_unite_ecclesiale: unit } as any);

  const targetId = kind === 'evenement' ? activity : unit;
  const { data: qr, isFetching } = useQuery({
    queryKey: ['qr', kind, targetId, celebration],
    queryFn: () => getQr(kind, targetId!, kind === 'intention' ? celebration : undefined),
    enabled: !!targetId,
  });

  const unitName = units?.data?.find((u: any) => u.code === unit)?.libelle;
  const caption =
    kind === 'abonnement'
      ? t('qr.captionSubscribe', { name: unitName ?? t('qr.theParish') })
      : kind === 'evenement'
        ? (activities as any)?.data?.find((a: any) => a.code === activity)?.libelle
        : t('qr.captionIntention', { name: unitName ?? '' });

  const print = () => {
    if (!qr) return;
    const w = window.open('', '_blank', 'width=600,height=800');
    if (!w) return message.error(t('qr.allowPopups'));
    w.document.write(`<!doctype html><title>QR</title>
      <body style="font-family:sans-serif;text-align:center;padding:40px">
      <h1 style="margin-bottom:4px">Paroisse Connect</h1>
      <h2 style="font-weight:normal;margin-top:0">${(caption ?? '').replace(/</g, '&lt;')}</h2>
      <img src="${qr.qr_data_url}" style="width:420px;height:420px"/>
      <p>${t('qr.printScan')}<br/><small>${qr.url}</small></p>
      <script>window.onload=()=>{window.print()}</script></body>`);
    w.document.close();
  };

  return (
    <div className="space-y-6">
      <div>
        <Title level={2} style={{ margin: 0 }}>{t('qr.title')}</Title>
        <Text type="secondary">{t('qr.subtitle')}</Text>
      </div>
      <Row gutter={24}>
        <Col xs={24} lg={10}>
          <Card>
            <Space orientation="vertical" size="large" style={{ width: '100%' }}>
              <Segmented
                block
                value={kind}
                onChange={(v) => { setKind(v as QrKind); setActivity(undefined); setCelebration(undefined); }}
                options={KINDS.map((k) => ({ value: k.value, label: k.label }))}
              />
              <Paragraph type="secondary" style={{ margin: 0 }}>{KINDS.find((k) => k.value === kind)?.help}</Paragraph>
              <div>
                <Text strong>{t('qr.parish')}</Text>
                <Select
                  showSearch
                  optionFilterProp="label"
                  placeholder={t('qr.chooseParish')}
                  style={{ width: '100%', marginTop: 4 }}
                  value={unit}
                  onChange={(v) => { setUnit(v); setActivity(undefined); setCelebration(undefined); }}
                  options={units?.data?.map((u: any) => ({ value: u.code, label: u.libelle }))}
                />
              </div>
              {kind === 'evenement' && (
                <div>
                  <Text strong>{t('qr.event')}</Text>
                  <Select
                    showSearch
                    optionFilterProp="label"
                    placeholder={t('qr.chooseEvent')}
                    style={{ width: '100%', marginTop: 4 }}
                    value={activity}
                    onChange={setActivity}
                    options={(activities as any)?.data?.map((a: any) => ({ value: a.code, label: a.libelle }))}
                  />
                </div>
              )}
              {kind === 'intention' && (
                <div>
                  <Text strong>{t('qr.mass')}</Text>
                  <Select
                    allowClear
                    placeholder={t('qr.anyMass')}
                    style={{ width: '100%', marginTop: 4 }}
                    value={celebration}
                    onChange={setCelebration}
                    options={(celebrations as any)?.data?.map((c: any) => ({
                      value: c.code,
                      label: `${c.libelle}${c.code_horaire ? ` — ${c.code_horaire}` : ''}`,
                    }))}
                  />
                </div>
              )}
            </Space>
          </Card>
        </Col>
        <Col xs={24} lg={14}>
          <Card loading={isFetching} style={{ textAlign: 'center' }}>
            {qr ? (
              <Space orientation="vertical" size="middle">
                <Text strong style={{ fontSize: 16 }}>{caption}</Text>
                <img src={qr.qr_data_url} alt={t('qr.qrAlt')} style={{ width: 320, height: 320, margin: '0 auto' }} />
                <Text copyable type="secondary" style={{ fontSize: 12 }}>{qr.url}</Text>
                <Space>
                  <Button icon={<DownloadOutlined />} onClick={() => downloadQr(kind, targetId!, 'png', celebration)}>PNG</Button>
                  <Button icon={<DownloadOutlined />} onClick={() => downloadQr(kind, targetId!, 'svg', celebration)}>SVG</Button>
                  <Button type="primary" icon={<PrinterOutlined />} onClick={print}>{t('qr.print')}</Button>
                </Space>
              </Space>
            ) : (
              <Empty image={<QrcodeOutlined style={{ fontSize: 64, color: '#c7c7c7' }} />} description={t('qr.empty')} />
            )}
          </Card>
        </Col>
      </Row>
    </div>
  );
}
