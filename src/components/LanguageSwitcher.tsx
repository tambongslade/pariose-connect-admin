import { Dropdown } from 'antd';
import type { MenuProps } from 'antd';
import { ChevronDown, Globe } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { SUPPORTED_LANGUAGES, type AppLanguage } from '../i18n';

const FLAGS: Record<AppLanguage, string> = { fr: '🇫🇷', en: '🇬🇧' };

/** Header dropdown to switch the UI language (persisted in localStorage by the i18n module). */
export function LanguageSwitcher({ dark = false }: { dark?: boolean }) {
  const { t, i18n } = useTranslation();
  const current: AppLanguage = i18n.resolvedLanguage === 'en' ? 'en' : 'fr';

  const items: MenuProps['items'] = SUPPORTED_LANGUAGES.map((lng) => ({
    key: lng,
    label: (
      <span className="flex items-center gap-2" data-testid={`lang-${lng}`}>
        <span>{FLAGS[lng]}</span>
        {t(`common.languages.${lng}`)}
      </span>
    ),
  }));

  return (
    <Dropdown
      trigger={['click']}
      menu={{
        items,
        selectable: true,
        selectedKeys: [current],
        onClick: ({ key }) => i18n.changeLanguage(key),
      }}
    >
      <button
        type="button"
        aria-label={t('header.language')}
        title={t('header.language')}
        data-testid="language-switcher"
        className={
          dark
            ? 'flex items-center gap-2 px-3 py-2 rounded-lg hover:bg-gray-100 text-gray-700'
            : 'flex items-center gap-2 px-3 py-2 rounded-lg hover:bg-gray-50 cursor-pointer'
        }
      >
        <Globe className="w-4 h-4 text-gray-500" />
        <span className="text-sm font-medium text-gray-700">{t(`common.languages.${current}`)}</span>
        <ChevronDown className="w-4 h-4 text-gray-500" />
      </button>
    </Dropdown>
  );
}
