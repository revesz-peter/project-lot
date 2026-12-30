BEGIN;
SET LOCAL lock_timeout='5s';

-- Receiving listings from sellers is a separate choice from anonymous statistics.
-- The address is stored only for verified accounts while that choice is active.
ALTER TABLE public.lot_intents
  ADD COLUMN contact_consent boolean NOT NULL DEFAULT false,
  ADD COLUMN contact_email text CHECK (length(contact_email) BETWEEN 3 AND 320),
  ADD CONSTRAINT lot_intents_contact_buyers CHECK (NOT contact_consent OR intent IN ('buy','rent')),
  ADD CONSTRAINT lot_intents_contact_email CHECK (contact_email IS NULL OR contact_consent);
CREATE INDEX lot_intents_demand ON public.lot_intents(intent,kind)
  WHERE demand_consent OR contact_consent;
CREATE INDEX lot_saved_homes_home ON public.lot_saved_homes(home_id);

-- One row per visitor, listing and day. The visitor is a per-listing digest.
CREATE TABLE public.lot_views (
  listing_id uuid REFERENCES public.lot_listings(id) ON DELETE CASCADE,
  day date NOT NULL DEFAULT (now() AT TIME ZONE 'Europe/Budapest')::date,
  visitor text CHECK (length(visitor) BETWEEN 16 AND 64),
  PRIMARY KEY (listing_id,day,visitor)
);

CREATE TABLE public.lot_offers (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  listing_id uuid NOT NULL REFERENCES public.lot_listings(id) ON DELETE CASCADE,
  buyer_id text NOT NULL CHECK (length(buyer_id) BETWEEN 1 AND 255),
  amount_huf bigint NOT NULL CHECK (amount_huf > 0),
  previous_huf bigint,
  created_at timestamptz NOT NULL DEFAULT now(),
  dismissed_at timestamptz,
  emailed_at timestamptz,
  UNIQUE (listing_id,buyer_id)
);
CREATE INDEX lot_offers_buyer ON public.lot_offers(buyer_id,created_at DESC);

REVOKE ALL ON public.lot_views, public.lot_offers FROM PUBLIC;
ALTER TABLE public.lot_views ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.lot_offers ENABLE ROW LEVEL SECURITY;
-- Only the recipient can read an offer. Sellers never learn who received one.
CREATE POLICY offer_read ON public.lot_offers FOR SELECT TO lot_account_app
  USING (buyer_id=current_setting('lot.owner_id',true));
CREATE POLICY offer_dismiss ON public.lot_offers FOR UPDATE TO lot_account_app
  USING (buyer_id=current_setting('lot.owner_id',true))
  WITH CHECK (buyer_id=current_setting('lot.owner_id',true));
GRANT SELECT, UPDATE(dismissed_at) ON public.lot_offers TO lot_account_app;

-- The functions below cross account boundaries on purpose. Each checks the
-- transaction's owner and returns totals, never another person's identity.
CREATE FUNCTION public.lot_price_huf(details jsonb) RETURNS bigint
LANGUAGE sql IMMUTABLE SET search_path='' AS $$
  SELECT round((details->>'cost')::numeric * CASE WHEN details ? 'lease' THEN 1 ELSE 1000000 END)::bigint
$$;
-- Hide groups below five and round down to fives, so trying different prices
-- cannot single out one buyer's budget.
CREATE FUNCTION public.lot_group(n bigint) RETURNS bigint
LANGUAGE sql IMMUTABLE SET search_path='' AS $$ SELECT CASE WHEN n>=5 THEN n/5*5 END $$;

CREATE FUNCTION public.lot_record_view(listing uuid, visitor_key text) RETURNS void
LANGUAGE sql SECURITY DEFINER SET search_path='' AS $$
  INSERT INTO public.lot_views(listing_id,visitor)
  SELECT l.id,visitor_key FROM public.lot_listings l
  WHERE l.id=listing AND l.active
    AND l.owner_id IS DISTINCT FROM current_setting('lot.owner_id',true)
    AND (SELECT count(*) FROM public.lot_views v WHERE v.listing_id=l.id
      AND v.day=(now() AT TIME ZONE 'Europe/Budapest')::date)<5000
  ON CONFLICT DO NOTHING
