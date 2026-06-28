import { Pool } from "https://deno.land/x/postgres@v0.19.3/mod.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, X-Api-Key, Authorization",
};

const allowedTables = [
  "page_sections",
  "banners",
  "applications",
  "contact_messages",
  "quotations",
  "site_analytics_sessions",
  "site_analytics_events",
];

const allowedOperations = ["select", "insert", "update", "delete", "upsert"] as const;

const allowedOperators: Record<string, string> = {
  eq: "=",
  neq: "!=",
  gt: ">",
  gte: ">=",
  lt: "<",
  lte: "<=",
  like: "LIKE",
  ilike: "ILIKE",
  in: "IN",
  is: "IS",
};

type JsonValue = string | number | boolean | null | JsonValue[] | { [key: string]: JsonValue };
type DbRow = Record<string, unknown>;
interface FilterInput {
  column: string;
  op: string;
  value: JsonValue | JsonValue[];
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value) && !(value instanceof Date);
}

function prepareDbValue(value: unknown): unknown {
  if (Array.isArray(value) || isPlainObject(value)) {
    return JSON.stringify(value);
  }

  return value;
}

const pool = new Pool(
  {
    connectionString: Deno.env.get("DATABASE_URL") || "",
    connectionTimeoutMillis: 5000,
  },
  3,
  true,
);

function jsonResponse(body: Record<string, unknown>, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}

function parseTokens(raw?: string): string[] {
  if (!raw) return [];

  try {
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) return parsed.map(String);
  } catch {
    // fallback CSV
  }

  return raw.split(",").map((x) => x.trim()).filter(Boolean);
}

function getAllowedApiKeys(): string[] {
  return [
    Deno.env.get("API_KEY"),
    Deno.env.get("NEON_API_KEY"),
    ...parseTokens(Deno.env.get("API_KEYS")),
    ...parseTokens(Deno.env.get("API_KEYS_CSV")),
  ].filter((key): key is string => Boolean(key));
}

function validateApiKey(req: Request): Response | null {
  const apiKey = req.headers.get("x-api-key");
  const allowedApiKeys = getAllowedApiKeys();

  if (!apiKey || !allowedApiKeys.includes(apiKey)) {
    return jsonResponse(
      {
        data: null,
        error: {
          message: "Unauthorized",
          code: "UNAUTHORIZED",
          hint: null,
        },
        count: 0,
      },
      401,
    );
  }

  return null;
}

function isSafeIdentifier(value: string): boolean {
  return /^[a-zA-Z_][a-zA-Z0-9_]*$/.test(value);
}

function quoteIdentifier(value: string): string {
  if (!isSafeIdentifier(value)) {
    throw new Error(`Invalid identifier: ${value}`);
  }

  return `"${value}"`;
}

function parseSelect(select?: string): string {
  if (!select || select.trim() === "*" || select.trim() === "") {
    return "*";
  }

  return select
    .split(",")
    .map((col) => col.trim())
    .filter(Boolean)
    .map(quoteIdentifier)
    .join(", ");
}

function parseConflictColumns(onConflict?: string): string {
  if (!onConflict || !onConflict.trim()) {
    throw new Error("Upsert requires onConflict");
  }

  return onConflict
    .split(",")
    .map((col) => col.trim())
    .filter(Boolean)
    .map(quoteIdentifier)
    .join(", ");
}

function buildWhere(filters: FilterInput[] = [], values: unknown[]): string {
  if (!filters.length) return "";

  const clauses: string[] = [];

  for (const filter of filters) {
    const column = filter.column;
    const op = filter.op;
    const value = filter.value;

    if (!column || !isSafeIdentifier(column)) {
      throw new Error(`Invalid filter column: ${column}`);
    }

    if (!allowedOperators[op]) {
      throw new Error(`Invalid operator: ${op}`);
    }

    const sqlOp = allowedOperators[op];

    if (op === "in") {
      if (!Array.isArray(value)) {
        throw new Error("Operator 'in' requires array value");
      }

      const placeholders = value.map((item) => {
        values.push(prepareDbValue(item));
        return `$${values.length}`;
      });

      clauses.push(`${quoteIdentifier(column)} IN (${placeholders.join(", ")})`);
    } else if (op === "is") {
      if (value !== null && value !== true && value !== false) {
        throw new Error("Operator 'is' only supports null, true or false");
      }

      if (value === null) {
        clauses.push(`${quoteIdentifier(column)} IS NULL`);
      } else {
        clauses.push(`${quoteIdentifier(column)} IS ${value ? "TRUE" : "FALSE"}`);
      }
    } else {
      values.push(prepareDbValue(value));
      clauses.push(`${quoteIdentifier(column)} ${sqlOp} $${values.length}`);
    }
  }

  return `WHERE ${clauses.join(" AND ")}`;
}

