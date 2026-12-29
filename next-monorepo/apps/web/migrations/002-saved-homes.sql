BEGIN;

-- IDs come from the listing catalogue, which currently lives outside Postgres.
-- owner_id is the server-verified Neon Auth user ID, never the demo email.
CREATE TABLE public.lot_saved_homes (
    owner_id text NOT NULL CHECK (length(owner_id) BETWEEN 1 AND 255),
    deal_type text NOT NULL CHECK (deal_type IN ('sale', 'rent')),
    home_id text NOT NULL CHECK (home_id ~ '^[-A-Za-z0-9_]{1,100}$'),
    stage text NOT NULL DEFAULT 'saved' CHECK (stage IN ('saved','contact','visit')),
    saved_at timestamptz NOT NULL DEFAULT now(),
    PRIMARY KEY (owner_id, deal_type, home_id)
);
CREATE INDEX lot_saved_homes_lane
    ON public.lot_saved_homes (owner_id, deal_type, stage, saved_at DESC);

-- A personal snapshot of Közös lista can outlive a removed heart.
-- A partner score is imported snapshot data, never an identity or permission.
CREATE TABLE public.lot_joint_homes (
    owner_id text NOT NULL CHECK (length(owner_id) BETWEEN 1 AND 255),
    deal_type text NOT NULL CHECK (deal_type IN ('sale', 'rent')),
    home_id text NOT NULL CHECK (home_id ~ '^[-A-Za-z0-9_]{1,100}$'),
    stage text NOT NULL DEFAULT 'saved' CHECK (stage IN ('saved','contact','visit')),
    my_rating smallint CHECK (my_rating BETWEEN 1 AND 5),
    partner_rating smallint CHECK (partner_rating BETWEEN 1 AND 5),
    PRIMARY KEY (owner_id, deal_type, home_id)
);

-- A transaction-local owner context is required for non-owner roles.
-- No public API grants or changes to the existing notes table.
REVOKE ALL ON public.lot_saved_homes, public.lot_joint_homes FROM PUBLIC;
ALTER TABLE public.lot_saved_homes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.lot_joint_homes ENABLE ROW LEVEL SECURITY;
CREATE POLICY saved_owner ON public.lot_saved_homes
  USING (owner_id = current_setting('lot.owner_id',true))
  WITH CHECK (owner_id = current_setting('lot.owner_id',true));
CREATE POLICY joint_owner ON public.lot_joint_homes
  USING (owner_id = current_setting('lot.owner_id',true))
  WITH CHECK (owner_id = current_setting('lot.owner_id',true));
COMMIT;
