BEGIN;
SET LOCAL lock_timeout='5s';

-- A cached session can outlive its account by a few minutes. Refuse its writes.
-- Only the random account ID is kept, for 30 days.
CREATE TABLE public.lot_closed_accounts (
  account_id text PRIMARY KEY CHECK (length(account_id) BETWEEN 1 AND 255),
  closed_at timestamptz NOT NULL DEFAULT now()
);
REVOKE ALL ON public.lot_closed_accounts FROM PUBLIC;
ALTER TABLE public.lot_closed_accounts ENABLE ROW LEVEL SECURITY;

CREATE FUNCTION public.lot_open_account() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE who text := nullif(current_setting('lot.owner_id',true),'');
BEGIN
  -- The notebook route sets no account context.
  IF TG_TABLE_NAME='lot_visit_notes' THEN who := NEW.owner_id; END IF;
  IF EXISTS (SELECT 1 FROM public.lot_closed_accounts WHERE account_id=who) THEN
    RAISE EXCEPTION 'account closed' USING ERRCODE='42501';
  END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER lot_open_account BEFORE INSERT ON public.lot_account_state FOR EACH ROW EXECUTE FUNCTION public.lot_open_account();
CREATE TRIGGER lot_open_account BEFORE INSERT ON public.lot_listings FOR EACH ROW EXECUTE FUNCTION public.lot_open_account();
CREATE TRIGGER lot_open_account BEFORE INSERT ON public.lot_enquiries FOR EACH ROW EXECUTE FUNCTION public.lot_open_account();
CREATE TRIGGER lot_open_account BEFORE INSERT ON public.lot_replies FOR EACH ROW EXECUTE FUNCTION public.lot_open_account();
CREATE TRIGGER lot_open_account BEFORE INSERT ON public.lot_pairs FOR EACH ROW EXECUTE FUNCTION public.lot_open_account();
CREATE TRIGGER lot_open_account BEFORE INSERT ON public.lot_visit_notes FOR EACH ROW EXECUTE FUNCTION public.lot_open_account();
CREATE TRIGGER lot_open_account BEFORE INSERT ON public.lot_reports FOR EACH ROW EXECUTE FUNCTION public.lot_open_account();

-- Everything stored about the caller. Published photos are in the private draft.
CREATE FUNCTION public.lot_export_account() RETURNS jsonb
LANGUAGE sql STABLE SECURITY DEFINER SET search_path='' AS $$
  SELECT jsonb_build_object(
    'account',(SELECT jsonb_build_object('name',u.name,'email',u.email,'created',u."createdAt",
      'signIn',(SELECT jsonb_agg(a."providerId") FROM neon_auth.account a WHERE a."userId"=u.id))
      FROM neon_auth."user" u WHERE u.id::text=me.id),
    'preferences',(SELECT to_jsonb(i)-'owner_id' FROM public.lot_intents i WHERE i.owner_id=me.id),
    'listings',(SELECT coalesce(jsonb_agg(to_jsonb(l)-'owner_id'),'[]') FROM public.lot_listings l WHERE l.owner_id=me.id),
    'savedHomes',(SELECT coalesce(jsonb_agg(to_jsonb(s)-'owner_id'),'[]') FROM public.lot_saved_homes s WHERE s.owner_id=me.id),
    'notes',(SELECT coalesce(jsonb_agg(to_jsonb(n)-'owner_id'),'[]') FROM public.lot_visit_notes n WHERE n.owner_id=me.id),
    'sharedRatings',(SELECT coalesce(jsonb_agg(jsonb_build_object('home',v.home_id,'rating',v.rating)),'[]')
      FROM public.lot_pair_votes v WHERE v.voter=me.id),
    'receivedHomes',(SELECT coalesce(jsonb_agg(to_jsonb(o)-'buyer_id'),'[]') FROM public.lot_offers o WHERE o.buyer_id=me.id),
    'reports',(SELECT coalesce(jsonb_agg(jsonb_build_object('listing',r.listing_id,'reason',r.reason,'note',r.note,
      'created',r.created_at,'outcome',r.outcome)),'[]') FROM public.lot_reports r WHERE r.reporter_id=me.id),
    'decisions',(SELECT coalesce(jsonb_agg(jsonb_build_object('listing',s.listing_id,'reason',s.reason,
      'created',s.created_at,'lifted',s.lifted_at)),'[]') FROM public.lot_sanctions s WHERE s.account_id=me.id)
  ) FROM (SELECT nullif(current_setting('lot.owner_id',true),'') AS id) me WHERE me.id IS NOT NULL
$$;

-- Removes the caller. People they wrote to keep the messages without a name or
-- address. A conversation disappears once both participants are gone.
CREATE FUNCTION public.lot_delete_account() RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE
  me text := nullif(current_setting('lot.owner_id',true),'');
  ghost text := 'deleted-'||gen_random_uuid();
  address text;
