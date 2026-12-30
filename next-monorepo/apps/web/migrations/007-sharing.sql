BEGIN;
SET LOCAL lock_timeout='5s';

-- Only a digest of a single-use invitation and the intended email is persisted.
CREATE TABLE public.lot_pairs (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 host text NOT NULL UNIQUE,
 partner text UNIQUE CHECK(partner<>host),
 invitation text UNIQUE,
 expires timestamptz,
 CHECK ((partner IS NULL)=(invitation IS NOT NULL AND expires IS NOT NULL))
);
CREATE TABLE public.lot_pair_homes (
 pair_id uuid REFERENCES public.lot_pairs ON DELETE CASCADE,
 home_id text CHECK(length(home_id) BETWEEN 1 AND 100),
 stage smallint NOT NULL DEFAULT 0 CHECK(stage BETWEEN 0 AND 2),
 added timestamptz NOT NULL DEFAULT now(),
 PRIMARY KEY(pair_id,home_id)
);
CREATE TABLE public.lot_pair_votes (
 pair_id uuid,
 home_id text,
 voter text NOT NULL,
 rating smallint NOT NULL CHECK(rating BETWEEN 0 AND 5),
 PRIMARY KEY(pair_id,home_id,voter),
 FOREIGN KEY(pair_id,home_id) REFERENCES public.lot_pair_homes ON DELETE CASCADE
);
REVOKE ALL ON public.lot_pairs, public.lot_pair_homes, public.lot_pair_votes FROM PUBLIC;
ALTER TABLE public.lot_pairs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.lot_pair_homes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.lot_pair_votes ENABLE ROW LEVEL SECURITY;

CREATE POLICY participants ON public.lot_pairs TO lot_account_app
 USING(current_setting('lot.owner_id',true) IN(host,partner))
 WITH CHECK(current_setting('lot.owner_id',true) IN(host,partner));
CREATE POLICY targeted_invite ON public.lot_pairs FOR SELECT TO lot_account_app
 USING (partner IS NULL AND expires>now() AND invitation=current_setting('lot.invite',true));
CREATE POLICY invite_accept ON public.lot_pairs FOR UPDATE TO lot_account_app
 USING (partner IS NULL AND expires>now() AND invitation=current_setting('lot.invite',true))
 WITH CHECK (partner=current_setting('lot.owner_id',true) AND invitation IS NULL);

CREATE POLICY pair_home_members ON public.lot_pair_homes TO lot_account_app
 USING(EXISTS(SELECT 1 FROM public.lot_pairs p WHERE p.id=pair_id AND current_setting('lot.owner_id',true) IN(p.host,p.partner)));
CREATE POLICY pair_rating_members ON public.lot_pair_votes FOR SELECT TO lot_account_app
 USING(EXISTS(SELECT 1 FROM public.lot_pair_homes h WHERE h.pair_id=lot_pair_votes.pair_id AND h.home_id=lot_pair_votes.home_id));
CREATE POLICY own_rating ON public.lot_pair_votes TO lot_account_app
 USING(voter=current_setting('lot.owner_id',true) AND EXISTS(
 SELECT 1 FROM public.lot_pair_homes h WHERE h.pair_id=lot_pair_votes.pair_id AND h.home_id=lot_pair_votes.home_id));
GRANT SELECT, INSERT, DELETE, UPDATE(partner,invitation,expires) ON public.lot_pairs TO lot_account_app;
GRANT SELECT, INSERT, DELETE, UPDATE(stage) ON public.lot_pair_homes TO lot_account_app;
GRANT SELECT, INSERT, UPDATE(rating) ON public.lot_pair_votes TO lot_account_app;
COMMIT;
