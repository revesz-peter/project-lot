BEGIN;
SET LOCAL lock_timeout='5s';

-- Moderators are appointed by hand. The app role cannot read or change this table.
CREATE TABLE public.lot_moderators (
  account_id text PRIMARY KEY CHECK (length(account_id) BETWEEN 1 AND 255),
  added_at timestamptz NOT NULL DEFAULT now()
);

-- One-sided. The blocked person is never told who blocked them or why.
CREATE TABLE public.lot_blocks (
  owner_id text NOT NULL CHECK (length(owner_id) BETWEEN 1 AND 255),
  blocked_id text NOT NULL CHECK (length(blocked_id) BETWEEN 1 AND 255),
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (owner_id,blocked_id),
  CHECK (owner_id<>blocked_id)
);
CREATE INDEX lot_blocks_reverse ON public.lot_blocks(blocked_id,owner_id);

CREATE TABLE public.lot_reports (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  reporter_id text NOT NULL,
  accused_id text NOT NULL,
  listing_id uuid NOT NULL REFERENCES public.lot_listings(id) ON DELETE CASCADE,
  enquiry_id uuid REFERENCES public.lot_enquiries(id) ON DELETE CASCADE,
  reason text NOT NULL CHECK (reason IN ('scam','false','taken','abuse','other')),
  note text NOT NULL DEFAULT '' CHECK (length(note)<=500),
  created_at timestamptz NOT NULL DEFAULT now(),
  outcome text CHECK (outcome IN ('dismissed','removed','suspended')),
  resolved_at timestamptz,
  resolved_by text,
  CHECK ((outcome IS NULL)=(resolved_at IS NULL))
);
CREATE UNIQUE INDEX lot_reports_once ON public.lot_reports(reporter_id,listing_id,
  coalesce(enquiry_id,'00000000-0000-0000-0000-000000000000'::uuid)) WHERE outcome IS NULL;
CREATE INDEX lot_reports_open ON public.lot_reports(created_at) WHERE outcome IS NULL;
CREATE INDEX lot_reports_recent ON public.lot_reports(reporter_id,created_at);

-- A row with a listing removes that listing. Without one it suspends the account.
CREATE TABLE public.lot_sanctions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  account_id text NOT NULL,
  listing_id uuid REFERENCES public.lot_listings(id) ON DELETE CASCADE,
  reason text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  created_by text NOT NULL,
  lifted_at timestamptz,
  lifted_by text
);
CREATE UNIQUE INDEX lot_sanctions_active ON public.lot_sanctions(account_id,
  coalesce(listing_id,'00000000-0000-0000-0000-000000000000'::uuid)) WHERE lifted_at IS NULL;

REVOKE ALL ON public.lot_moderators, public.lot_blocks, public.lot_reports, public.lot_sanctions FROM PUBLIC;
ALTER TABLE public.lot_moderators ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.lot_blocks ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.lot_reports ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.lot_sanctions ENABLE ROW LEVEL SECURITY;
-- People can see decisions about themselves, but not which moderator made them.
CREATE POLICY sanction_read ON public.lot_sanctions FOR SELECT TO lot_account_app
  USING (account_id=current_setting('lot.owner_id',true));
GRANT SELECT(id,account_id,listing_id,reason,created_at,lifted_at) ON public.lot_sanctions TO lot_account_app;

-- Internal. The other participant of a conversation the caller belongs to.
CREATE FUNCTION public.lot_other(enquiry uuid) RETURNS text
LANGUAGE sql STABLE SECURITY DEFINER SET search_path='' AS $$
  SELECT CASE current_setting('lot.owner_id',true)
    WHEN e.sender_id THEN l.owner_id WHEN l.owner_id THEN e.sender_id END
  FROM public.lot_enquiries e JOIN public.lot_listings l ON l.id=e.listing_id WHERE e.id=enquiry
$$;
CREATE FUNCTION public.lot_block_state(enquiry uuid) RETURNS text
LANGUAGE sql STABLE SECURITY DEFINER SET search_path='' AS $$
  SELECT CASE
    WHEN EXISTS (SELECT 1 FROM public.lot_blocks WHERE owner_id=current_setting('lot.owner_id',true) AND blocked_id=o.id) THEN 'mine'
    WHEN EXISTS (SELECT 1 FROM public.lot_blocks WHERE blocked_id=current_setting('lot.owner_id',true) AND owner_id=o.id) THEN 'theirs'
  END FROM (SELECT public.lot_other(enquiry) AS id) o
