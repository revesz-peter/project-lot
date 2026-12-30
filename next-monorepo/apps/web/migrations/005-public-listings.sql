BEGIN;
SET LOCAL lock_timeout='5s';

-- No backfill. Private seller workspaces never become public by implication.
CREATE TABLE public.lot_listings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_id text NOT NULL CHECK (length(owner_id) BETWEEN 1 AND 255),
  draft_id uuid NOT NULL,
  details jsonb NOT NULL CHECK (jsonb_typeof(details)='object' AND pg_column_size(details)<32768),
  active boolean NOT NULL DEFAULT true,
  version int NOT NULL DEFAULT 1 CHECK (version>0),
  published_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE(owner_id,draft_id)
);
CREATE INDEX lot_live_recent ON public.lot_listings(published_at DESC) WHERE active;

CREATE TABLE public.lot_listing_photos (
  listing_id uuid REFERENCES public.lot_listings(id) ON DELETE CASCADE,
  slot smallint CHECK(slot BETWEEN 0 AND 8),
  jpeg bytea NOT NULL CHECK(octet_length(jpeg) BETWEEN 1 AND 1500000),
  PRIMARY KEY(listing_id,slot)
);

CREATE TABLE public.lot_enquiries (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  listing_id uuid NOT NULL REFERENCES public.lot_listings(id),
  sender_id text NOT NULL CHECK(length(sender_id) BETWEEN 1 AND 255),
  reply_email text NOT NULL CHECK(length(reply_email) BETWEEN 3 AND 320),
  body text NOT NULL CHECK(length(btrim(body)) BETWEEN 1 AND 700),
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE(sender_id,listing_id)
);
CREATE INDEX lot_inbox ON public.lot_enquiries(listing_id, created_at DESC);
CREATE INDEX lot_outbox ON public.lot_enquiries(sender_id, created_at DESC);

REVOKE ALL ON public.lot_listings, public.lot_listing_photos, public.lot_enquiries FROM PUBLIC;
ALTER TABLE public.lot_listings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.lot_listing_photos ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.lot_enquiries ENABLE ROW LEVEL SECURITY;

CREATE POLICY listing_view ON public.lot_listings FOR SELECT TO lot_account_app
  USING (active OR owner_id=current_setting('lot.owner_id', true));
CREATE POLICY listing_manage ON public.lot_listings FOR ALL TO lot_account_app
  USING (owner_id=current_setting('lot.owner_id', true))
  WITH CHECK (owner_id=current_setting('lot.owner_id', true));
CREATE POLICY photo_view ON public.lot_listing_photos FOR SELECT TO lot_account_app
  USING (EXISTS (SELECT 1 FROM public.lot_listings l WHERE l.id=listing_id AND l.active));
CREATE POLICY photo_manage ON public.lot_listing_photos FOR ALL TO lot_account_app
  USING (EXISTS (SELECT 1 FROM public.lot_listings l WHERE l.id=listing_id AND l.owner_id=current_setting('lot.owner_id',true)));
CREATE POLICY enquiry_view ON public.lot_enquiries FOR SELECT TO lot_account_app
  USING (sender_id=current_setting('lot.owner_id',true) OR EXISTS (
    SELECT 1 FROM public.lot_listings l WHERE l.id=listing_id AND l.owner_id=current_setting('lot.owner_id',true)));
CREATE POLICY enquiry_send ON public.lot_enquiries FOR INSERT TO lot_account_app
  WITH CHECK (sender_id=current_setting('lot.owner_id',true) AND EXISTS (
    SELECT 1 FROM public.lot_listings l WHERE l.id=listing_id AND l.active AND l.owner_id<>sender_id));

GRANT SELECT, INSERT, UPDATE ON public.lot_listings TO lot_account_app;
GRANT SELECT, INSERT, DELETE ON public.lot_listing_photos TO lot_account_app;
GRANT SELECT, INSERT ON public.lot_enquiries TO lot_account_app;
COMMIT;
