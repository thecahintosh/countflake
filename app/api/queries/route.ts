// app/api/queries/route.ts
import { NextRequest, NextResponse } from 'next/server';
import { query } from '@/lib/db';

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const page = parseInt(searchParams.get('page') || '1');
    const limit = parseInt(searchParams.get('limit') || '50');
    const sortBy = searchParams.get('sort') || 'start_time';
    const sortOrder = searchParams.get('order') || 'DESC';
    const userFilter = searchParams.get('user') || '';
    const minCost = searchParams.get('min_cost') || '';

    const offset = (page - 1) * limit;

    // Build WHERE clause
    let whereConditions = [`start_time >= NOW() - INTERVAL '7 days'`];
    const params: any[] = [];
    let paramIndex = 1;

    if (userFilter) {
      whereConditions.push(`user_name = $${paramIndex}`);
      params.push(userFilter);
      paramIndex++;
    }

    if (minCost) {
      whereConditions.push(`cost_usd >= $${paramIndex}`);
      params.push(parseFloat(minCost));
      paramIndex++;
    }

    const whereClause = whereConditions.join(' AND ');

    // Valid sort columns
    const validSortColumns = ['start_time', 'cost_usd', 'execution_time_ms'];
    const sortColumn = validSortColumns.includes(sortBy) ? sortBy : 'start_time';
    const order = sortOrder.toUpperCase() === 'ASC' ? 'ASC' : 'DESC';

    // Get total count
    const countResult = await query(
      `SELECT COUNT(*) as total FROM queries WHERE ${whereClause}`,
      params
    );

    // Get queries
    const queriesResult = await query(
      `SELECT 
        query_id,
        user_name,
        warehouse_name,
        warehouse_size,
        cost_usd,
        credits_used,
        execution_time_ms,
        start_time,
        LEFT(query_text, 300) as query_preview
      FROM queries
      WHERE ${whereClause}
      ORDER BY ${sortColumn} ${order}
      LIMIT $${paramIndex} OFFSET $${paramIndex + 1}`,
      [...params, limit, offset]
    );

    return NextResponse.json({
      queries: queriesResult.rows.map(row => ({
        query_id: row.query_id,
        user_name: row.user_name,
        warehouse_name: row.warehouse_name,
        warehouse_size: row.warehouse_size,
        cost_usd: parseFloat(row.cost_usd).toFixed(4),
        credits_used: parseFloat(row.credits_used).toFixed(6),
        execution_time_ms: row.execution_time_ms,
        start_time: row.start_time,
        query_preview: row.query_preview,
      })),
      pagination: {
        page,
        limit,
        total: parseInt(countResult.rows[0].total),
        total_pages: Math.ceil(countResult.rows[0].total / limit),
      },
    });
  } catch (error: any) {
    console.error('Error fetching queries:', error);
    return NextResponse.json(
      { error: error.message },
      { status: 500 }
    );
  }
}