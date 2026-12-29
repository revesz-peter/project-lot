-- Disposable local database only. No permanent role or data changes.
BEGIN;
CREATE ROLE lot_test_user NOLOGIN;
GRANT USAGE ON SCHEMA public TO lot_test_user;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.lot_saved_homes, public.lot_joint_homes TO lot_test_user;
SET LOCAL ROLE lot_test_user;
SET LOCAL lot.owner_id='tester';
INSERT INTO public.lot_saved_homes (owner_id,deal_type,home_id)
  VALUES ('tester','sale','h1'),('tester','rent','h1');
UPDATE public.lot_saved_homes SET stage='visit' WHERE deal_type='rent';
INSERT INTO public.lot_joint_homes VALUES ('tester','rent','h1','contact',4,5);
DO $$
BEGIN
  ASSERT (SELECT count(*) FROM public.lot_saved_homes WHERE stage='visit')=1;
  ASSERT (SELECT stage FROM public.lot_saved_homes WHERE deal_type='sale')='saved';
  BEGIN
    INSERT INTO public.lot_saved_homes VALUES ('tester','rent','h1');
    RAISE EXCEPTION 'duplicate saved listing';
  EXCEPTION WHEN unique_violation THEN NULL; END;
  BEGIN
    UPDATE public.lot_joint_homes SET my_rating=6;
    RAISE EXCEPTION 'bad rating allowed';
  EXCEPTION WHEN check_violation THEN NULL; END;
  BEGIN
    UPDATE public.lot_saved_homes SET stage='unknown';
    RAISE EXCEPTION 'bad stage allowed';
  EXCEPTION WHEN check_violation THEN NULL; END;
END $$;
SET LOCAL lot.owner_id='other';
DO $$
BEGIN
  ASSERT NOT EXISTS (SELECT FROM public.lot_saved_homes);
  ASSERT NOT EXISTS (SELECT FROM public.lot_joint_homes);
  BEGIN
    INSERT INTO public.lot_saved_homes VALUES ('tester','rent','h2');
    RAISE EXCEPTION 'cross-owner write';
  EXCEPTION WHEN insufficient_privilege THEN NULL; END;
END $$;
ROLLBACK;
