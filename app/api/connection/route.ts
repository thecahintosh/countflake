// app/api/connection/route.ts
import { NextRequest, NextResponse } from 'next/server';
import { query } from '@/lib/db';
import { encrypt, decrypt } from '@/lib/crypto';
import { createConnection, closeConnection } from '@/lib/snowflake';

// Save Snowflake connection
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { user_email, account_name, username, password, credit_price } = body;

    // Validate input
    if (!user_email || !account_name || !username || !password) {
      return NextResponse.json(
        { error: 'Missing required fields' },
        { status: 400 }
      );
    }

    // Test the connection first
    try {
      const testConnection = await createConnection({
        account: account_name,
        username,
        password,
      });
      await closeConnection(testConnection);
    } catch (error: any) {
      return NextResponse.json(
        { error: 'Failed to connect to Snowflake: ' + error.message },
        { status: 400 }
      );
    }

    // Encrypt password
    const encryptedPassword = encrypt(password);

    // Check if connection already exists
    const existing = await query(
      'SELECT id FROM connections WHERE user_email = $1',
      [user_email]
    );

    let connectionId: number;

    if (existing.rows.length > 0) {
      // Update existing
      const result = await query(
        `UPDATE connections 
         SET account_name = $1, username = $2, password_encrypted = $3 
         WHERE user_email = $4 
         RETURNING id`,
        [account_name, username, encryptedPassword, user_email]
      );
      connectionId = result.rows[0].id;
    } else {
      // Insert new
      const result = await query(
        `INSERT INTO connections (user_email, account_name, username, password_encrypted) 
         VALUES ($1, $2, $3, $4) 
         RETURNING id`,
        [user_email, account_name, username, encryptedPassword]
      );
      connectionId = result.rows[0].id;
    }

    // Save credit price setting
    const priceValue = credit_price || '3.00';
    await query(
      `INSERT INTO settings (connection_id, key, value) 
       VALUES ($1, 'credit_price_usd', $2)
       ON CONFLICT (connection_id, key) 
       DO UPDATE SET value = $2`,
      [connectionId, priceValue]
    );

    return NextResponse.json({
      success: true,
      connection_id: connectionId,
      message: 'Connection saved successfully',
    });
  } catch (error: any) {
    console.error('Error saving connection:', error);
    return NextResponse.json(
      { error: error.message },
      { status: 500 }
    );
  }
}

// Get existing connection
export async function GET() {
  try {
    const result = await query(
      `SELECT c.id, c.user_email, c.account_name, c.username, s.value as credit_price
       FROM connections c
       LEFT JOIN settings s ON c.id = s.connection_id AND s.key = 'credit_price_usd'
       LIMIT 1`
    );

    if (result.rows.length === 0) {
      return NextResponse.json({ connection: null });
    }

    return NextResponse.json({ connection: result.rows[0] });
  } catch (error: any) {
    return NextResponse.json(
      { error: error.message },
      { status: 500 }
    );
  }
}