import { NextResponse } from 'next/server';
import { auth } from '@/lib/auth/server';
import { sql } from '@/lib/neon';

export async function GET() {
    const { data: session } = await auth.getSession();
    if (!session?.user) {
        return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const userId = session.user.id;

    try {
        // Ensure user_profiles row exists (lazy create on first access)
        await sql`
            INSERT INTO user_profiles (user_id)
            VALUES (${userId})
            ON CONFLICT (user_id) DO NOTHING
        `;

        const rows = await sql`
            SELECT
                p.user_id,
                p.display_name,
                p.avatar_url,
                p.preferences,
                p.created_at,
                p.updated_at
            FROM user_profiles p
            WHERE p.user_id = ${userId}
        `;

        const profile = rows[0];

        return NextResponse.json({
            id: userId,
            email: session.user.email,
            name: session.user.name,
            image: session.user.image,
            displayName: profile?.display_name ?? session.user.name,
            avatarUrl: profile?.avatar_url ?? session.user.image,
            preferences: profile?.preferences ?? {},
            createdAt: profile?.created_at,
        });
    } catch (error) {
        console.error('Error fetching user profile:', error);
        return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
    }
}

export async function PATCH(req: Request) {
    const { data: session } = await auth.getSession();
    if (!session?.user) {
        return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    try {
        const { displayName, avatarUrl, preferences } = await req.json();

        const rows = await sql`
            UPDATE user_profiles
            SET
                display_name = COALESCE(${displayName ?? null}, display_name),
                avatar_url   = COALESCE(${avatarUrl ?? null}, avatar_url),
                preferences  = CASE
                    WHEN ${preferences ?? null}::text IS NOT NULL
                    THEN preferences || ${JSON.stringify(preferences ?? {})}::jsonb
                    ELSE preferences
                END
            WHERE user_id = ${session.user.id}
            RETURNING user_id, display_name, avatar_url, preferences, updated_at
        `;

        return NextResponse.json(rows[0]);
    } catch (error) {
        console.error('Error updating user profile:', error);
        return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
    }
}
