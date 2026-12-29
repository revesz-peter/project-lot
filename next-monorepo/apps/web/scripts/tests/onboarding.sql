-- Disposable local database only.
BEGIN;
INSERT INTO public.lot_intents(owner_id,intent,place,kind,budget_huf,rooms,timeline)
  VALUES ('buyer','buy','Budapest','Lakás',85000000,2.5,'quarter'),
         ('tenant','rent','Budapest','Lakás',250000,2,'month');
INSERT INTO public.lot_founders(owner_id,slot)
  SELECT 'partner-' || i, i FROM generate_series(1,100) i;
DO $$
BEGIN
  IF EXISTS(SELECT FROM public.lot_intents WHERE demand_consent) THEN
    RAISE EXCEPTION 'consent unexpectedly enabled';
  END IF;
  BEGIN
    INSERT INTO public.lot_founders(owner_id,slot) VALUES ('excess',101);
    RAISE EXCEPTION 'accepted partner 101';
  EXCEPTION WHEN check_violation THEN NULL;
  END;
  BEGIN
    INSERT INTO public.lot_founders(owner_id,slot) VALUES ('duplicate',100);
    RAISE EXCEPTION 'reused a claimed slot';
  EXCEPTION WHEN unique_violation THEN NULL;
  END;
  BEGIN
    UPDATE public.lot_intents SET intent='let',demand_consent=true WHERE owner_id='tenant';
    RAISE EXCEPTION 'counted a landlord as a tenant';
  EXCEPTION WHEN check_violation THEN NULL;
  END;
END $$;
ROLLBACK;
