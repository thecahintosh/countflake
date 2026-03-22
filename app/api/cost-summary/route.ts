// app/api/cost-summary/route.ts
import { NextResponse } from 'next/server';
import { query } from '@/lib/db';

export async function GET() {
  try {
    // Get alert threshold from settings
    const settingsResult = await query(`
      SELECT value FROM settings 
      WHERE key = 'alert_threshold_usd' 
      LIMIT 1
    `);
    const alertThreshold = settingsResult.rows.length > 0 
      ? parseFloat(settingsResult.rows[0].value) 
      : 1.0;

    // Total cost (last 7 days)
    const totalResult = await query(`
      SELECT 
        COALESCE(SUM(cost_usd), 0) as total_cost,
        COUNT(*) as total_queries
      FROM queries
      WHERE start_time >= NOW() - INTERVAL '7 days'
    `);

    // Cost by user (top 5)
    const userCostResult = await query(`
      SELECT 
        user_name,
        COALESCE(SUM(cost_usd), 0) as total_cost,
        COUNT(*) as query_count
      FROM queries
      WHERE start_time >= NOW() - INTERVAL '7 days'
      GROUP BY user_name
      ORDER BY total_cost DESC
      LIMIT 5
    `);

    // Daily cost trend (last 7 days)
    const dailyTrendResult = await query(`
      SELECT 
        DATE(start_time) as date,
        COALESCE(SUM(cost_usd), 0) as total_cost
      FROM queries
      WHERE start_time >= NOW() - INTERVAL '7 days'
      GROUP BY DATE(start_time)
      ORDER BY date ASC
    `);

    // Top 10 most expensive queries
    const topQueriesResult = await query(`
      SELECT 
        query_id,
        user_name,
        warehouse_name,
        warehouse_size,
        cost_usd,
        credits_used,
        execution_time_ms,
        start_time,
        LEFT(query_text, 200) as query_preview
      FROM queries
      WHERE start_time >= NOW() - INTERVAL '7 days'
      ORDER BY cost_usd DESC
      LIMIT 10
    `);

    // Expensive queries alert (using dynamic threshold)
    const expensiveQueriesResult = await query(`
      SELECT 
        query_id,
        user_name,
        cost_usd,
        start_time,
        LEFT(query_text, 150) as query_preview
      FROM queries
      WHERE start_time >= NOW() - INTERVAL '7 days'
        AND cost_usd > $1
      ORDER BY start_time DESC
      LIMIT 20
    `, [alertThreshold]);

    return NextResponse.json({
      summary: {
        total_cost: parseFloat(totalResult.rows[0].total_cost).toFixed(2),
        total_queries: totalResult.rows[0].total_queries,
        alert_threshold: alertThreshold.toFixed(2),
      },
      cost_by_user: userCostResult.rows.map(row => ({
        user_name: row.user_name,
        total_cost: parseFloat(row.total_cost).toFixed(2),
        query_count: row.query_count,
      })),
      daily_trend: dailyTrendResult.rows.map(row => ({
        date: row.date,
        total_cost: parseFloat(row.total_cost).toFixed(2),
      })),
      top_queries: topQueriesResult.rows.map(row => ({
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
      expensive_queries_alert: expensiveQueriesResult.rows.map(row => ({
        query_id: row.query_id,
        user_name: row.user_name,
        cost_usd: parseFloat(row.cost_usd).toFixed(4),
        start_time: row.start_time,
        query_preview: row.query_preview,
      })),
    });
  } catch (error: any) {
    console.error('Error fetching cost summary:', error);
    return NextResponse.json(
      { error: error.message },
      { status: 500 }
    );
  }
}