$$;
CREATE FUNCTION public.lot_listing_blocked(listing uuid) RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path='' AS $$
  SELECT EXISTS (SELECT 1 FROM public.lot_listings l JOIN public.lot_blocks b
    ON (b.owner_id=l.owner_id AND b.blocked_id=current_setting('lot.owner_id',true))
    OR (b.blocked_id=l.owner_id AND b.owner_id=current_setting('lot.owner_id',true))
    WHERE l.id=listing)
$$;
CREATE FUNCTION public.lot_set_block(enquiry uuid, enabled boolean) RETURNS boolean
LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE
  me text := current_setting('lot.owner_id',true);
  other text := public.lot_other(enquiry);
BEGIN
  IF other IS NULL THEN RETURN false; END IF;
  IF NOT enabled THEN
    DELETE FROM public.lot_blocks WHERE owner_id=me AND blocked_id=other;
    RETURN true;
  END IF;
  INSERT INTO public.lot_blocks(owner_id,blocked_id) VALUES(me,other) ON CONFLICT DO NOTHING;
  UPDATE public.lot_offers o SET dismissed_at=now() FROM public.lot_listings l
    WHERE l.id=o.listing_id AND l.owner_id=other AND o.buyer_id=me AND o.dismissed_at IS NULL;
  RETURN true;
END $$;

-- Homes are never sent or emailed between two people when either blocked the other.
CREATE FUNCTION public.lot_offer_guard() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
BEGIN
  IF EXISTS (SELECT 1 FROM public.lot_listings l JOIN public.lot_blocks b
    ON (b.owner_id=l.owner_id AND b.blocked_id=NEW.buyer_id) OR (b.owner_id=NEW.buyer_id AND b.blocked_id=l.owner_id)
    WHERE l.id=NEW.listing_id) THEN RETURN NULL; END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER lot_offer_guard BEFORE INSERT OR UPDATE OF emailed_at ON public.lot_offers
  FOR EACH ROW EXECUTE FUNCTION public.lot_offer_guard();

-- The accused account is worked out here. Callers only name a listing or a conversation.
CREATE FUNCTION public.lot_report(listing uuid, enquiry uuid, why text, details text) RETURNS text
LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE
  me text := nullif(current_setting('lot.owner_id',true),'');
  accused text;
  home uuid := listing;
BEGIN
  IF me IS NULL THEN RETURN 'unavailable'; END IF;
  IF enquiry IS NOT NULL THEN
    accused := public.lot_other(enquiry);
    SELECT e.listing_id INTO home FROM public.lot_enquiries e WHERE e.id=enquiry;
  ELSE
    SELECT l.owner_id INTO accused FROM public.lot_listings l WHERE l.id=listing AND l.active AND l.owner_id<>me;
  END IF;
  IF accused IS NULL THEN RETURN 'unavailable'; END IF;
  IF (SELECT count(*) FROM public.lot_reports r WHERE r.reporter_id=me AND r.created_at>now()-interval '1 day')>=10
    THEN RETURN 'limit'; END IF;
  INSERT INTO public.lot_reports(reporter_id,accused_id,listing_id,enquiry_id,reason,note)
    VALUES(me,accused,home,enquiry,why,details) ON CONFLICT DO NOTHING;
  RETURN 'ok';
END $$;

CREATE FUNCTION public.lot_is_moderator() RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path='' AS $$
  SELECT EXISTS (SELECT 1 FROM public.lot_moderators WHERE account_id=current_setting('lot.owner_id',true))
$$;
CREATE FUNCTION public.lot_open_reports() RETURNS bigint
LANGUAGE sql STABLE SECURITY DEFINER SET search_path='' AS $$
  SELECT CASE WHEN public.lot_is_moderator() THEN (SELECT count(*) FROM public.lot_reports WHERE outcome IS NULL) END
$$;

