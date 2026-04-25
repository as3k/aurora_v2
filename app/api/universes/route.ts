import { NextResponse } from 'next/server';
import { auth } from '@/lib/auth/server';
import { sql } from '@/lib/neon';

export async function GET() {
    const { data: session } = await auth.getSession();
    if (!session?.user) {
        return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    try {
        const rows = await sql`
            SELECT id, data, video_url
            FROM universes
            WHERE user_id = ${session.user.id}
            ORDER BY created_at ASC
        `;
        // Map snake_case → camelCase to match shape lib/db.ts expects
        return NextResponse.json(rows.map((r: any) => ({
            id: r.id,
            data: r.data,
            videoUrl: r.video_url,
        })));
    } catch (error) {
        console.error('Error fetching universes:', error);
        return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
    }
}

export async function POST(req: Request) {
    const { data: session } = await auth.getSession();
    if (!session?.user) {
        return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    try {
        const body = await req.json();
        const { id, data, videoUrl } = body;

        if (!id || !data) {
            return NextResponse.json({ error: 'Missing required fields' }, { status: 400 });
        }

        const rows = await sql`
            INSERT INTO universes (id, user_id, data, video_url)
            VALUES (${id}, ${session.user.id}, ${JSON.stringify(data)}, ${videoUrl ?? null})
            ON CONFLICT (id) DO UPDATE
                SET data = EXCLUDED.data,
                    video_url = EXCLUDED.video_url
            RETURNING id, data, video_url, created_at, updated_at
        `;

        return NextResponse.json(rows[0]);
    } catch (error) {
        console.error('Error saving universe:', error);
        return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
    }
}

export async function DELETE(req: Request) {
    const { data: session } = await auth.getSession();
    if (!session?.user) {
        return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    try {
        const { universeId } = await req.json();
        if (!universeId) {
            return NextResponse.json({ error: 'Missing universeId' }, { status: 400 });
        }

        await sql`
            DELETE FROM universes
            WHERE id = ${universeId} AND user_id = ${session.user.id}
        `;

        // RLS means delete is a no-op if row doesn't exist or belongs to another user —
        // return success either way (matches old Prisma P2025 behaviour).
        return NextResponse.json({ success: true });
    } catch (error) {
        console.error('Error deleting universe:', error);
        return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
    }
}