$$;

-- Internal. Not granted to the app because it returns accounts and addresses.
CREATE FUNCTION public.lot_matching(listing uuid, places text[])
RETURNS TABLE(buyer text, budget bigint, timeline text, contact boolean, email text)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path='' AS $$
  SELECT i.owner_id,i.budget_huf,i.timeline,i.contact_consent,i.contact_email
  FROM public.lot_listings l JOIN public.lot_intents i
    ON i.intent=CASE WHEN l.details ? 'lease' THEN 'rent' ELSE 'buy' END
    AND i.kind=l.details->>'kind'
    AND (i.rooms IS NULL OR i.rooms<=(l.details->>'rooms')::numeric)
    AND i.owner_id<>l.owner_id AND (i.demand_consent OR i.contact_consent)
  WHERE l.id=listing AND l.active AND l.owner_id=current_setting('lot.owner_id',true)
    AND i.place=ANY(places)
$$;

-- Place names only. The app compares them using the site's own search rules.
CREATE FUNCTION public.lot_buyer_places(listing uuid) RETURNS SETOF text
LANGUAGE sql STABLE SECURITY DEFINER SET search_path='' AS $$
  SELECT DISTINCT i.place FROM public.lot_listings l JOIN public.lot_intents i
    ON i.intent=CASE WHEN l.details ? 'lease' THEN 'rent' ELSE 'buy' END
    AND i.kind=l.details->>'kind' AND (i.demand_consent OR i.contact_consent)
  WHERE l.id=listing AND l.active AND l.owner_id=current_setting('lot.owner_id',true)
$$;

CREATE FUNCTION public.lot_listing_report(listing uuid, places text[]) RETURNS jsonb
LANGUAGE sql STABLE SECURITY DEFINER SET search_path='' AS $$
  WITH l AS (
    SELECT id,owner_id,public.lot_price_huf(details) AS price,
      CASE WHEN details ? 'lease' THEN 'rent-live-' ELSE 'live-' END||id AS home
    FROM public.lot_listings WHERE id=listing AND owner_id=current_setting('lot.owner_id',true)
  ), m AS (SELECT * FROM public.lot_matching(listing,places)),
  fits AS (SELECT m.* FROM m,l WHERE m.budget IS NULL OR m.budget>=l.price)
  SELECT jsonb_build_object(
    'views',(SELECT coalesce(jsonb_object_agg(day,n),'{}') FROM (SELECT day::text,count(*) n
      FROM public.lot_views WHERE listing_id=l.id AND day>(now() AT TIME ZONE 'Europe/Budapest')::date-60 GROUP BY day) d),
    'today',(now() AT TIME ZONE 'Europe/Budapest')::date::text,
    'saves',(SELECT count(*) FROM public.lot_saved_homes WHERE home_id=l.home AND owner_id<>l.owner_id),
    'enquiries',(SELECT count(*) FROM public.lot_enquiries WHERE listing_id=l.id),
    'visits',(SELECT count(*) FROM public.lot_enquiries e WHERE e.listing_id=l.id AND 'confirm'=(
      SELECT r.kind FROM public.lot_replies r WHERE r.enquiry_id=e.id AND r.kind IN ('propose','confirm','cancel')
      ORDER BY r.seq DESC LIMIT 1)),
    'buyers',(SELECT public.lot_group(count(*)) FROM fits),
    'reachable',(SELECT public.lot_group(count(*)) FROM fits WHERE contact),
    'soon',(SELECT public.lot_group(count(*)) FROM fits WHERE timeline IN ('month','quarter')),
    'prices',(SELECT jsonb_agg(jsonb_build_object('amount',p,'buyers',
      (SELECT public.lot_group(count(*)) FROM m WHERE m.budget IS NULL OR m.budget>=p)) ORDER BY p)
      FROM (SELECT round(l.price*f)::bigint p FROM unnest(ARRAY[0.95,1,1.05]) f) t),
    'sent',(SELECT count(*)>0 FROM public.lot_offers WHERE listing_id=l.id),
    'delivered',(SELECT public.lot_group(count(*)) FROM public.lot_offers WHERE listing_id=l.id)
  ) FROM l