-- Moderators see the reported listing or conversation. Accounts and addresses stay out.
CREATE FUNCTION public.lot_moderation() RETURNS jsonb
LANGUAGE sql STABLE SECURITY DEFINER SET search_path='' AS $$
  SELECT CASE WHEN public.lot_is_moderator() THEN jsonb_build_object(
    'reports',(SELECT coalesce(jsonb_agg(x.item ORDER BY x.created_at),'[]') FROM (
      SELECT r.created_at,jsonb_build_object('id',r.id,'created',r.created_at,'reason',r.reason,'note',r.note,
        'home',l.id,'rent',l.details ? 'lease','active',l.active,
        'title',concat_ws(' · ',l.details->>'city',nullif(l.details->>'area',''),(l.details->>'size')||' m²'),
        'description',CASE WHEN r.enquiry_id IS NULL THEN l.details->>'description' END,
        'own',r.accused_id=current_setting('lot.owner_id',true),
        'others',(SELECT count(*) FROM public.lot_reports o WHERE o.accused_id=r.accused_id AND o.id<>r.id AND o.outcome IS NULL),
        'before',(SELECT count(*) FROM public.lot_sanctions s WHERE s.account_id=r.accused_id),
        'messages',CASE WHEN r.enquiry_id IS NOT NULL THEN (
          SELECT jsonb_agg(jsonb_build_object('accused',m.author=r.accused_id,'kind',m.kind,'body',m.body,'created',m.created_at) ORDER BY m.seq)
          FROM (SELECT 0 AS seq,e.sender_id AS author,'reply' AS kind,e.body,e.created_at FROM public.lot_enquiries e WHERE e.id=r.enquiry_id
            UNION ALL SELECT p.seq,p.author,p.kind,p.body,p.created_at FROM public.lot_replies p WHERE p.enquiry_id=r.enquiry_id) m) END
      ) AS item
      FROM public.lot_reports r JOIN public.lot_listings l ON l.id=r.listing_id
      WHERE r.outcome IS NULL ORDER BY r.created_at LIMIT 50) x),
    'sanctions',(SELECT coalesce(jsonb_agg(x.item ORDER BY x.created_at DESC),'[]') FROM (
      SELECT s.created_at,jsonb_build_object('id',s.id,'created',s.created_at,'reason',s.reason,'account',s.listing_id IS NULL,
        'own',s.account_id=current_setting('lot.owner_id',true),
        'title',(SELECT string_agg(concat_ws(' · ',l.details->>'city',nullif(l.details->>'area',''),(l.details->>'size')||' m²'),', ')
          FROM public.lot_listings l WHERE CASE WHEN s.listing_id IS NULL THEN l.owner_id=s.account_id ELSE l.id=s.listing_id END)
      ) AS item
      FROM public.lot_sanctions s WHERE s.lifted_at IS NULL ORDER BY s.created_at DESC LIMIT 50) x)
  ) END
$$;

CREATE FUNCTION public.lot_moderate(report uuid, decision text) RETURNS boolean
LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE
  me text := current_setting('lot.owner_id',true);
  r public.lot_reports;
BEGIN
  IF NOT public.lot_is_moderator() OR decision NOT IN ('dismissed','removed','suspended') THEN RETURN false; END IF;
  -- The same lock as publishing, so a listing cannot reappear during a decision.
  PERFORM pg_advisory_xact_lock(61534929);
  SELECT * INTO r FROM public.lot_reports WHERE id=report AND outcome IS NULL FOR UPDATE;
  IF r.id IS NULL OR r.accused_id=me OR (decision='removed' AND r.enquiry_id IS NOT NULL) THEN RETURN false; END IF;
  IF decision<>'dismissed' THEN
    INSERT INTO public.lot_sanctions(account_id,listing_id,reason,created_by)
      VALUES(r.accused_id,CASE WHEN decision='removed' THEN r.listing_id END,r.reason,me) ON CONFLICT DO NOTHING;
    UPDATE public.lot_listings SET active=false,version=version+1,updated_at=now()
      WHERE active AND owner_id=r.accused_id AND (decision='suspended' OR id=r.listing_id);
  END IF;
  UPDATE public.lot_reports SET outcome=decision,resolved_at=now(),resolved_by=me
    WHERE outcome IS NULL AND (id=r.id
      OR (decision='removed' AND listing_id=r.listing_id AND enquiry_id IS NULL)
      OR (decision='suspended' AND accused_id=r.accused_id));
  RETURN true;
END $$;
-- Lifting lets the owner publish again. It never republishes on their behalf.
CREATE FUNCTION public.lot_lift(sanction uuid) RETURNS boolean
LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE me text := current_setting('lot.owner_id',true);
BEGIN
  IF NOT public.lot_is_moderator() THEN RETURN false; END IF;
  UPDATE public.lot_sanctions SET lifted_at=now(),lifted_by=me
    WHERE id=sanction AND lifted_at IS NULL AND account_id<>me;
  RETURN FOUND;
END $$;

REVOKE ALL ON FUNCTION public.lot_other(uuid), public.lot_block_state(uuid), public.lot_listing_blocked(uuid),
  public.lot_set_block(uuid,boolean), public.lot_offer_guard(), public.lot_report(uuid,uuid,text,text),
  public.lot_is_moderator(), public.lot_open_reports(), public.lot_moderation(),
  public.lot_moderate(uuid,text), public.lot_lift(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.lot_block_state(uuid), public.lot_listing_blocked(uuid),
  public.lot_set_block(uuid,boolean), public.lot_report(uuid,uuid,text,text), public.lot_open_reports(),
  public.lot_moderation(), public.lot_moderate(uuid,text), public.lot_lift(uuid) TO lot_account_app;
COMMIT;
