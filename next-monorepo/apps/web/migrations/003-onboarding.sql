BEGIN;
-- owner_id must be the verified account ID, never a client-provided email.
CREATE TABLE public.lot_intents (
    owner_id text PRIMARY KEY CHECK (length(owner_id) BETWEEN 1 AND 255),
    intent text NOT NULL CHECK (intent IN ('buy','rent','sell','let')),
    place text NOT NULL CHECK (length(trim(place)) BETWEEN 1 AND 70),
    kind text NOT NULL CHECK (length(kind) BETWEEN 1 AND 100),
    -- Sale amounts are in whole forints. Rent amounts are forints per month.
    budget_huf bigint CHECK (budget_huf > 0),
    rooms numeric CHECK (rooms BETWEEN 1 AND 100 AND mod(rooms,0.5)=0),
    timeline text NOT NULL CHECK (timeline IN ('month','quarter','later')),
    demand_consent boolean NOT NULL DEFAULT false,
    CHECK (NOT demand_consent OR intent IN ('buy','rent'))
);

-- A slot is allocated only by a trusted server transaction. Never expose grants
-- to clients. The unique slot constraint enforces the cap even under contention.
CREATE TABLE public.lot_founders (
    owner_id text PRIMARY KEY CHECK (length(owner_id) BETWEEN 1 AND 255),
    slot smallint NOT NULL UNIQUE CHECK (slot BETWEEN 1 AND 100),
    enrolled_at timestamptz NOT NULL DEFAULT now()
);

REVOKE ALL ON public.lot_intents, public.lot_founders FROM PUBLIC;
ALTER TABLE public.lot_intents ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.lot_founders ENABLE ROW LEVEL SECURITY;
CREATE POLICY intent_owner ON public.lot_intents
    USING (owner_id = current_setting('lot.owner_id',true))
    WITH CHECK (owner_id = current_setting('lot.owner_id',true));
CREATE POLICY founder_read ON public.lot_founders FOR SELECT
    USING (owner_id = current_setting('lot.owner_id',true));
COMMIT;
