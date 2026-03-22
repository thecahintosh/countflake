// lib/snowflake.ts
import snowflake from 'snowflake-sdk';

// Warehouse size to credits per hour mapping
const WAREHOUSE_CREDITS_PER_HOUR: { [key: string]: number } = {
  'X-Small': 1,
  'Small': 2,
  'Medium': 4,
  'Large': 8,
  'X-Large': 16,
  '2X-Large': 32,
  '3X-Large': 64,
  '4X-Large': 128,
};

export interface SnowflakeConfig {
  account: string;
  username: string;
  password: string;
}

export interface QueryRecord {
  query_id: string;
  query_text: string;
  user_name: string;
  warehouse_name: string;
  warehouse_size: string;
  execution_time_ms: number;
  start_time: Date;
  credits_used: number;
}

// Create a Snowflake connection
export function createConnection(config: SnowflakeConfig): Promise<snowflake.Connection> {
  return new Promise((resolve, reject) => {
    const connection = snowflake.createConnection({
      account: config.account,
      username: config.username,
      password: config.password,
    });

    connection.connect((err, conn) => {
      if (err) {
        console.error('Unable to connect to Snowflake:', err);
        reject(err);
      } else {
        console.log('Successfully connected to Snowflake');
        resolve(conn);
      }
    });
  });
}

// Execute a query on Snowflake
export function executeQuery(
  connection: snowflake.Connection,
  sqlText: string
): Promise<any[]> {
  return new Promise((resolve, reject) => {
    connection.execute({
      sqlText,
      complete: (err, stmt, rows) => {
        if (err) {
          console.error('Failed to execute query:', err);
          reject(err);
        } else {
          resolve(rows || []);
        }
      },
    });
  });
}

// Fetch query history from Snowflake (last 7 days)
export async function fetchQueryHistory(
  connection: snowflake.Connection
): Promise<QueryRecord[]> {
  const sql = `
    SELECT 
      query_id,
      query_text,
      user_name,
      warehouse_name,
      warehouse_size,
      total_elapsed_time as execution_time_ms,
      start_time
    FROM snowflake.account_usage.query_history
    WHERE start_time >= DATEADD(day, -7, CURRENT_TIMESTAMP())
      AND warehouse_size IS NOT NULL
      AND execution_status = 'SUCCESS'
    ORDER BY start_time DESC
    LIMIT 10000
  `;

  const rows = await executeQuery(connection, sql);

  // Transform and calculate credits
  return rows.map((row: any) => {
    const creditsPerHour = WAREHOUSE_CREDITS_PER_HOUR[row.WAREHOUSE_SIZE] || 1;
    const executionTimeHours = row.EXECUTION_TIME_MS / (1000 * 60 * 60);
    const creditsUsed = creditsPerHour * executionTimeHours;

    return {
      query_id: row.QUERY_ID,
      query_text: row.QUERY_TEXT?.substring(0, 5000) || '', // Truncate long queries
      user_name: row.USER_NAME,
      warehouse_name: row.WAREHOUSE_NAME,
      warehouse_size: row.WAREHOUSE_SIZE,
      execution_time_ms: row.EXECUTION_TIME_MS,
      start_time: new Date(row.START_TIME),
      credits_used: creditsUsed,
    };
  });
}

// Close connection
export function closeConnection(connection: snowflake.Connection): Promise<void> {
  return new Promise((resolve, reject) => {
    connection.destroy((err) => {
      if (err) {
        reject(err);
      } else {
        resolve();
      }
    });
  });
}