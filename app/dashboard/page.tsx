import Link from 'next/link';
import {
  ArrowForward,
  ArticleOutlined,
  DescriptionOutlined,
  ManageSearchOutlined,
} from '@mui/icons-material';
import {
  Box,
  Card,
  Container,
  Stack,
  Typography,
} from '@mui/material';
import ThemeModeButton from '../components/ThemeModeButton';

const tools = [
  {
    title: 'PDF workspace',
    description: 'Read pages, navigate the document, and add annotations or edits.',
    action: 'Open workspace',
    href: '/workspace',
    icon: ArticleOutlined,
  },
  {
    title: 'Inspect a PDF',
    description: 'Review metadata, page dimensions, fonts, images, and extracted text.',
    action: 'Inspect a document',
    href: '/inspect',
    icon: ManageSearchOutlined,
  },
  {
    title: 'Convert PDF to Word',
    description: 'Create an editable Word document with best-effort text and image layout.',
    action: 'Convert a document',
    href: '/convert',
    icon: DescriptionOutlined,
  },
];

export const metadata = {
  title: 'Dashboard | PaperMind',
  description: 'Choose a PDF workspace tool.',
};

export default function DashboardPage() {
  return (
    <Box sx={{ minHeight: '100svh', bgcolor: 'background.default' }}>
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
              <DescriptionOutlined sx={{ fontSize: 24 }} aria-hidden="true" />
              <Typography variant="h6" color="text.primary">
                PaperMind
              </Typography>
            </Link>
            <Box sx={{ flexGrow: 1 }} />
            <ThemeModeButton />
            <Link
              href="/"
              style={{ padding: '8px 12px', color: 'inherit', textDecoration: 'none' }}
            >
              <Typography variant="body2" color="text.secondary">
                Back to home
              </Typography>
            </Link>
          </Stack>
        </Container>
      </Box>

      <Container component="main" maxWidth="lg" sx={{ py: { xs: 5, md: 9 } }}>
        <Stack spacing={1.5} sx={{ mb: { xs: 4, md: 6 }, maxWidth: 620 }}>
          <Typography
            component="h1"
            variant="h1"
            sx={{
              fontSize: { xs: '2.25rem', sm: '3rem' },
              lineHeight: 1.12,
              letterSpacing: '-0.045em',
            }}
          >
            Choose a tool
          </Typography>
          <Typography variant="h6" color="text.secondary" sx={{ fontWeight: 400, lineHeight: 1.6 }}>
            Select a task, then add the PDF you want to work with.
          </Typography>
        </Stack>

        <Box
          sx={{
            display: 'grid',
            gridTemplateColumns: { xs: '1fr', sm: 'repeat(2, minmax(0, 1fr))', lg: 'repeat(3, minmax(0, 1fr))' },
            gap: { xs: 2, md: 2.5 },
          }}
        >
          {tools.map(({ title, description, action, href, icon: Icon }) => (
            <Box
              key={href}
              sx={{
                minWidth: 0,
                borderRadius: 2,
                '&:focus-within': {
                  outline: '3px solid',
                  outlineColor: 'primary.main',
                  outlineOffset: 3,
                },
              }}
            >
              <Link
                href={href}
                style={{ display: 'block', color: 'inherit', textDecoration: 'none', borderRadius: 16 }}
              >
              <Card
                variant="outlined"
                sx={{
                  height: '100%',
                  minHeight: 260,
                  p: { xs: 2.5, md: 3 },
                  display: 'flex',
                  flexDirection: 'column',
                  borderRadius: 2,
                  bgcolor: 'background.paper',
                  transition: 'transform 160ms ease, border-color 160ms ease, box-shadow 160ms ease',
                  '&:hover': {
                    transform: 'translateY(-2px)',
                    borderColor: 'text.secondary',
                    boxShadow: '0 12px 32px rgba(23, 23, 23, 0.08)',
                  },
                  '@media (prefers-reduced-motion: reduce)': {
                    transition: 'none',
                    '&:hover': { transform: 'none' },
                  },
                }}
              >
                <Box
                  sx={{
                    width: 44,
                    height: 44,
                    mb: 3,
                    display: 'grid',
                    placeItems: 'center',
                    border: 1,
                    borderColor: 'divider',
                    borderRadius: 1.25,
                    color: 'text.primary',
                  }}
                >
                  <Icon aria-hidden="true" />
                </Box>
                <Typography component="h2" variant="h5" sx={{ mb: 1 }}>
                  {title}
                </Typography>
                <Typography variant="body2" color="text.secondary" sx={{ lineHeight: 1.7 }}>
                  {description}
                </Typography>
                <Stack
                  direction="row"
                  spacing={1}
                  sx={{ mt: 'auto', pt: 3, fontWeight: 600, color: 'text.primary', alignItems: 'center' }}
                >
                  <Typography variant="body2" sx={{ fontWeight: 600 }}>
                    {action}
                  </Typography>
                  <ArrowForward fontSize="small" aria-hidden="true" />
                </Stack>
              </Card>
              </Link>
            </Box>
          ))}
        </Box>
      </Container>
    </Box>
  );
}
