(globalThis["TURBOPACK"] || (globalThis["TURBOPACK"] = [])).push(["chunks/[root-of-the-server]__07ijbya._.js",
"[externals]/node:buffer [external] (node:buffer, cjs)", ((__turbopack_context__, module, exports) => {

const mod = __turbopack_context__.x("node:buffer", () => require("node:buffer"));

module.exports = mod;
}),
"[externals]/node:async_hooks [external] (node:async_hooks, cjs)", ((__turbopack_context__, module, exports) => {

const mod = __turbopack_context__.x("node:async_hooks", () => require("node:async_hooks"));

module.exports = mod;
}),
"[project]/Documents/practice/nestora-rental/src/middleware.ts [middleware-edge] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "config",
    ()=>config,
    "middleware",
    ()=>middleware
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$Documents$2f$practice$2f$nestora$2d$rental$2f$node_modules$2f$next$2f$dist$2f$esm$2f$api$2f$server$2e$js__$5b$middleware$2d$edge$5d$__$28$ecmascript$29$__$3c$locals$3e$__ = __turbopack_context__.i("[project]/Documents/practice/nestora-rental/node_modules/next/dist/esm/api/server.js [middleware-edge] (ecmascript) <locals>");
var __TURBOPACK__imported__module__$5b$project$5d2f$Documents$2f$practice$2f$nestora$2d$rental$2f$node_modules$2f$next$2f$dist$2f$esm$2f$server$2f$web$2f$spec$2d$extension$2f$response$2e$js__$5b$middleware$2d$edge$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/Documents/practice/nestora-rental/node_modules/next/dist/esm/server/web/spec-extension/response.js [middleware-edge] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$Documents$2f$practice$2f$nestora$2d$rental$2f$node_modules$2f$jose$2f$dist$2f$webapi$2f$jwt$2f$verify$2e$js__$5b$middleware$2d$edge$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/Documents/practice/nestora-rental/node_modules/jose/dist/webapi/jwt/verify.js [middleware-edge] (ecmascript)");
;
;
// Public pages (no auth needed)
const publicPages = [
    '/',
    '/login',
    '/register'
];
// Public API routes (no auth needed)
const publicApiRoutes = [
    '/api/auth/login',
    '/api/auth/register',
    '/api/regions',
    '/api/locations'
];
// API routes that allow GET without auth
const publicGetApiRoutes = [
    '/api/properties',
    '/api/reviews'
];
// Rate limit store (in-memory, per-IP)
const rateLimitMap = new Map();
const RATE_LIMITS = {
    '/api/auth/login': {
        windowMs: 15 * 60 * 1000,
        max: 10
    },
    '/api/auth/register': {
        windowMs: 60 * 60 * 1000,
        max: 5
    },
    '/api/auth/password': {
        windowMs: 15 * 60 * 1000,
        max: 5
    },
    '/api/auth/avatar': {
        windowMs: 60 * 1000,
        max: 10
    },
    DEFAULT: {
        windowMs: 60 * 1000,
        max: 100
    }
};
function getRateLimit(pathname) {
    for (const [route, config] of Object.entries(RATE_LIMITS)){
        if (route !== 'DEFAULT' && pathname.startsWith(route)) return config;
    }
    return RATE_LIMITS.DEFAULT;
}
function checkRateLimit(ip, pathname) {
    const config = getRateLimit(pathname);
    const key = `${ip}:${pathname}`;
    const now = Date.now();
    const entry = rateLimitMap.get(key);
    if (!entry || now > entry.resetAt) {
        rateLimitMap.set(key, {
            count: 1,
            resetAt: now + config.windowMs
        });
        return true;
    }
    if (entry.count >= config.max) return false;
    entry.count++;
    return true;
}
// Clean up stale entries periodically
setInterval(()=>{
    const now = Date.now();
    for (const [key, entry] of rateLimitMap.entries()){
        if (now > entry.resetAt) rateLimitMap.delete(key);
    }
}, 60 * 1000);
async function middleware(req) {
    const { pathname } = req.nextUrl;
    // Skip static files
    if (pathname.startsWith('/_next') || pathname.startsWith('/favicon') || pathname.includes('.')) {
        return __TURBOPACK__imported__module__$5b$project$5d2f$Documents$2f$practice$2f$nestora$2d$rental$2f$node_modules$2f$next$2f$dist$2f$esm$2f$server$2f$web$2f$spec$2d$extension$2f$response$2e$js__$5b$middleware$2d$edge$5d$__$28$ecmascript$29$__["NextResponse"].next();
    }
    // Rate limiting on API routes
    if (pathname.startsWith('/api/')) {
        const ip = req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || 'unknown';
        if (!checkRateLimit(ip, pathname)) {
            return __TURBOPACK__imported__module__$5b$project$5d2f$Documents$2f$practice$2f$nestora$2d$rental$2f$node_modules$2f$next$2f$dist$2f$esm$2f$server$2f$web$2f$spec$2d$extension$2f$response$2e$js__$5b$middleware$2d$edge$5d$__$28$ecmascript$29$__["NextResponse"].json({
                success: false,
                message: 'Too many requests. Please try again later.'
            }, {
                status: 429
            });
        }
    }
    // Check if it's a public page
    if (publicPages.includes(pathname)) {
        return __TURBOPACK__imported__module__$5b$project$5d2f$Documents$2f$practice$2f$nestora$2d$rental$2f$node_modules$2f$next$2f$dist$2f$esm$2f$server$2f$web$2f$spec$2d$extension$2f$response$2e$js__$5b$middleware$2d$edge$5d$__$28$ecmascript$29$__["NextResponse"].next();
    }
    // Check if it's a public API route
    if (publicApiRoutes.some((route)=>pathname.startsWith(route))) {
        return __TURBOPACK__imported__module__$5b$project$5d2f$Documents$2f$practice$2f$nestora$2d$rental$2f$node_modules$2f$next$2f$dist$2f$esm$2f$server$2f$web$2f$spec$2d$extension$2f$response$2e$js__$5b$middleware$2d$edge$5d$__$28$ecmascript$29$__["NextResponse"].next();
    }
    // Allow GET on public API routes
    if (req.method === 'GET' && publicGetApiRoutes.some((route)=>pathname.startsWith(route))) {
        return __TURBOPACK__imported__module__$5b$project$5d2f$Documents$2f$practice$2f$nestora$2d$rental$2f$node_modules$2f$next$2f$dist$2f$esm$2f$server$2f$web$2f$spec$2d$extension$2f$response$2e$js__$5b$middleware$2d$edge$5d$__$28$ecmascript$29$__["NextResponse"].next();
    }
    // Auth check for protected routes
    const token = req.cookies.get('token')?.value || req.headers.get('authorization')?.replace('Bearer ', '');
    if (!token) {
        if (pathname.startsWith('/api/')) {
            return __TURBOPACK__imported__module__$5b$project$5d2f$Documents$2f$practice$2f$nestora$2d$rental$2f$node_modules$2f$next$2f$dist$2f$esm$2f$server$2f$web$2f$spec$2d$extension$2f$response$2e$js__$5b$middleware$2d$edge$5d$__$28$ecmascript$29$__["NextResponse"].json({
                success: false,
                message: 'Authentication required'
            }, {
                status: 401
            });
        }
        return __TURBOPACK__imported__module__$5b$project$5d2f$Documents$2f$practice$2f$nestora$2d$rental$2f$node_modules$2f$next$2f$dist$2f$esm$2f$server$2f$web$2f$spec$2d$extension$2f$response$2e$js__$5b$middleware$2d$edge$5d$__$28$ecmascript$29$__["NextResponse"].redirect(new URL('/login', req.url));
    }
    try {
        const secret = new TextEncoder().encode(process.env.JWT_SECRET);
        const { payload } = await (0, __TURBOPACK__imported__module__$5b$project$5d2f$Documents$2f$practice$2f$nestora$2d$rental$2f$node_modules$2f$jose$2f$dist$2f$webapi$2f$jwt$2f$verify$2e$js__$5b$middleware$2d$edge$5d$__$28$ecmascript$29$__["jwtVerify"])(token, secret);
        // Attach user ID to request headers for downstream use
        const response = __TURBOPACK__imported__module__$5b$project$5d2f$Documents$2f$practice$2f$nestora$2d$rental$2f$node_modules$2f$next$2f$dist$2f$esm$2f$server$2f$web$2f$spec$2d$extension$2f$response$2e$js__$5b$middleware$2d$edge$5d$__$28$ecmascript$29$__["NextResponse"].next();
        response.headers.set('x-user-id', payload.id);
        return response;
    } catch  {
        if (pathname.startsWith('/api/')) {
            return __TURBOPACK__imported__module__$5b$project$5d2f$Documents$2f$practice$2f$nestora$2d$rental$2f$node_modules$2f$next$2f$dist$2f$esm$2f$server$2f$web$2f$spec$2d$extension$2f$response$2e$js__$5b$middleware$2d$edge$5d$__$28$ecmascript$29$__["NextResponse"].json({
                success: false,
                message: 'Invalid or expired token'
            }, {
                status: 401
            });
        }
        // Clear invalid cookie and redirect
        const response = __TURBOPACK__imported__module__$5b$project$5d2f$Documents$2f$practice$2f$nestora$2d$rental$2f$node_modules$2f$next$2f$dist$2f$esm$2f$server$2f$web$2f$spec$2d$extension$2f$response$2e$js__$5b$middleware$2d$edge$5d$__$28$ecmascript$29$__["NextResponse"].redirect(new URL('/login', req.url));
        response.cookies.delete('token');
        return response;
    }
}
const config = {
    matcher: [
        '/((?!_next/static|_next/image|favicon.ico).*)'
    ]
};
}),
]);

//# sourceMappingURL=%5Broot-of-the-server%5D__07ijbya._.js.map