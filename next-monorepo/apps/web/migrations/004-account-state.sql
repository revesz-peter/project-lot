BEGIN;
-- The app's pool connects as the project role. Restrict each account transaction
-- to an unprivileged role before reading or writing any user data.
CREATE ROLE lot_account_app NOLOGIN NOINHERIT NOBYPASSRLS;
GRANT lot_account_app TO CURRENT_USER;
CREATE TABLE public.lot_account_state (
  owner_id text NOT NULL CHECK (length(owner_id) BETWEEN 1 AND 255),
  item_key text NOT NULL CHECK (length(item_key) BETWEEN 1 AND 150),
  value jsonb NOT NULL,
  revision integer NOT NULL DEFAULT 1 CHECK (revision > 0),
  updated_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (owner_id, item_key)
);
REVOKE ALL ON public.lot_account_state FROM PUBLIC;
ALTER TABLE public.lot_account_state ENABLE ROW LEVEL SECURITY;
CREATE POLICY account_owner ON public.lot_account_state
  USING (owner_id = current_setting('lot.owner_id',true))
  WITH CHECK (owner_id = current_setting('lot.owner_id',true));
GRANT USAGE ON SCHEMA public TO lot_account_app;
GRANT SELECT, INSERT, UPDATE, DELETE ON
  public.lot_account_state, public.lot_saved_homes, public.lot_joint_homes,
  public.lot_intents TO lot_account_app;
COMMIT;
