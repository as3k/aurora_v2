import { auth } from '@/lib/auth/server';

// Refreshes session tokens on every request — does NOT redirect unauthenticated
// users because the app is offline-first (401 from /api/universes is handled gracefully).
export const middleware = auth.middleware();

export const config = {
    matcher: [
        '/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)',
    ],
};
