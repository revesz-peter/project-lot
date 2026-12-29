CREATE TABLE IF NOT EXISTS public.lot_visit_notes (
  owner_id text NOT NULL,
  home_id text NOT NULL,
  body text NOT NULL CHECK (length(body) <= 1000),
  PRIMARY KEY (owner_id, home_id)
);