$$;

-- One offer per buyer and listing. A lower price may be announced again after a
-- week unless the buyer dismissed it. Buyers receive at most five a day.
-- Returned rows are claimed for email. Release them if the provider fails.
CREATE FUNCTION public.lot_send_offers(listing uuid, places text[])
RETURNS TABLE(offer uuid, address text)
LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
BEGIN
  INSERT INTO public.lot_offers AS o (listing_id,buyer_id,amount_huf)
  SELECT l.id,m.buyer,public.lot_price_huf(l.details)
  FROM public.lot_listings l, public.lot_matching(listing,places) m
  WHERE l.id=listing AND m.contact
    AND (m.budget IS NULL OR m.budget>=public.lot_price_huf(l.details))
    AND (SELECT count(*) FROM public.lot_offers x WHERE x.buyer_id=m.buyer
      AND x.created_at>now()-interval '1 day')<5
  ON CONFLICT (listing_id,buyer_id) DO UPDATE
    SET previous_huf=o.amount_huf,amount_huf=excluded.amount_huf,created_at=now(),emailed_at=NULL
    WHERE excluded.amount_huf<o.amount_huf AND o.dismissed_at IS NULL
      AND o.created_at<now()-interval '7 days';
  RETURN QUERY
  UPDATE public.lot_offers o SET emailed_at=now()
  FROM public.lot_intents i, public.lot_listings l
  WHERE l.id=listing AND l.active AND l.owner_id=current_setting('lot.owner_id',true)
    AND o.listing_id=l.id AND i.owner_id=o.buyer_id AND i.contact_consent
    AND i.contact_email IS NOT NULL AND o.emailed_at IS NULL AND o.dismissed_at IS NULL
  RETURNING o.id,i.contact_email;
END $$;
CREATE FUNCTION public.lot_release_offers(offers uuid[]) RETURNS void
LANGUAGE sql SECURITY DEFINER SET search_path='' AS $$
  UPDATE public.lot_offers o SET emailed_at=NULL FROM public.lot_listings l
  WHERE o.id=ANY(offers) AND l.id=o.listing_id AND l.owner_id=current_setting('lot.owner_id',true)
$$;

-- The random offer ID in an email acts as its unsubscribe key.
CREATE FUNCTION public.lot_stop_offers(offer uuid) RETURNS boolean
LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE target text;
BEGIN
  SELECT buyer_id INTO target FROM public.lot_offers WHERE id=offer;
  IF target IS NULL THEN RETURN false; END IF;
  UPDATE public.lot_intents SET contact_consent=false,contact_email=NULL WHERE owner_id=target;
  UPDATE public.lot_account_state SET value=jsonb_set(value,'{contact}','false'),revision=revision+1,updated_at=now()
    WHERE owner_id=target AND item_key='intent' AND value->'contact'='true'::jsonb;
  RETURN true;
END $$;

REVOKE ALL ON FUNCTION public.lot_price_huf(jsonb), public.lot_group(bigint),
  public.lot_record_view(uuid,text), public.lot_matching(uuid,text[]), public.lot_buyer_places(uuid),
  public.lot_listing_report(uuid,text[]), public.lot_send_offers(uuid,text[]),
  public.lot_release_offers(uuid[]), public.lot_stop_offers(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.lot_record_view(uuid,text), public.lot_buyer_places(uuid),
  public.lot_listing_report(uuid,text[]), public.lot_send_offers(uuid,text[]),
  public.lot_release_offers(uuid[]), public.lot_stop_offers(uuid) TO lot_account_app;
COMMIT;
