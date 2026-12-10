/*
# Create get_daily_set RPC (deterministic daily rotation)

1. Purpose
Returns (and lazily creates) the day's question set. Given a UTC date, the
function hashes the date to deterministically pick 10 questions from the
bank, stores the set in `daily_sets` on first request, and returns the full
question rows in order. Every visitor on the same date gets the same set,
and the set changes every day — no cron job needed.

2. New Functions
- `get_daily_set(p_date text)` — SECURITY DEFINER, takes 'YYYY-MM-DD',
  returns table (id, category, prompt, choices, answer_index, explanation).

3. Security
- EXECUTE granted to anon + authenticated (the app calls it with the anon
  key); revoked from PUBLIC.
- Fixed search_path.
- The function only inserts into `daily_sets` (no direct client insert
  policy exists for that table), and the stored ids are deterministic.

4. Notes
- If the bank has fewer than 10 questions, returns as many as available.
- RETURNS TABLE output column names (id, prompt, ...) qualify the column
  references in the final query to avoid ambiguity errors.
*/

CREATE OR REPLACE FUNCTION get_daily_set(p_date text)
RETURNS TABLE (
  out_id integer,
  category text,
  prompt text,
  choices jsonb,
  answer_index integer,
  explanation text
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_existing jsonb;
  v_count integer;
BEGIN
  SELECT question_ids INTO v_existing FROM daily_sets WHERE date = p_date;

  IF v_existing IS NULL THEN
    SELECT count(*) INTO v_count FROM questions;
    IF v_count = 0 THEN
      RETURN;
    END IF;

    INSERT INTO daily_sets (date, question_ids)
    SELECT p_date,
           COALESCE(jsonb_agg(qid ORDER BY ord), '[]'::jsonb)
    FROM (
      SELECT qid, ROW_NUMBER() OVER (ORDER BY qid) AS ord
      FROM (
        SELECT q.id AS qid
        FROM questions q
        ORDER BY hashtext(p_date || q.id::text)
        LIMIT 10
      ) pick
    ) numbered
    ON CONFLICT (date) DO NOTHING
    RETURNING question_ids INTO v_existing;

    IF v_existing IS NULL THEN
      SELECT question_ids INTO v_existing FROM daily_sets WHERE date = p_date;
    END IF;
  END IF;

  RETURN QUERY
  SELECT q.id, q.category, q.prompt, q.choices, q.answer_index, q.explanation
  FROM questions q
  JOIN jsonb_array_elements_text(COALESCE(v_existing, '[]'::jsonb)) WITH ORDINALITY AS t(qid, ord)
    ON q.id = t.qid::integer
  ORDER BY t.ord;
END;
$$;

REVOKE EXECUTE ON FUNCTION get_daily_set(text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION get_daily_set(text) TO anon, authenticated;
