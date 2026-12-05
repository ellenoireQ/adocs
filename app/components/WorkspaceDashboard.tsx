'use client';

import Link from 'next/link';
import { useState } from 'react';

import { Box, Container, IconButton, Paper, Stack, Tooltip, Typography } from '@mui/material';
import { usePDF } from '../context/PDFContext';
import RouteButton from './RouteButton';
import { TOOLS } from '../lib/tool-catalog';
import ThemeModeButton from './ThemeModeButton';
import LanguageSwitcher from './LanguageSwitcher';
import { useI18n } from '../lib/i18n/I18nProvider';
import type { TranslationKey } from '../lib/i18n/messages';
import { Newspaper as ArticleOutlined, ArrowRight as ArrowForward, LayoutDashboard as DashboardOutlined, FileText as DescriptionOutlined, FolderOpen as FolderOpenOutlined, ScanSearch as ManageSearchOutlined, PanelLeft } from 'lucide-react';

const navigation: { titleKey: TranslationKey; href: string; icon: typeof DashboardOutlined; selected: boolean }[] = [
  { titleKey: 'nav.overview', href: '/workspace', icon: DashboardOutlined, selected: true },
  { titleKey: 'nav.pdfEditor', href: '/editor', icon: ArticleOutlined, selected: false },
  { titleKey: 'nav.inspectPdf', href: '/inspect', icon: ManageSearchOutlined, selected: false },
  { titleKey: 'nav.convertToWord', href: '/convert', icon: DescriptionOutlined, selected: false },
];

