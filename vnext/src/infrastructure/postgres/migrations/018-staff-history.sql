-- One authoritative instant per page. Equality remains in the ongoing list.
CREATE OR REPLACE FUNCTION auth.staff_page(ticket bytea, page_no integer, history boolean) RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog AS $$
DECLARE u record; cutoff timestamptz;
BEGIN
  SELECT * INTO STRICT u FROM auth.resolve(ticket);
  IF history IS NULL OR page_no IS NULL OR page_no<0 THEN RAISE EXCEPTION 'invalid_page'; END IF;
  IF u.role IS DISTINCT FROM 'EMPLOYEE' THEN RAISE EXCEPTION 'staff_required'; END IF;
  cutoff:=core.authoritative_time();
  RETURN coalesce((SELECT jsonb_agg(jsonb_build_object(
      'id',a.id,'startAt',a.start_at,'endAt',a.end_at,'status',a.state,
      'customer',lc.name,'whatsapp',c.subject,'service',cs.snapshot->>'name') ORDER BY a.position)
    FROM (SELECT id,business_id,customer_id,start_at,end_at,state,
      row_number() OVER (ORDER BY
        CASE WHEN history THEN start_at END DESC, CASE WHEN history THEN id END DESC,
        start_at,id) AS position
      FROM core.appointment
      WHERE business_id=u.business AND resource_id=u.employee
      AND (end_at<cutoff)=history
      ORDER BY position LIMIT 25 OFFSET (page_no::bigint*25)) a JOIN core.customer c ON c.business_id=a.business_id AND c.id=a.customer_id
    LEFT JOIN core.local_customer lc ON lc.business_id=a.business_id AND lc.customer_id=a.customer_id
    LEFT JOIN core.appointment_service cs ON cs.business_id=a.business_id AND cs.appointment_id=a.id
    WHERE a.business_id=u.business),'[]'::jsonb);
END $$;

ALTER FUNCTION auth.staff_page(bytea,integer,boolean) OWNER TO wp1_auth_reader;
REVOKE ALL ON FUNCTION auth.staff_page(bytea,integer,boolean) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION auth.staff_page(bytea,integer,boolean) TO wp1_auth;

-- Keep assigned(ticket) and existing two-argument callers on upcoming work.
CREATE OR REPLACE FUNCTION auth.staff_page(ticket bytea, page_no integer) RETURNS jsonb
LANGUAGE sql SECURITY DEFINER SET search_path=pg_catalog AS $$
  SELECT auth.staff_page(ticket,page_no,false)
$$;
