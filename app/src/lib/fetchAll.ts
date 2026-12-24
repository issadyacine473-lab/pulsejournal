export const PAGE_SIZE = 1000;

interface PageResult<T> {
  data: T[] | null;
  error: { message: string } | null;
  count?: number | null;
}

/**
 * Loads every row of a query. Supabase caps each response (1000 rows by default),
 * so a plain select silently truncates large accounts.
 *
 * The query must have a unique tie-breaker in its order (e.g. `.order("id")`) and
 * should request `{ count: "exact" }`, which avoids a final empty request.
 */
export async function fetchAllRows<T extends { id: string }>(
  fetchPage: (from: number, to: number) => PromiseLike<PageResult<T>>,
): Promise<{ data: T[]; error: { message: string } | null }> {
  // Keyed by id: a row inserted while paginating can shift another onto the next page.
  const rows = new Map<string, T>();
  let offset = 0;

  for (;;) {
    const { data, error, count } = await fetchPage(offset, offset + PAGE_SIZE - 1);
    if (error) return { data: [], error };
    if (!data || data.length === 0) break;
    for (const row of data) rows.set(row.id, row);
    // Advance by what was received: the server cap may be lower than PAGE_SIZE.
    offset += data.length;
    if (typeof count === "number" && offset >= count) break;
  }
  return { data: Array.from(rows.values()), error: null };
}
