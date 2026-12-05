'use client';

import { ToggleButton, ToggleButtonGroup } from '@mui/material';
import { LOCALES, LOCALE_LABELS, type Locale } from '../lib/i18n/messages';
import { useI18n } from '../lib/i18n/I18nProvider';

const SHORT_LABELS: Record<Locale, string> = { en: 'EN', id: 'ID' };

export default function LanguageSwitcher() {
  const { locale, setLocale, t } = useI18n();

  return (
    <ToggleButtonGroup
      size="small"
      exclusive
      value={locale}
      aria-label={t('nav.language')}
      onChange={(_, next: Locale | null) => {
        if (next) setLocale(next);
      }}
    >
      {LOCALES.map((code) => (
        <ToggleButton key={code} value={code} aria-label={LOCALE_LABELS[code]} sx={{ px: 1, py: 0.25, fontWeight: 600 }}>
          {SHORT_LABELS[code]}
        </ToggleButton>
      ))}
    </ToggleButtonGroup>
  );
}
