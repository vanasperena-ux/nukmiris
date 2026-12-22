-- Only reached under the stopped-writer upgrade lock. Existing employee hours remain authoritative.
ALTER TABLE core.employee ADD COLUMN customized boolean NOT NULL DEFAULT true;
CREATE TABLE core.business_profile(
 business_id text PRIMARY KEY REFERENCES core.catalog_head,
 version integer NOT NULL DEFAULT 1, step integer NOT NULL DEFAULT 1 CHECK(step BETWEEN 1 AND 3),
 details jsonb NOT NULL, hours jsonb NOT NULL CHECK(core.catalog_hours(hours)),
 currency text NOT NULL DEFAULT 'MXN' CHECK(currency ~ '^[A-Z]{3}$')
);
DO $$
DECLARE conflict record;
BEGIN
 SELECT business_id,employee_id INTO conflict FROM core.staff_event WHERE action='approve'
 GROUP BY business_id,employee_id HAVING count(DISTINCT applicant)>1 LIMIT 1;
 IF FOUND THEN RAISE EXCEPTION 'Owner review required for ambiguous employee identity: % %',conflict.business_id,conflict.employee_id; END IF;
 SELECT business_id,string_agg(id||' '||currency,', ') services INTO conflict FROM core.service
 WHERE active GROUP BY business_id HAVING count(DISTINCT currency)>1 LIMIT 1;
 IF FOUND THEN RAISE EXCEPTION 'Resolve mixed active currencies for %: %',conflict.business_id,conflict.services; END IF;
 IF EXISTS(SELECT FROM core.employee WHERE NOT core.catalog_hours(hours)) THEN RAISE EXCEPTION 'invalid_employee_hours'; END IF;
END $$;
INSERT INTO core.business_profile(business_id,details,currency,hours)
SELECT h.business_id,'{}',coalesce((SELECT currency FROM core.service WHERE business_id=h.business_id
 ORDER BY active DESC,id LIMIT 1),'MXN'),
 coalesce((SELECT jsonb_object_agg(weekday,windows) FROM (
 SELECT d.key AS weekday,jsonb_build_array(jsonb_build_object('start',min(w->>'start'),'end',max(w->>'end'))) windows
 FROM core.employee e CROSS JOIN LATERAL jsonb_each(e.hours) d CROSS JOIN LATERAL jsonb_array_elements(d.value) w
 WHERE e.business_id=h.business_id GROUP BY d.key) days),'{}')
FROM core.catalog_head h;
ALTER TABLE core.business_profile ENABLE ROW LEVEL SECURITY;
ALTER TABLE core.business_profile FORCE ROW LEVEL SECURITY;
CREATE POLICY scoped ON core.business_profile USING(core.scope_allowed(business_id)) WITH CHECK(core.scope_allowed(business_id));
GRANT SELECT,UPDATE ON core.business_profile TO wp1_auth_reader;
GRANT SELECT,UPDATE(time_zone,revision) ON core.catalog_head TO wp1_auth_reader;
GRANT SELECT(business_id,currency,active,id) ON core.service TO wp1_auth_reader;
GRANT EXECUTE ON FUNCTION core.catalog_hours(jsonb),core.authoritative_time() TO wp1_auth_reader;

