import { NextRequest, NextResponse } from 'next/server';
import { jwtVerify } from 'jose';

// Public pages (no auth needed)
const publicPages = ['/', '/login', '/register'];

// Public API routes (no auth needed)
const publicApiRoutes = [
  '/api/auth/login',
  '/api/auth/register',
  '/api/regions',
  '/api/locations',
];

// API routes that allow GET without auth
const publicGetApiRoutes = ['/api/properties', '/api/reviews'];

// Rate limit store (in-memory, per-IP)
const rateLimitMap = new Map<string, { count: number; resetAt: number }>();

const RATE_LIMITS: Record<string, { windowMs: number; max: number }> = {
  '/api/auth/login': { windowMs: 15 * 60 * 1000, max: 10 },
  '/api/auth/register': { windowMs: 60 * 60 * 1000, max: 5 },
  '/api/auth/password': { windowMs: 15 * 60 * 1000, max: 5 },
  '/api/auth/avatar': { windowMs: 60 * 1000, max: 10 },
  DEFAULT: { windowMs: 60 * 1000, max: 100 },
};

function getRateLimit(pathname: string) {
  for (const [route, config] of Object.entries(RATE_LIMITS)) {
    if (route !== 'DEFAULT' && pathname.startsWith(route)) return config;
  }
  return RATE_LIMITS.DEFAULT;
}

function checkRateLimit(ip: string, pathname: string): boolean {
  const config = getRateLimit(pathname);
  const key = `${ip}:${pathname}`;
  const now = Date.now();
  const entry = rateLimitMap.get(key);

  if (!entry || now > entry.resetAt) {
    rateLimitMap.set(key, { count: 1, resetAt: now + config.windowMs });
    return true;
  }

  if (entry.count >= config.max) return false;

  entry.count++;
  return true;
}

// Clean up stale entries periodically
setInterval(() => {
  const now = Date.now();
  for (const [key, entry] of rateLimitMap.entries()) {
    if (now > entry.resetAt) rateLimitMap.delete(key);
  }
}, 60 * 1000);

export async function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;

  // Skip static files
  if (
    pathname.startsWith('/_next') ||
    pathname.startsWith('/favicon') ||
    pathname.includes('.')
  ) {
    return NextResponse.next();
  }

  // Rate limiting on API routes
  if (pathname.startsWith('/api/')) {
    const ip = req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || 'unknown';
    if (!checkRateLimit(ip, pathname)) {
      return NextResponse.json(
        { success: false, message: 'Too many requests. Please try again later.' },
        { status: 429 }
      );
    }
  }

  // Check if it's a public page
  if (publicPages.includes(pathname)) {
    return NextResponse.next();
  }

  // Check if it's a public API route
  if (publicApiRoutes.some((route) => pathname.startsWith(route))) {
    return NextResponse.next();
  }

  // Allow GET on public API routes
  if (req.method === 'GET' && publicGetApiRoutes.some((route) => pathname.startsWith(route))) {
    return NextResponse.next();
  }

  // Auth check for protected routes
  const token =
    req.cookies.get('token')?.value ||
    req.headers.get('authorization')?.replace('Bearer ', '');

  if (!token) {
    if (pathname.startsWith('/api/')) {
      return NextResponse.json(
        { success: false, message: 'Authentication required' },
        { status: 401 }
      );
    }
    return NextResponse.redirect(new URL('/login', req.url));
  }

  try {
    const secret = new TextEncoder().encode(process.env.JWT_SECRET);
    const { payload } = await jwtVerify(token, secret);

    // Attach user ID to request headers for downstream use
    const response = NextResponse.next();
    response.headers.set('x-user-id', payload.id as string);
    return response;
  } catch {
    if (pathname.startsWith('/api/')) {
      return NextResponse.json(
        { success: false, message: 'Invalid or expired token' },
        { status: 401 }
      );
    }
    // Clear invalid cookie and redirect
    const response = NextResponse.redirect(new URL('/login', req.url));
    response.cookies.delete('token');
    return response;
  }
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico).*)'],
};
