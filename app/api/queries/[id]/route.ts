// app/api/queries/[id]/route.ts
import { NextRequest, NextResponse } from 'next/server';
import { query } from '@/lib/db';

export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const queryId = params.id;

    const result = await query(
      `SELECT 
        query_id,
        query_text,
        user_name,
        warehouse_name,
        warehouse_size,
        cost_usd,
        credits_used,
        execution_time_ms,
        start_time
      FROM queries
      WHERE query_id = $1`,
      [queryId]
    );

    if (result.rows.length === 0) {
      return NextResponse.json(
        { error: 'Query not found' },
        { status: 404 }
      );
    }

    const row = result.rows[0];

    return NextResponse.json({
      query_id: row.query_id,
      query_text: row.query_text,
      user_name: row.user_name,
      warehouse_name: row.warehouse_name,
      warehouse_size: row.warehouse_size,
      cost_usd: parseFloat(row.cost_usd).toFixed(4),
      credits_used: parseFloat(row.credits_used).toFixed(6),
      execution_time_ms: row.execution_time_ms,
      start_time: row.start_time,
    });
  } catch (error: any) {
    console.error('Error fetching query details:', error);
    return NextResponse.json(
      { error: error.message },
      { status: 500 }
    );
  }
}