'use client';

import Link from 'next/link';

import {
  Box,
  Container,
  Divider,
  Paper,
  Stack,
  Typography,
} from '@mui/material';
import ThemeModeButton from './components/ThemeModeButton';
import RouteButton from './components/RouteButton';
import { useI18n } from './lib/i18n/I18nProvider';
import type { TranslationKey } from './lib/i18n/messages';
import { Newspaper as ArticleOutlined, PenLine as BorderColorOutlined, FileText as DescriptionOutlined, ScanSearch as ManageSearchOutlined, Search as SearchOutlined } from 'lucide-react';

export default function Home() {
  const { t } = useI18n();
  return (
    <Box
      sx={{
        minHeight: '100svh',
        display: 'flex',
        flexDirection: 'column',
        bgcolor: 'background.default',
      }}
    >
      <Box
        component="header"
        sx={{ borderBottom: 1, borderColor: 'divider', bgcolor: 'background.paper' }}
      >
        <Container maxWidth="xl">
          <Stack direction="row" spacing={1.5} sx={{ minHeight: 68, alignItems: 'center' }}>
            <Link
              href="/"
              style={{ display: 'flex', alignItems: 'center', gap: 12, color: 'inherit', textDecoration: 'none' }}
            >
              <Box component="img" src="/brand/papermind-icon.svg" alt="" aria-hidden="true" className="brand-icon-light" sx={{ width: 44, height: 44, flexShrink: 0 }} />
              <Box component="img" src="/brand/papermind-icon-white.svg" alt="" aria-hidden="true" className="brand-icon-dark" sx={{ width: 44, height: 44, flexShrink: 0 }} />
              <Typography variant="h6" color="text.primary" sx={{ fontWeight: 700, textTransform: 'lowercase', letterSpacing: '-0.01em' }}>
                {t('app.name')}
              </Typography>
            </Link>
            <Box sx={{ flexGrow: 1 }} />
            <ThemeModeButton />
            <RouteButton href="/workspace">
              {t('home.start')}
            </RouteButton>
          </Stack>
        </Container>
      </Box>

      <Container
        component="main"
        maxWidth="xl"
        sx={{
          flex: 1,
          display: 'flex',
          alignItems: 'center',
          py: { xs: 5, md: 7 },
        }}
      >
        <Box
          sx={{
            width: '100%',
            display: 'grid',
            gridTemplateColumns: { xs: '1fr', md: 'minmax(0, 0.88fr) minmax(0, 1.12fr)' },
            alignItems: 'center',
            gap: { xs: 5, md: 8, lg: 10 },
          }}
        >
          <Stack spacing={{ xs: 2.5, md: 3 }} sx={{ maxWidth: 560 }}>
            <Stack direction="row" spacing={1.25} sx={{ alignItems: 'center' }}>
              <Box sx={{ width: 24, height: 1, bgcolor: 'text.primary' }} />
              <Typography variant="body2" color="text.secondary">
                {t('home.eyebrow')}
              </Typography>
            </Stack>

            <Typography
              component="h1"
              variant="h1"
              sx={{
                maxWidth: 560,
                fontSize: { xs: '2.7rem', sm: '3.5rem', lg: '4.25rem' },
                lineHeight: 1.06,
                letterSpacing: '-0.055em',
              }}
            >
              {t('home.heroTitle')}
            </Typography>

            <Typography
              variant="h6"
              color="text.secondary"
              sx={{
                maxWidth: 480,
                fontWeight: 400,
                lineHeight: 1.65,
              }}
            >
              {t('home.heroBody')}
            </Typography>

            <Stack
              direction="row"
              spacing={{ xs: 1.5, sm: 2.5 }}
              useFlexGap
              sx={{ pt: 1, flexWrap: 'wrap' }}
            >
              {[
                { label: t('home.featureRead'), icon: <ArticleOutlined size={18}  strokeWidth={1.75}/> },
                { label: t('home.featureAnnotate'), icon: <BorderColorOutlined size={18}  strokeWidth={1.75}/> },
                { label: t('home.featureInspect'), icon: <ManageSearchOutlined size={18}  strokeWidth={1.75}/> },
              ].map(({ label, icon }) => (
                <Stack key={label} direction="row" spacing={0.75} sx={{ alignItems: 'center' }}>
                  <Box sx={{ display: 'flex', color: 'text.secondary' }}>{icon}</Box>
                  <Typography variant="body2" sx={{ fontWeight: 500 }}>
                    {label}
                  </Typography>
                </Stack>
              ))}
            </Stack>

            <Box sx={{ mt: 1, alignSelf: 'flex-start' }}>
              <RouteButton href="/workspace" size="large">
                {t('home.cta')}
              </RouteButton>
            </Box>
          </Stack>

          <Paper
            component="div"
            role="img"
            aria-label={t('home.mockupLabel')}
            variant="outlined"
            sx={{
              minWidth: 0,
              overflow: 'hidden',
              borderRadius: 2.5,
              bgcolor: 'background.paper',
              boxShadow: '0 24px 70px rgba(23, 23, 23, 0.1)',
              transform: { md: 'translateY(8px)' },
            }}
          >
            <Stack
              direction="row"
              spacing={1}
              sx={{ height: 48, px: 2, borderBottom: 1, borderColor: 'divider', alignItems: 'center' }}
            >
              <DescriptionOutlined size={18} aria-hidden="true" strokeWidth={1.75}/>
              <Typography variant="body2" sx={{ fontWeight: 600 }}>
                {t('app.name')}
              </Typography>
              <Box sx={{ flexGrow: 1 }} />
              <Box sx={{ width: 8, height: 8, borderRadius: '50%', bgcolor: 'text.disabled' }} />
              <Box sx={{ width: 8, height: 8, borderRadius: '50%', bgcolor: 'text.disabled' }} />
              <Box sx={{ width: 8, height: 8, borderRadius: '50%', bgcolor: 'text.disabled' }} />
            </Stack>

            <Box
              sx={{
                display: 'grid',
                gridTemplateColumns: { xs: '52px minmax(0, 1fr)', sm: '68px minmax(0, 1fr) 154px' },
                minHeight: { xs: 280, sm: 370, md: 410 },
                bgcolor: 'background.default',
              }}
            >
              <Stack
                spacing={1.25}
                sx={{
                  py: 2,
                  alignItems: 'center',
                  borderRight: 1,
                  borderColor: 'divider',
                  bgcolor: 'background.paper',
                }}
              >
                {[ArticleOutlined, SearchOutlined, BorderColorOutlined].map((Icon, index) => (
                  <Box
                    key={index}
                    sx={{
                      width: 34,
                      height: 34,
                      display: 'grid',
                      placeItems: 'center',
                      borderRadius: 1,
                      color: index === 0 ? 'text.primary' : 'text.secondary',
                      bgcolor: index === 0 ? 'action.selected' : 'transparent',
                    }}
                  >
                    <Icon fontSize="small" aria-hidden="true" />
                  </Box>
                ))}
              </Stack>

              <Box sx={{ display: 'grid', placeItems: 'center', p: { xs: 2, sm: 3, md: 4 }, minWidth: 0 }}>
                <Paper
                  elevation={0}
                  sx={{
                    width: '100%',
                    maxWidth: 300,
                    minHeight: { xs: 230, sm: 300 },
                    p: { xs: 2.5, sm: 3.5 },
                    border: 1,
                    borderColor: 'divider',
                    borderRadius: 0.5,
                    bgcolor: '#fff',
                    color: '#171717',
                  }}
                >
                  <Stack spacing={1.2}>
                    <Box sx={{ width: '58%', height: 9, borderRadius: 1, bgcolor: '#292929' }} />
                    <Box sx={{ width: '82%', height: 5, borderRadius: 1, bgcolor: '#d4d4d4' }} />
                    <Box sx={{ width: '68%', height: 5, borderRadius: 1, bgcolor: '#e5e5e5' }} />
                    <Divider sx={{ my: 1.5, borderColor: '#e5e5e5' }} />
                    <Box sx={{ width: '92%', height: 5, borderRadius: 1, bgcolor: '#d4d4d4' }} />
                    <Box sx={{ width: '100%', height: 5, borderRadius: 1, bgcolor: '#e5e5e5' }} />
                    <Box sx={{ width: '94%', height: 5, borderRadius: 1, bgcolor: '#e5e5e5' }} />
                    <Box sx={{ width: '76%', height: 5, borderRadius: 1, bgcolor: '#e5e5e5' }} />
                    <Paper
                      elevation={0}
                      sx={{
                        height: 76,
                        mt: 1,
                        border: 1,
                        borderColor: '#e5e5e5',
                        borderRadius: 0.5,
                        bgcolor: '#f5f5f4',
                      }}
                    />
                    <Box sx={{ width: '98%', height: 5, borderRadius: 1, bgcolor: '#e5e5e5' }} />
                    <Box sx={{ width: '80%', height: 5, borderRadius: 1, bgcolor: '#e5e5e5' }} />
                  </Stack>
                </Paper>
              </Box>

              <Stack
                spacing={2}
                sx={{
                  display: { xs: 'none', sm: 'flex' },
                  p: 2,
                  borderLeft: 1,
                  borderColor: 'divider',
                  bgcolor: 'background.paper',
                }}
              >
                <Typography variant="caption" color="text.secondary" sx={{ fontWeight: 600 }}>
                  {t('home.inspector')}
                </Typography>
                {['home.inspectorMetadata', 'home.inspectorDimensions', 'home.inspectorFonts'].map((item) => (
                  <Stack key={item} direction="row" spacing={1} sx={{ alignItems: 'center' }}>
                    <Box sx={{ width: 18, height: 18, border: 1, borderColor: 'divider', borderRadius: 0.5 }} />
                    <Typography variant="caption" color="text.secondary">
                      {t(item as TranslationKey)}
                    </Typography>
                  </Stack>
                ))}
              </Stack>
            </Box>
          </Paper>
        </Box>
      </Container>
    </Box>
  );
}
