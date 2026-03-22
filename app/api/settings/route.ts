// app/api/settings/route.ts
import { NextRequest, NextResponse } from 'next/server';
import { query } from '@/lib/db';

// Get settings
export async function GET() {
  try {
    const connResult = await query(
      'SELECT id FROM connections LIMIT 1'
    );

    if (connResult.rows.length === 0) {
      return NextResponse.json({ settings: {} });
    }

    const connectionId = connResult.rows[0].id;

    const result = await query(
      'SELECT key, value FROM settings WHERE connection_id = $1',
      [connectionId]
    );

    const settings: Record<string, string> = {};
    result.rows.forEach(row => {
      settings[row.key] = row.value;
    });

    return NextResponse.json({ settings });
  } catch (error: any) {
    return NextResponse.json(
      { error: error.message },
      { status: 500 }
    );
  }
}

// Update settings
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { key, value } = body;

    const connResult = await query(
      'SELECT id FROM connections LIMIT 1'
    );

    if (connResult.rows.length === 0) {
      return NextResponse.json(
        { error: 'No connection found' },
        { status: 400 }
      );
    }

    const connectionId = connResult.rows[0].id;

    await query(
      `INSERT INTO settings (connection_id, key, value) 
       VALUES ($1, $2, $3)
       ON CONFLICT (connection_id, key) 
       DO UPDATE SET value = $3`,
      [connectionId, key, value]
    );

    return NextResponse.json({
      success: true,
      message: 'Setting saved',
    });
  } catch (error: any) {
    return NextResponse.json(
      { error: error.message },
      { status: 500 }
    );
  }
}