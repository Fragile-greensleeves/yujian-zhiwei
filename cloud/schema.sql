BEGIN;
CREATE TABLE public.yj_space_v1 (
 id integer PRIMARY KEY CHECK (id=1),
 revision bigint NOT NULL DEFAULT 0,
 content text,
 proof_hash text NOT NULL
);
ALTER TABLE public.yj_space_v1 ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.yj_space_v1 FROM PUBLIC,anon,authenticated;
INSERT INTO public.yj_space_v1(id,proof_hash) VALUES(1,'__HASH__');
CREATE FUNCTION public.yj_sync_v1(p_proof text,p_seen bigint,p_body text)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = pg_catalog AS $$
DECLARE v bigint; x text;
BEGIN
 IF NOT EXISTS(SELECT 1 FROM public.yj_space_v1 WHERE id=1 AND proof_hash=encode(sha256(convert_to(p_proof,'UTF8')),'hex')) THEN
  RAISE EXCEPTION 'Unauthorized' USING ERRCODE='42501';
 END IF;
 IF p_body IS NOT NULL THEN
  IF octet_length(p_body)>4000000 THEN RAISE EXCEPTION 'Size limit'; END IF;
  UPDATE public.yj_space_v1 SET content=p_body,revision=revision+1 WHERE id=1 AND revision=p_seen RETURNING revision INTO v;
  IF NOT FOUND THEN RETURN jsonb_build_object('conflict',true); END IF;
  RETURN jsonb_build_object('revision',v);
 END IF;
 SELECT revision, CASE WHEN revision=p_seen THEN NULL ELSE content END INTO v,x FROM public.yj_space_v1 WHERE id=1;
 RETURN jsonb_build_object('revision',v,'content',x);
END
$$;
REVOKE ALL ON FUNCTION public.yj_sync_v1(text,bigint,text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.yj_sync_v1(text,bigint,text) TO anon,authenticated;
COMMIT;