function enrichAnalyticsSessionPayload(value: DbRow, req: Request): DbRow {
  const forwardedFor = req.headers.get("x-forwarded-for") || "";
  const ipAddress = forwardedFor.split(",")[0]?.trim() || req.headers.get("x-real-ip") || null;
  const countryCode = req.headers.get("cf-ipcountry") || req.headers.get("x-vercel-ip-country") || null;

  return {
    ...value,
    ip_address: value?.ip_address ?? ipAddress,
    country_code: value?.country_code ?? countryCode,
    country_name: value?.country_name ?? null,
  };
}

function normalizeData(table: string, operation: string, data: DbRow[] | DbRow, req: Request): DbRow[] | DbRow {
  if (table !== "site_analytics_sessions") {
    return data;
  }

  if (operation !== "insert" && operation !== "upsert") {
    return data;
  }

  if (Array.isArray(data)) {
    return data.map((row) => enrichAnalyticsSessionPayload(row, req));
  }

  return enrichAnalyticsSessionPayload(data, req);
}

export default async function handler(req: Request) {
  if (req.method === "OPTIONS") {
    return new Response(null, { status: 200, headers: corsHeaders });
  }

  const unauthorizedResponse = validateApiKey(req);
  if (unauthorizedResponse) {
    return unauthorizedResponse;
  }

  if (req.method !== "POST") {
    return jsonResponse(
      {
        data: null,
        error: {
          message: "Method not allowed",
          code: "METHOD_NOT_ALLOWED",
          hint: null,
        },
        count: 0,
      },
      405,
    );
  }

  const databaseUrl = Deno.env.get("DATABASE_URL");
  if (!databaseUrl) {
    return jsonResponse(
      {
        data: null,
        error: {
          message: "Missing DATABASE_URL",
          code: "CONFIG_ERROR",
          hint: null,
        },
        count: 0,
      },
      500,
    );
  }

  const client = await pool.connect();

  try {
    const body = await req.json();

    const {
      table,
      operation,
      select,
      filters = [],
      data,
      update,
      order,
      limit,
      offset,
      returning = "*",
      onConflict,
    } = body;

    if (!table || !allowedTables.includes(table)) {
      throw new Error(`Table not allowed: ${table}`);
    }

    if (!operation || !allowedOperations.includes(operation)) {
      throw new Error(`Operation not allowed: ${operation}`);
    }

    const tableSql = quoteIdentifier(table);
    const params: unknown[] = [];
    let sql = "";

    if (operation === "select") {
      const selectSql = parseSelect(select);
      const whereSql = buildWhere(filters, params);

      let orderSql = "";
      if (order?.column) {
        if (!isSafeIdentifier(order.column)) {
          throw new Error(`Invalid order column: ${order.column}`);
        }

        orderSql = `ORDER BY ${quoteIdentifier(order.column)} ${order.ascending === false ? "DESC" : "ASC"}`;
      }

      let limitSql = "";
      if (typeof limit === "number") {
        params.push(limit);
        limitSql = `LIMIT $${params.length}`;
      }

      let offsetSql = "";
      if (typeof offset === "number") {
        params.push(offset);
        offsetSql = `OFFSET $${params.length}`;
      }

      sql = `
        SELECT ${selectSql}
        FROM ${tableSql}
        ${whereSql}
        ${orderSql}
        ${limitSql}
        ${offsetSql}
      `;
    }

    if (operation === "insert") {
      const rows = Array.isArray(data) ? data : [data];
      if (!rows.length || !rows[0]) {
        throw new Error("Insert requires data");
      }

      const normalizedRows = normalizeData(table, operation, rows as DbRow[], req) as DbRow[];
      const columns = Object.keys(normalizedRows[0]);

      for (const column of columns) {
        if (!isSafeIdentifier(column)) {
          throw new Error(`Invalid insert column: ${column}`);
        }
      }

      const columnSql = columns.map(quoteIdentifier).join(", ");
      const rowsSql = normalizedRows
        .map((row: Record<string, unknown>) => {
          const placeholders = columns.map((column) => {
            params.push(prepareDbValue(row[column]));
            return `$${params.length}`;
          });

          return `(${placeholders.join(", ")})`;
        })
        .join(", ");

      sql = `
        INSERT INTO ${tableSql} (${columnSql})
        VALUES ${rowsSql}
        RETURNING ${parseSelect(returning)}
      `;
    }

    if (operation === "update") {
      const updateData = update || data;
      if (!updateData || typeof updateData !== "object") {
        throw new Error("Update requires data");
      }

      const columns = Object.keys(updateData);
      if (!columns.length) {
        throw new Error("Update requires at least one column");
      }

      const setSql = columns
        .map((column) => {
          if (!isSafeIdentifier(column)) {
            throw new Error(`Invalid update column: ${column}`);
          }

          params.push(prepareDbValue(updateData[column]));
          return `${quoteIdentifier(column)} = $${params.length}`;
        })
        .join(", ");

      const whereSql = buildWhere(filters, params);
      if (!whereSql) {
        throw new Error("Update requires filters");
      }

      sql = `
        UPDATE ${tableSql}
        SET ${setSql}
        ${whereSql}
        RETURNING ${parseSelect(returning)}
      `;
    }

    if (operation === "delete") {
      const whereSql = buildWhere(filters, params);
      if (!whereSql) {
        throw new Error("Delete requires filters");
      }

      sql = `
        DELETE FROM ${tableSql}
        ${whereSql}
        RETURNING ${parseSelect(returning)}
      `;
    }

    if (operation === "upsert") {
      const rows = Array.isArray(data) ? data : [data];
      if (!rows.length || !rows[0]) {
        throw new Error("Upsert requires data");
      }

      const normalizedRows = normalizeData(table, operation, rows as DbRow[], req) as DbRow[];
      const columns = Object.keys(normalizedRows[0]);

      for (const column of columns) {
        if (!isSafeIdentifier(column)) {
          throw new Error(`Invalid upsert column: ${column}`);
        }
      }

      const conflictSql = parseConflictColumns(onConflict);
      const columnSql = columns.map(quoteIdentifier).join(", ");
      const rowsSql = normalizedRows
        .map((row: Record<string, unknown>) => {
          const placeholders = columns.map((column) => {
            params.push(prepareDbValue(row[column]));
            return `$${params.length}`;
          });

          return `(${placeholders.join(", ")})`;
        })
        .join(", ");

      const conflictColumns = onConflict
        .split(",")
        .map((col: string) => col.trim());

      const updateColumns = columns.filter((column) => !conflictColumns.includes(column));

      const updateSql = (updateColumns.length ? updateColumns : columns)
        .map((column) => `${quoteIdentifier(column)} = EXCLUDED.${quoteIdentifier(column)}`)
        .join(", ");

      sql = `
        INSERT INTO ${tableSql} (${columnSql})
        VALUES ${rowsSql}
        ON CONFLICT (${conflictSql})
        DO UPDATE SET ${updateSql}
        RETURNING ${parseSelect(returning)}
      `;
    }

    const result = await client.queryObject(sql, params);

    return jsonResponse({
      data: result.rows,
      error: null,
      count: result.rows.length,
    });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : String(error);
    return jsonResponse(
      {
        data: null,
        error: {
          message,
          code: "QUERY_ERROR",
          hint: null,
        },
        count: 0,
      },
      400,
    );
  } finally {
    client.release();
  }
}
