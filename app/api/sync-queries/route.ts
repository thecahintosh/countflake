// app/api/sync-queries/route.ts
import { NextResponse } from 'next/server';
import { query } from '@/lib/db';
import { decrypt } from '@/lib/crypto';
import { createConnection, fetchQueryHistory, closeConnection } from '@/lib/snowflake';

export async function POST() {
  try {
    // Get connection details
    const connResult = await query(
      'SELECT id, account_name, username, password_encrypted FROM connections LIMIT 1'
    );

    if (connResult.rows.length === 0) {
      return NextResponse.json(
        { error: 'No Snowflake connection found. Please add one first.' },
        { status: 400 }
      );
    }

    const conn = connResult.rows[0];
    const password = decrypt(conn.password_encrypted);

    // Get credit price
    const settingsResult = await query(
      `SELECT value FROM settings WHERE connection_id = $1 AND key = 'credit_price_usd'`,
      [conn.id]
    );
    const creditPrice = parseFloat(settingsResult.rows[0]?.value || '3.00');

    // Connect to Snowflake
    console.log('Connecting to Snowflake...');
    const sfConnection = await createConnection({
      account: conn.account_name,
      username: conn.username,
      password,
    });

    // Fetch query history
    console.log('Fetching query history...');
    const queries = await fetchQueryHistory(sfConnection);

    // Close Snowflake connection
    await closeConnection(sfConnection);

    console.log(`Fetched ${queries.length} queries`);

    // Insert queries into database
    let insertedCount = 0;
    let skippedCount = 0;

    for (const q of queries) {
      const costUsd = q.credits_used * creditPrice;

      try {
        await query(
          `INSERT INTO queries 
           (connection_id, query_id, query_text, user_name, warehouse_name, 
            warehouse_size, execution_time_ms, start_time, credits_used, cost_usd)
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
           ON CONFLICT (query_id) DO NOTHING`,
          [
            conn.id,
            q.query_id,
            q.query_text,
            q.user_name,
            q.warehouse_name,
            q.warehouse_size,
            q.execution_time_ms,
            q.start_time,
            q.credits_used,
            costUsd,
          ]
        );
        insertedCount++;
      } catch (err) {
        // Query already exists (conflict on query_id)
        skippedCount++;
      }
    }

    return NextResponse.json({
      success: true,
      total_fetched: queries.length,
      inserted: insertedCount,
      skipped: skippedCount,
      message: `Synced ${insertedCount} new queries`,
    });
  } catch (error: any) {
    console.error('Error syncing queries:', error);
    return NextResponse.json(
      { error: error.message },
      { status: 500 }
    );
  }
}