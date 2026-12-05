import { NextResponse, type NextRequest } from 'next/server';
import { getToolBySlug } from './app/lib/tool-catalog';

// Unknown tool slugs must answer 404 before streaming starts. A notFound() call inside the
// page runs after the 200 shell is sent, so the status would be a soft 404.
export function proxy(request: NextRequest) {
  const slug = request.nextUrl.pathname.split('/')[2] ?? '';
  if (getToolBySlug(slug)) return NextResponse.next();

  return NextResponse.rewrite(new URL('/_not-found', request.url), { status: 404 });
}

export const config = {
  matcher: '/tools/:slug',
};