CREATE FUNCTION auth.business(ticket bytea, changes jsonb) RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog AS $$
DECLARE u record; p core.business_profile; zone text; blocked boolean; currencies jsonb;
BEGIN
 SELECT * INTO STRICT u FROM auth.resolve(ticket);
 IF u.role IS DISTINCT FROM 'OWNER' THEN RAISE EXCEPTION 'owner_required'; END IF;
 SELECT time_zone INTO STRICT zone FROM core.catalog_head WHERE business_id=u.business FOR UPDATE;
 SELECT * INTO STRICT p FROM core.business_profile WHERE business_id=u.business;
 SELECT EXISTS(SELECT FROM core.appointment WHERE business_id=u.business AND state<>'CANCELLED'
  AND end_at>core.authoritative_time()) INTO blocked;
 SELECT coalesce(jsonb_agg(jsonb_build_object('id',id,'currency',currency)),'[]') INTO currencies
  FROM core.service WHERE business_id=u.business AND active;
 IF changes IS NOT NULL THEN
   IF (changes->>'version')::integer IS DISTINCT FROM p.version THEN RAISE EXCEPTION 'stale' USING ERRCODE='P7601'; END IF;
   IF NOT (changes ?& ARRAY['details','timeZone','hours','currency','step'])
     OR coalesce(length(trim(changes#>>'{details,name}')),0) NOT BETWEEN 1 AND 120
     OR changes->>'timeZone' IS NULL OR NOT EXISTS(SELECT FROM pg_timezone_names WHERE name=changes->>'timeZone')
     OR (changes->>'step')::integer NOT BETWEEN p.step AND p.step+1
     OR (changes->>'step'='3' AND NOT EXISTS(SELECT FROM jsonb_each(changes->'hours') d WHERE jsonb_array_length(d.value)>0))
     OR EXISTS(SELECT FROM core.service WHERE business_id=u.business AND active AND currency<>changes->>'currency')
     THEN RAISE EXCEPTION 'invalid_profile'; END IF;
   IF changes->>'timeZone'<>zone THEN
     IF blocked THEN RAISE EXCEPTION 'future_bookings'; END IF;
     zone:=changes->>'timeZone';
     UPDATE core.catalog_head SET time_zone=zone,revision=revision+1 WHERE business_id=u.business;
   END IF;
   UPDATE core.business_profile SET version=version+1,details=changes->'details',hours=changes->'hours',
     step=(changes->>'step')::integer,currency=changes->>'currency' WHERE business_id=u.business RETURNING * INTO p;
 END IF;
 RETURN jsonb_build_object('version',p.version,'step',p.step,'timeZone',zone,'blocked',blocked,
   'currency',p.currency,'details',p.details,'hours',p.hours,'services',currencies);
END $$;
ALTER FUNCTION auth.business(bytea,jsonb) OWNER TO wp1_auth_reader;
REVOKE ALL ON FUNCTION auth.business(bytea,jsonb) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION auth.business(bytea,jsonb) TO wp1_auth;

CREATE FUNCTION auth.check_currency() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog AS $$
BEGIN
 IF NEW.active AND EXISTS(SELECT FROM core.business_profile WHERE business_id=NEW.business_id AND currency<>NEW.currency)
 THEN RAISE EXCEPTION 'incompatible_currency'; END IF;
 RETURN NEW;
END $$;
ALTER FUNCTION auth.check_currency() OWNER TO wp1_auth_reader;
REVOKE ALL ON FUNCTION auth.check_currency() FROM PUBLIC;
CREATE TRIGGER service_currency BEFORE INSERT OR UPDATE ON core.service FOR EACH ROW EXECUTE FUNCTION auth.check_currency();

-- Preserve the identity of a previously approved person through revocation.
GRANT SELECT ON core.staff_event TO wp1_auth_reader;
ALTER TABLE core.staff_invite ADD COLUMN requested_at timestamptz;
UPDATE core.staff_invite i SET requested_at=(SELECT max(occurred_at) FROM core.staff_event e
 WHERE e.business_id=i.business_id AND e.employee_id=i.employee_id AND e.applicant=i.applicant AND action='REQUEST')
 WHERE status='PENDING';
CREATE OR REPLACE FUNCTION auth.staff_change(ticket bytea,card uuid,action_name text,reference uuid,token_hash bytea)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog AS $$
DECLARE u record; applicant_id uuid; current_link core.staff_invite;
BEGIN
  SELECT * INTO STRICT u FROM auth.resolve(ticket);
  IF u.role IS DISTINCT FROM 'OWNER' THEN RAISE EXCEPTION 'owner_required'; END IF;
  PERFORM FROM core.employee WHERE business_id=u.business AND id=card AND active FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'employee_required'; END IF;
  IF action_name='invite' THEN
    IF EXISTS(SELECT FROM core.membership WHERE business_id=u.business AND employee_id=card)
       OR EXISTS(SELECT FROM core.staff_invite WHERE business_id=u.business AND employee_id=card AND status='PENDING')
      THEN RAISE EXCEPTION 'already_linked'; END IF;
    UPDATE core.staff_invite SET status='REVOKED',decided_by=u.account,decided_at=statement_timestamp()
      WHERE business_id=u.business AND employee_id=card AND status='INVITED';
    INSERT INTO core.staff_invite(business_id,employee_id,digest,issued_by) VALUES(u.business,card,token_hash,u.account);
  ELSIF action_name IN ('approve','deny','cancel') THEN
    SELECT * INTO STRICT current_link FROM core.staff_invite WHERE business_id=u.business AND employee_id=card
      AND id=reference AND status=CASE WHEN action_name='cancel' THEN 'INVITED' ELSE 'PENDING' END FOR UPDATE;
    applicant_id:=current_link.applicant;
    IF action_name='approve' THEN
      IF NOT EXISTS(SELECT FROM auth.account WHERE id=applicant_id AND enabled) THEN RAISE EXCEPTION 'inactive'; END IF;
      IF EXISTS(SELECT FROM core.staff_event WHERE business_id=u.business AND employee_id=card
           AND action='approve' AND applicant IS DISTINCT FROM applicant_id)
        THEN RAISE EXCEPTION 'original_person_only'; END IF;
      INSERT INTO core.membership(business_id,employee_id,account_id,role) VALUES(u.business,card,applicant_id,'EMPLOYEE');
      UPDATE core.staff_invite SET status='REVOKED',decided_by=u.account,decided_at=statement_timestamp()
        WHERE business_id=u.business AND (employee_id=card OR applicant=applicant_id)
          AND status IN ('INVITED','PENDING') AND id<>reference;
    END IF;
    UPDATE core.staff_invite SET decided_by=u.account,decided_at=statement_timestamp(),
      status=CASE action_name WHEN 'approve' THEN 'APPROVED' WHEN 'deny' THEN 'DENIED' ELSE 'REVOKED' END
      WHERE id=reference;
  ELSIF action_name='revoke' THEN
    DELETE FROM core.membership WHERE id=reference AND role='EMPLOYEE' AND business_id=u.business AND employee_id=card
      RETURNING account_id INTO STRICT applicant_id;
    UPDATE core.staff_invite SET status='REVOKED',decided_by=u.account,decided_at=statement_timestamp() WHERE business_id=u.business AND employee_id=card AND status='APPROVED';
  ELSE RAISE EXCEPTION 'unknown_action'; END IF;
  INSERT INTO core.staff_event(business_id,employee_id,actor,applicant,action)
    VALUES(u.business,card,u.account,applicant_id,action_name);
END $$;
CREATE OR REPLACE FUNCTION auth.redeem(ticket bytea,token_hash bytea) RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog AS $$
DECLARE u record; link core.staff_invite;
BEGIN
  SELECT * INTO STRICT u FROM auth.current_session(ticket);
  SELECT * INTO STRICT link FROM core.staff_invite WHERE digest=token_hash AND status='INVITED'
    AND expires>clock_timestamp() FOR UPDATE;
  IF NOT EXISTS(SELECT FROM core.employee e JOIN core.business b USING(business_id)
        WHERE e.business_id=link.business_id AND e.id=link.employee_id AND e.active AND b.status='ACTIVE')
    OR EXISTS(SELECT FROM core.membership WHERE business_id=link.business_id AND
             (employee_id=link.employee_id OR account_id=u.account)) THEN RAISE EXCEPTION 'join_denied'; END IF;
  UPDATE core.staff_invite SET requested_at=clock_timestamp(),applicant=u.account,status='PENDING' WHERE id=link.id;
  INSERT INTO core.staff_event(business_id,employee_id,actor,applicant,action)
    VALUES(link.business_id,link.employee_id,u.account,u.account,'REQUEST');
END $$;
CREATE OR REPLACE FUNCTION auth.team(ticket bytea) RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog AS $$
DECLARE u record;
BEGIN
  SELECT * INTO STRICT u FROM auth.resolve(ticket);
  IF u.role IS DISTINCT FROM 'OWNER' THEN RAISE EXCEPTION 'owner_required'; END IF;
  RETURN coalesce((SELECT jsonb_agg(jsonb_build_object(
    'employee',e.id,'name',e.name,'active',e.active,'role',m.role,'binding',m.id,
    'identity',coalesce(i.subject,g.subject),'issuer',coalesce(i.issuer,g.issuer),
    'requestedAt',r.requested_at,'request',r.id,'status',r.status) ORDER BY e.name)
    FROM core.employee e LEFT JOIN core.membership m ON m.business_id=e.business_id AND m.employee_id=e.id
    LEFT JOIN core.staff_invite r ON r.business_id=e.business_id AND r.employee_id=e.id
      AND (r.status='PENDING' OR (r.status='INVITED' AND r.expires>statement_timestamp()))
    LEFT JOIN auth.identity i ON i.account_id=coalesce(m.account_id,r.applicant) AND i.issuer='local'
    LEFT JOIN auth.identity g ON g.account_id=coalesce(m.account_id,r.applicant) AND g.issuer='synthetic-google'
    WHERE e.business_id=u.business),'[]'::jsonb);
END $$;
CREATE OR REPLACE FUNCTION auth.staff_page(ticket bytea, page_no integer) RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog AS $$
DECLARE u record;
BEGIN
  SELECT * INTO STRICT u FROM auth.resolve(ticket);
  IF page_no IS NULL OR page_no<0 THEN RAISE EXCEPTION 'invalid_page'; END IF;
  IF u.role IS DISTINCT FROM 'EMPLOYEE' THEN RAISE EXCEPTION 'staff_required'; END IF;
  RETURN coalesce((SELECT jsonb_agg(jsonb_build_object(
      'id',a.id,'startAt',a.start_at,'endAt',a.end_at,'status',a.state,
      'customer',lc.name,'whatsapp',c.subject,'service',cs.snapshot->>'name') ORDER BY a.start_at,a.id)
    FROM (SELECT id,business_id,customer_id,start_at,end_at,state FROM core.appointment
      WHERE business_id=u.business AND resource_id=u.employee
      ORDER BY start_at,id LIMIT 25 OFFSET (page_no::bigint*25)) a JOIN core.customer c ON c.business_id=a.business_id AND c.id=a.customer_id
    LEFT JOIN core.local_customer lc ON lc.business_id=a.business_id AND lc.customer_id=a.customer_id
    LEFT JOIN core.appointment_service cs ON cs.business_id=a.business_id AND cs.appointment_id=a.id
    WHERE a.business_id=u.business),'[]'::jsonb);
END $$;

CREATE OR REPLACE FUNCTION auth.assigned(ticket bytea) RETURNS jsonb
LANGUAGE sql SECURITY DEFINER SET search_path=pg_catalog AS $$ SELECT auth.staff_page(ticket,0) $$;
ALTER FUNCTION auth.staff_page(bytea,integer) OWNER TO wp1_auth_reader;
REVOKE ALL ON FUNCTION auth.staff_page(bytea,integer) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION auth.staff_page(bytea,integer) TO wp1_auth;
