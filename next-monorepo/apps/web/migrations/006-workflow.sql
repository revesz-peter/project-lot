BEGIN;
SET LOCAL lock_timeout='5s';

-- Access follows the enquiry, including after a listing is withdrawn.
CREATE TABLE public.lot_replies (
  enquiry_id uuid REFERENCES public.lot_enquiries(id) ON DELETE CASCADE,
  seq integer CHECK (seq BETWEEN 1 AND 100),
  author text NOT NULL,
  kind text NOT NULL CHECK(kind IN ('reply','propose','confirm','cancel','close')),
  body text NOT NULL CHECK(length(body)<=700 AND (kind<>'reply' OR length(trim(body))>0)),
  visit timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY(enquiry_id,seq),
  CHECK ((kind='propose')=(visit IS NOT NULL))
);
CREATE INDEX lot_replies_recent ON public.lot_replies(author,created_at);
REVOKE ALL ON public.lot_replies FROM PUBLIC;
ALTER TABLE public.lot_replies ENABLE ROW LEVEL SECURITY;
CREATE POLICY replies_read ON public.lot_replies FOR SELECT TO lot_account_app USING
  (EXISTS (SELECT 1 FROM public.lot_enquiries e WHERE e.id=enquiry_id));
CREATE POLICY replies_write ON public.lot_replies FOR INSERT TO lot_account_app WITH CHECK
  (author=current_setting('lot.owner_id',true) AND EXISTS
   (SELECT 1 FROM public.lot_enquiries e WHERE e.id=enquiry_id));
GRANT SELECT, INSERT ON public.lot_replies TO lot_account_app;

COMMIT;