export default function WorkspaceDashboard() {
  const { document } = usePDF();
  const { t } = useI18n();
  const [sidebarExpanded, setSidebarExpanded] = useState(true);

  const tools = [
    {
      title: t('dashboard.inspectTitle'),
      description: t('dashboard.inspectDescription'),
      href: '/inspect',
      icon: ManageSearchOutlined,
    },
    {
      title: t('dashboard.convertTitle'),
      description: t('dashboard.convertDescription'),
      href: '/convert',
      icon: DescriptionOutlined,
    },
    ...TOOLS.map((tool) => ({
      title: t(`tool.${tool.slug}.title` as TranslationKey),
      description: t(`tool.${tool.slug}.description` as TranslationKey),
      href: `/tools/${tool.slug}`,
      icon: tool.icon,
    })),
  ];

  return (
    <Box sx={{ minHeight: '100svh', display: 'flex', bgcolor: 'background.paper' }}>
      <Box
        component="aside"
        aria-label={t('app.navLabel')}
        sx={{
          width: sidebarExpanded ? 248 : 72,
          flexShrink: 0,
          position: 'sticky',
          top: 0,
          height: '100svh',
          alignSelf: 'flex-start',
          display: { xs: 'none', md: 'flex' },
          flexDirection: 'column',
          borderRight: 1,
          borderColor: 'divider',
          bgcolor: 'background.default',
          transition: 'width 180ms ease',
          '@media (prefers-reduced-motion: reduce)': { transition: 'none' },
        }}
      >
        <Stack
          direction="row"
          sx={{
            minHeight: 64,
            px: sidebarExpanded ? 2 : 0,
            alignItems: 'center',
            justifyContent: sidebarExpanded ? 'flex-start' : 'center',
          }}
        >
          <Link
            href="/workspace"
            aria-label={t('app.workspaceLabel')}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 10,
              minWidth: 0,
              color: 'inherit',
              textDecoration: 'none',
            }}
          >
            <Box component="img" src="/brand/papermind-icon.svg" alt="" aria-hidden="true" className="brand-icon-light" sx={{ width: 44, height: 44, flexShrink: 0 }} />
            <Box component="img" src="/brand/papermind-icon-white.svg" alt="" aria-hidden="true" className="brand-icon-dark" sx={{ width: 44, height: 44, flexShrink: 0 }} />
            {sidebarExpanded && (
              <Typography variant="h6" sx={{ fontWeight: 700, textTransform: 'lowercase', letterSpacing: '-0.01em' }}>
                {t('app.name')}
              </Typography>
            )}
          </Link>
        </Stack>

        <Box sx={{ px: sidebarExpanded ? 1.5 : 1, pt: 2 }}>
          {sidebarExpanded && (
            <Typography
              variant="caption"
              color="text.secondary"
              sx={{ px: 1.25, letterSpacing: '0.08em', fontWeight: 600 }}
            >
              {t('nav.workspace').toUpperCase()}
            </Typography>
          )}
          <Stack
            id="workspace-navigation"
            component="nav"
            aria-label={t('nav.workspace')}
            spacing={0.25}
            sx={{ mt: sidebarExpanded ? 1 : 0 }}
          >
            {navigation.map(({ titleKey, href, icon: Icon, selected }) => {
              const title = t(titleKey);
              return (
              <Tooltip key={href} title={sidebarExpanded ? '' : title} placement="right">
                <Stack
                  component={Link}
                  href={href}
                  aria-label={title}
                  aria-current={selected ? 'page' : undefined}
                  direction="row"
                  spacing={sidebarExpanded ? 1.25 : 0}
                  sx={{
                    width: '100%',
                    minHeight: 38,
                    px: sidebarExpanded ? 1.25 : 0,
                    alignItems: 'center',
                    justifyContent: sidebarExpanded ? 'flex-start' : 'center',
                    borderRadius: 1,
                    color: selected ? 'text.primary' : 'text.secondary',
                    textDecoration: 'none',
                    bgcolor: selected ? 'action.selected' : 'transparent',
                    '&:hover': { bgcolor: 'action.hover', color: 'text.primary' },
                    '&:focus-visible': { outline: '2px solid', outlineColor: 'primary.main' },
                  }}
                >
                  <Icon fontSize="small" aria-hidden="true" />
                  {sidebarExpanded && (
                    <Typography variant="body2" sx={{ fontWeight: selected ? 600 : 400 }}>
                      {title}
                    </Typography>
                  )}
                </Stack>
              </Tooltip>
              );
            })}
          </Stack>
        </Box>

        <Box sx={{ flexGrow: 1 }} />
        <Stack
          direction="row"
          spacing={1}
          sx={{
            px: sidebarExpanded ? 1.5 : 0,
            py: 1.25,
            alignItems: 'center',
            justifyContent: sidebarExpanded ? 'flex-start' : 'center',
            borderTop: 1,
            borderColor: 'divider',
          }}
        >
          <ThemeModeButton />
          {sidebarExpanded && (
            <Typography variant="body2" color="text.secondary">
              {t('nav.appearance')}
            </Typography>
          )}
        </Stack>
        <Box sx={{ px: sidebarExpanded ? 1.5 : 1, pb: 1.25, display: 'flex', justifyContent: sidebarExpanded ? 'flex-start' : 'center' }}>
          <LanguageSwitcher />
        </Box>
      </Box>

      <Box sx={{ flex: 1, minWidth: 0 }}>
        <Box
          component="header"
          sx={{ minHeight: 60, borderBottom: 1, borderColor: 'divider', bgcolor: 'background.paper' }}
        >
          <Container maxWidth="lg" sx={{ minHeight: 60, display: 'flex', alignItems: 'center' }}>
            <Stack direction="row" spacing={1} sx={{ display: { xs: 'none', md: 'flex' }, alignItems: 'center' }}>
              <Tooltip title={sidebarExpanded ? t('nav.collapseSidebar') : t('nav.expandSidebar')}>
                <IconButton
                  size="small"
                  onClick={() => setSidebarExpanded((expanded) => !expanded)}
                  aria-label={sidebarExpanded ? t('nav.collapseSidebar') : t('nav.expandSidebar')}
                  aria-expanded={sidebarExpanded}
                  aria-controls="workspace-navigation"
                >
                  <PanelLeft size={18} aria-hidden="true" />
                </IconButton>
              </Tooltip>
              <Typography variant="body2" color="text.secondary">
                {t('nav.breadcrumb')}
              </Typography>
            </Stack>
            <Stack direction="row" spacing={1} sx={{ display: { xs: 'flex', md: 'none' }, alignItems: 'center' }}>
              <DescriptionOutlined size={18} aria-hidden="true"  strokeWidth={1.75}/>
              <Typography variant="body2" sx={{ fontWeight: 600 }}>
                {t('app.name')}
              </Typography>
            </Stack>
            <Box sx={{ flexGrow: 1 }} />
            <Stack direction="row" spacing={1} sx={{ display: { xs: 'flex', md: 'none' }, alignItems: 'center' }}>
              <LanguageSwitcher />
              <ThemeModeButton />
            </Stack>
          </Container>
        </Box>

        <Container component="main" maxWidth="lg" sx={{ py: { xs: 4, md: 6 } }}>
          <Stack spacing={{ xs: 4, md: 5 }}>
            <Box>
              <Typography
                component="h1"
                variant="h1"
                sx={{ fontSize: { xs: '2rem', sm: '2.5rem' }, fontWeight: 700, letterSpacing: '-0.045em' }}
              >
                {t('dashboard.title')}
              </Typography>
              <Typography variant="body1" color="text.secondary" sx={{ mt: 1, fontWeight: 400 }}>
                {t('dashboard.subtitle')}
              </Typography>
            </Box>

            <Box component="section" aria-labelledby="current-document-heading">
              <Typography
                id="current-document-heading"
                component="h2"
                variant="subtitle2"
                sx={{ mb: 1.5, fontWeight: 600 }}
              >
                {document ? t('dashboard.currentlyOpen') : t('dashboard.getStarted')}
              </Typography>
              <Paper
                variant="outlined"
                sx={{
                  p: { xs: 2.5, sm: 3 },
                  borderRadius: 1.5,
                  bgcolor: 'background.paper',
                }}
              >
                <Stack
                  direction={{ xs: 'column', sm: 'row' }}
                  spacing={2}
                  sx={{ alignItems: { sm: 'center' } }}
                >
                  <Box
                    sx={{
                      width: 42,
                      height: 42,
                      flexShrink: 0,
                      display: 'grid',
                      placeItems: 'center',
                      border: 1,
                      borderColor: 'divider',
                      borderRadius: 1,
                      color: 'text.secondary',
                    }}
                  >
                    {document ? <ArticleOutlined aria-hidden="true"  size={18} strokeWidth={1.75}/> : <FolderOpenOutlined aria-hidden="true"  size={18} strokeWidth={1.75}/>}
                  </Box>
                  <Box sx={{ flex: 1, minWidth: 0 }}>
                    <Typography component="h3" variant="subtitle1" sx={{ fontWeight: 600, overflowWrap: 'anywhere' }}>
                      {document ? document.fileName : t('dashboard.noDocument')}
                    </Typography>
                    <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5, fontWeight: 400 }}>
                      {document
                        ? document.numPages === 1
                          ? t('dashboard.pageCountOne')
                          : t('dashboard.pageCount', { count: document.numPages })
                        : t('dashboard.chooseDocument')}
                    </Typography>
                  </Box>
                  <RouteButton href="/editor" size="small">
                    {document ? t('dashboard.continueEditing') : t('dashboard.openPdf')}
                  </RouteButton>
                </Stack>
              </Paper>
            </Box>

            <Box component="section" aria-labelledby="tools-heading">
              <Typography id="tools-heading" component="h2" variant="subtitle2" sx={{ mb: 1.5, fontWeight: 600 }}>
                {t('dashboard.tools')}
              </Typography>
              <Box
                sx={{
                  display: 'grid',
                  gridTemplateColumns: { xs: '1fr', sm: 'repeat(2, minmax(0, 1fr))' },
                  gap: 1.5,
                }}
              >
                {tools.map(({ title, description, href, icon: Icon }) => (
                  <Box
                    key={href}
                    sx={{
                      minWidth: 0,
                      borderRadius: 1.5,
                      '&:focus-within': {
                        outline: '2px solid',
                        outlineColor: 'primary.main',
                        outlineOffset: 2,
                      },
                    }}
                  >
                    <Link
                      href={href}
                      style={{ display: 'block', height: '100%', color: 'inherit', textDecoration: 'none', borderRadius: 12 }}
                    >
                      <Paper
                        variant="outlined"
                        sx={{
                          height: '100%',
                          minHeight: 124,
                          p: 2.5,
                          display: 'flex',
                          flexDirection: 'column',
                          borderRadius: 1.5,
                          transition: 'transform 150ms ease, border-color 150ms ease',
                          '&:hover': { transform: 'translateY(-2px)', borderColor: 'text.secondary' },
                          '@media (prefers-reduced-motion: reduce)': {
                            transition: 'none',
                            '&:hover': { transform: 'none' },
                          },
                        }}
                      >
                        <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
                          <Icon size={18} strokeWidth={1.75} aria-hidden="true" />
                          <Typography component="h3" variant="subtitle1" sx={{ fontWeight: 600 }}>
                            {title}
                          </Typography>
                          <Box sx={{ flexGrow: 1 }} />
                          <ArrowForward size={18} color="action" aria-hidden="true"  strokeWidth={1.75}/>
                        </Stack>
                        <Typography variant="body2" color="text.secondary" sx={{ mt: 1, fontWeight: 400, lineHeight: 1.6 }}>
                          {description}
                        </Typography>
                      </Paper>
                    </Link>
                  </Box>
                ))}
              </Box>
            </Box>
          </Stack>
        </Container>
      </Box>
    </Box>
  );
}