BEGIN
  IF me IS NULL THEN RAISE EXCEPTION 'no account'; END IF;
  -- The same locks as saving, publishing and messaging.
  PERFORM pg_advisory_xact_lock(hashtextextended(me,0));
  PERFORM pg_advisory_xact_lock(61534929);
  SELECT lower(u.email) INTO address FROM neon_auth."user" u WHERE u.id::text=me FOR UPDATE;
  IF address IS NULL THEN RAISE EXCEPTION 'no account'; END IF;

  DELETE FROM public.lot_enquiries e USING public.lot_listings l WHERE l.id=e.listing_id AND
    ((e.sender_id=me AND l.owner_id LIKE 'deleted-%') OR (l.owner_id=me AND e.sender_id LIKE 'deleted-%'));
  INSERT INTO public.lot_replies(enquiry_id,seq,author,kind,body)
  SELECT e.id,r.last+1,ghost,'close','' FROM public.lot_enquiries e
    JOIN public.lot_listings l ON l.id=e.listing_id
    CROSS JOIN LATERAL (SELECT coalesce(max(p.seq),0) AS last,coalesce(bool_or(p.kind='close'),false) AS closed
      FROM public.lot_replies p WHERE p.enquiry_id=e.id) r
    WHERE me IN (e.sender_id,l.owner_id) AND NOT r.closed AND r.last<100;
  UPDATE public.lot_replies SET author=ghost WHERE author=me;
  UPDATE public.lot_enquiries SET sender_id=ghost,reply_email='deleted' WHERE sender_id=me;

  DELETE FROM public.lot_reports WHERE accused_id=me;
  UPDATE public.lot_reports SET reporter_id=ghost WHERE reporter_id=me;
  UPDATE public.lot_reports SET resolved_by=ghost WHERE resolved_by=me;
  DELETE FROM public.lot_sanctions WHERE account_id=me;
  UPDATE public.lot_sanctions SET created_by=ghost WHERE created_by=me;
  UPDATE public.lot_sanctions SET lifted_by=ghost WHERE lifted_by=me;
  DELETE FROM public.lot_blocks WHERE me IN (owner_id,blocked_id);
  DELETE FROM public.lot_moderators WHERE account_id=me;

  -- A listing with a conversation leaves an empty, hidden row behind.
  DELETE FROM public.lot_listings l WHERE l.owner_id=me
    AND NOT EXISTS (SELECT 1 FROM public.lot_enquiries e WHERE e.listing_id=l.id);
  DELETE FROM public.lot_listing_photos p USING public.lot_listings l WHERE l.id=p.listing_id AND l.owner_id=me;
  DELETE FROM public.lot_views v USING public.lot_listings l WHERE l.id=v.listing_id AND l.owner_id=me;
  DELETE FROM public.lot_offers o USING public.lot_listings l WHERE l.id=o.listing_id AND l.owner_id=me;
  UPDATE public.lot_listings SET owner_id=ghost,draft_id=gen_random_uuid(),active=false,version=version+1,updated_at=now(),
    details=CASE WHEN details ? 'lease' THEN '{"lease":{}}'::jsonb ELSE '{}'::jsonb END WHERE owner_id=me;
  DELETE FROM public.lot_listings l WHERE l.owner_id LIKE 'deleted-%'
    AND NOT EXISTS (SELECT 1 FROM public.lot_enquiries e WHERE e.listing_id=l.id);

  DELETE FROM public.lot_offers WHERE buyer_id=me;
  DELETE FROM public.lot_pairs WHERE me IN (host,partner);
  DELETE FROM public.lot_saved_homes WHERE owner_id=me;
  DELETE FROM public.lot_joint_homes WHERE owner_id=me;
  DELETE FROM public.lot_visit_notes WHERE owner_id=me;
  DELETE FROM public.lot_intents WHERE owner_id=me;
  DELETE FROM public.lot_founders WHERE owner_id=me;
  DELETE FROM public.lot_account_state WHERE owner_id=me;

  DELETE FROM public.lot_closed_accounts WHERE closed_at<now()-interval '30 days';
  INSERT INTO public.lot_closed_accounts(account_id) VALUES(me);
  -- Sessions, sign-in methods and memberships follow the user.
  DELETE FROM neon_auth.verification WHERE position(address IN lower(identifier))>0;
  DELETE FROM neon_auth."user" WHERE id::text=me;
END $$;

REVOKE ALL ON FUNCTION public.lot_open_account(), public.lot_export_account(), public.lot_delete_account() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.lot_export_account(), public.lot_delete_account() TO lot_account_app;
COMMIT;
