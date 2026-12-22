-- Local synthetic beta. Applied only under the stopped-writer upgrade lock.
-- The non-login definer resolves the ticket before crossing any tenant boundary.
ALTER TABLE core.membership DROP CONSTRAINT membership_role_check,
  ADD CHECK(role='OWNER' OR (role='EMPLOYEE' AND employee_id IS NOT NULL)),
  ADD UNIQUE (id,account_id);
DROP TRIGGER keep_owner ON core.membership;
CREATE TRIGGER keep_owner BEFORE DELETE OR UPDATE OF account_id,business_id,role
  ON core.membership FOR EACH ROW WHEN (OLD.role='OWNER') EXECUTE FUNCTION auth.keep_owner();

ALTER TABLE auth.session ADD COLUMN membership_id uuid,
  ADD FOREIGN KEY(membership_id,account_id) REFERENCES core.membership(id,account_id) ON DELETE CASCADE;
-- 014 guarantees at most one owner membership per account.
UPDATE auth.session s SET membership_id=m.id
  FROM core.membership m JOIN auth.account a ON a.id=m.account_id JOIN core.business b USING(business_id)
  WHERE s.account_id=m.account_id AND a.enabled AND b.status='ACTIVE' AND m.role='OWNER';
DELETE FROM auth.session WHERE membership_id IS NULL;

CREATE TABLE core.staff_invite (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(), business_id text NOT NULL, employee_id uuid NOT NULL,
  digest bytea UNIQUE NOT NULL CHECK(octet_length(digest)=32),
  expires timestamptz NOT NULL DEFAULT statement_timestamp()+interval '24 hours',
  issued_by uuid NOT NULL REFERENCES auth.account, applicant uuid REFERENCES auth.account,
  status text NOT NULL DEFAULT 'INVITED' CHECK(status IN ('INVITED','PENDING','APPROVED','DENIED','REVOKED','SUSPENDED')),
  decided_by uuid REFERENCES auth.account, decided_at timestamptz,
  FOREIGN KEY(business_id,employee_id) REFERENCES core.employee(business_id,id)
);
CREATE TABLE core.staff_event (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(), business_id text NOT NULL, employee_id uuid NOT NULL,
  actor uuid REFERENCES auth.account, applicant uuid REFERENCES auth.account, action text NOT NULL,
  occurred_at timestamptz NOT NULL DEFAULT statement_timestamp(),
  FOREIGN KEY(business_id,employee_id) REFERENCES core.employee(business_id,id)
);
ALTER TABLE core.staff_invite ENABLE ROW LEVEL SECURITY;
ALTER TABLE core.staff_invite FORCE ROW LEVEL SECURITY;
ALTER TABLE core.staff_event ENABLE ROW LEVEL SECURITY;
ALTER TABLE core.staff_event FORCE ROW LEVEL SECURITY;
CREATE POLICY scoped ON core.staff_invite USING(core.scope_allowed(business_id)) WITH CHECK(core.scope_allowed(business_id));
CREATE POLICY scoped ON core.staff_event USING(core.scope_allowed(business_id)) WITH CHECK(core.scope_allowed(business_id));

-- Only the local operator may approve simulated assertions. Neither login can read the mailbox.
CREATE ROLE wp1_proof LOGIN NOINHERIT;
ALTER ROLE wp1_proof SET lock_timeout='3s';
ALTER ROLE wp1_proof SET statement_timeout='5s';
ALTER ROLE wp1_proof SET idle_in_transaction_session_timeout='10s';
GRANT USAGE ON SCHEMA auth TO wp1_proof;
ALTER TABLE auth.credential ADD COLUMN version bigint NOT NULL DEFAULT 1;
CREATE TABLE auth.challenge (
  id uuid PRIMARY KEY, purpose text NOT NULL CHECK(purpose IN ('reset','signin','link')),
  account_id uuid REFERENCES auth.account, version bigint, browser bytea, session_digest bytea,
  assertion jsonb, proof bytea UNIQUE CHECK(octet_length(proof)=32),
  subject text, expires timestamptz NOT NULL,
  CHECK((purpose='reset' AND account_id IS NOT NULL AND version IS NOT NULL AND proof IS NOT NULL)
    OR (purpose<>'reset' AND browser IS NOT NULL AND octet_length(browser)=32))
);
CREATE TABLE auth.identity_event (
  account_id uuid NOT NULL REFERENCES auth.account, action text NOT NULL,
  occurred_at timestamptz NOT NULL DEFAULT statement_timestamp()
);
GRANT SELECT,INSERT,UPDATE,DELETE ON auth.challenge TO wp1_auth_reader;
GRANT INSERT ON auth.identity_event,core.staff_event,auth.account TO wp1_auth_reader;
GRANT INSERT,DELETE ON auth.identity,core.membership TO wp1_auth_reader;
GRANT SELECT,INSERT,UPDATE ON core.staff_invite TO wp1_auth_reader;
GRANT INSERT,UPDATE(verifier,version) ON auth.credential TO wp1_auth_reader;
GRANT SELECT(business_id,id,name,active),UPDATE(active) ON core.employee TO wp1_auth_reader;
GRANT SELECT(business_id,id,customer_id,resource_id,state,start_at,end_at) ON core.appointment TO wp1_auth_reader;
GRANT SELECT(business_id,appointment_id,snapshot) ON core.appointment_service TO wp1_auth_reader;
GRANT SELECT(business_id,id,subject) ON core.customer TO wp1_auth_reader;
GRANT SELECT(business_id,customer_id,name) ON core.local_customer TO wp1_auth_reader;

-- Private helper. Never grant execution to either login.
CREATE FUNCTION auth.allowed(who uuid)
RETURNS TABLE(mid uuid,bid text,kind text,eid uuid)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path=pg_catalog AS $$
  SELECT m.id,m.business_id,m.role,m.employee_id
  FROM core.membership m JOIN core.business b USING(business_id)
  JOIN auth.account a ON a.id=m.account_id
  LEFT JOIN core.employee e ON e.business_id=m.business_id AND e.id=m.employee_id
  WHERE m.account_id=who AND a.enabled AND b.status='ACTIVE'
    AND (m.role='OWNER' OR (m.role='EMPLOYEE' AND e.active))
$$;

DROP FUNCTION auth.resolve(bytea);
CREATE FUNCTION auth.resolve(ticket bytea)
RETURNS TABLE(account uuid,membership uuid,business text,role text,employee uuid)
LANGUAGE sql SECURITY DEFINER SET search_path=pg_catalog AS $$
  UPDATE auth.session s SET last_seen=statement_timestamp()
    FROM auth.account a LEFT JOIN LATERAL auth.allowed(a.id) m ON true
    WHERE s.digest=ticket AND a.enabled AND a.id=s.account_id
      AND s.membership_id=m.mid AND s.issued_at>statement_timestamp()-interval '30 days'
      AND s.last_seen>statement_timestamp()-interval '14 days'
    RETURNING s.account_id,s.membership_id,m.bid,m.kind,m.eid
$$;
-- Resolve the nullable case without ever selecting an arbitrary membership.
CREATE FUNCTION auth.current_session(ticket bytea)
RETURNS TABLE(account uuid,membership uuid,business text,role text,employee uuid)
LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog AS $$
BEGIN
  RETURN QUERY SELECT * FROM auth.resolve(ticket);
  IF FOUND THEN RETURN; END IF;
  RETURN QUERY UPDATE auth.session s SET last_seen=statement_timestamp()
    FROM auth.account a WHERE s.digest=ticket AND s.account_id=a.id AND a.enabled
      AND s.membership_id IS NULL AND s.issued_at>statement_timestamp()-interval '30 days'
      AND s.last_seen>statement_timestamp()-interval '14 days'
    RETURNING s.account_id,NULL::uuid,NULL::text,NULL::text,NULL::uuid;
END $$;

CREATE FUNCTION auth.new_session(who uuid,ticket bytea) RETURNS boolean
LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog AS $$
DECLARE choices uuid[];
BEGIN
  IF NOT EXISTS(SELECT FROM auth.account WHERE id=who AND enabled) THEN RETURN false; END IF;
  SELECT array_agg(mid) INTO choices FROM auth.allowed(who);
  IF choices IS NULL AND EXISTS(SELECT FROM core.membership WHERE account_id=who AND role='OWNER')
    THEN RETURN false; END IF;
  DELETE FROM auth.session WHERE account_id=who AND
    (issued_at<=statement_timestamp()-interval '30 days' OR last_seen<=statement_timestamp()-interval '14 days');
  INSERT INTO auth.session(digest,account_id,membership_id)
    VALUES(ticket,who,CASE WHEN cardinality(choices)=1 THEN choices[1] END);
  RETURN true;
END $$;

CREATE OR REPLACE FUNCTION auth.issue(email text,expected text,ticket bytea) RETURNS boolean
LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog AS $$
DECLARE who uuid;
BEGIN
  PERFORM pg_advisory_xact_lock(14001,1);
  SELECT i.account_id INTO who FROM auth.identity i JOIN auth.credential c USING(account_id)
    WHERE i.issuer='local' AND i.subject=email AND c.verifier=expected;
  RETURN auth.new_session(who,ticket);
END $$;

CREATE FUNCTION auth.register(email text,encoded text) RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog AS $$
DECLARE who uuid:=gen_random_uuid();
BEGIN
  INSERT INTO auth.account(id) VALUES(who);
  INSERT INTO auth.identity VALUES('local',email,who);
  INSERT INTO auth.credential(account_id,verifier) VALUES(who,encoded);
END $$;

CREATE FUNCTION auth.my_access(ticket bytea) RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog AS $$
DECLARE u record;
BEGIN
  SELECT * INTO STRICT u FROM auth.current_session(ticket);
  RETURN jsonb_build_object(
    'choices',ARRAY(SELECT mid FROM auth.allowed(u.account) ORDER BY mid),
    'requests',ARRAY(SELECT status FROM core.staff_invite WHERE applicant=u.account ORDER BY expires DESC LIMIT 10),
    'linked',EXISTS(SELECT FROM auth.identity WHERE account_id=u.account AND issuer='synthetic-google'));
END $$;

CREATE FUNCTION auth.bind(ticket bytea,target uuid,fresh bytea) RETURNS int
LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog AS $$
DECLARE u record; original timestamptz; remaining int;
BEGIN
  PERFORM pg_advisory_xact_lock(14001,1);
  SELECT * INTO STRICT u FROM auth.current_session(ticket);
  IF NOT EXISTS(SELECT FROM auth.allowed(u.account) WHERE mid=target) OR fresh=ticket THEN
    RAISE EXCEPTION 'selection_denied';
  END IF;
  DELETE FROM auth.session WHERE digest=ticket RETURNING issued_at INTO STRICT original;
  remaining:=floor(extract(epoch FROM original+interval '30 days'-clock_timestamp()));
  IF remaining<1 THEN RAISE EXCEPTION 'expired'; END IF;
  INSERT INTO auth.session(digest,account_id,membership_id,issued_at) VALUES(fresh,u.account,target,original);
  RETURN remaining;
END $$;

CREATE FUNCTION auth.assigned(ticket bytea) RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog AS $$
DECLARE u record;
BEGIN
  SELECT * INTO STRICT u FROM auth.resolve(ticket);
  IF u.role IS DISTINCT FROM 'EMPLOYEE' THEN RAISE EXCEPTION 'staff_required'; END IF;
  RETURN coalesce((SELECT jsonb_agg(jsonb_build_object(
      'id',a.id,'startAt',a.start_at,'endAt',a.end_at,'status',a.state,
      'customer',lc.name,'whatsapp',c.subject,'service',cs.snapshot->>'name') ORDER BY a.start_at,a.id)
    FROM core.appointment a JOIN core.customer c ON c.business_id=a.business_id AND c.id=a.customer_id
    LEFT JOIN core.local_customer lc ON lc.business_id=a.business_id AND lc.customer_id=a.customer_id
    LEFT JOIN core.appointment_service cs ON cs.business_id=a.business_id AND cs.appointment_id=a.id
    WHERE a.business_id=u.business AND a.resource_id=u.employee),'[]'::jsonb);
END $$;

-- An invitation is tied to one existing employee card. No API takes a tenant ID.
CREATE FUNCTION auth.redeem(ticket bytea,token_hash bytea) RETURNS void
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
  UPDATE core.staff_invite SET applicant=u.account,status='PENDING' WHERE id=link.id;
  INSERT INTO core.staff_event(business_id,employee_id,actor,applicant,action)
    VALUES(link.business_id,link.employee_id,u.account,u.account,'REQUEST');
END $$;

CREATE FUNCTION auth.team(ticket bytea) RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog AS $$
DECLARE u record;
BEGIN
  SELECT * INTO STRICT u FROM auth.resolve(ticket);
  IF u.role IS DISTINCT FROM 'OWNER' THEN RAISE EXCEPTION 'owner_required'; END IF;
  RETURN coalesce((SELECT jsonb_agg(jsonb_build_object(
    'employee',e.id,'name',e.name,'active',e.active,'role',m.role,'binding',m.id,
    'identity',coalesce(i.subject,g.subject),'issuer',coalesce(i.issuer,g.issuer),
    'request',r.id,'status',r.status) ORDER BY e.name)
    FROM core.employee e LEFT JOIN core.membership m ON m.business_id=e.business_id AND m.employee_id=e.id
    LEFT JOIN core.staff_invite r ON r.business_id=e.business_id AND r.employee_id=e.id
      AND (r.status='PENDING' OR (r.status='INVITED' AND r.expires>statement_timestamp()))
    LEFT JOIN auth.identity i ON i.account_id=coalesce(m.account_id,r.applicant) AND i.issuer='local'
    LEFT JOIN auth.identity g ON g.account_id=coalesce(m.account_id,r.applicant) AND g.issuer='synthetic-google'
    WHERE e.business_id=u.business),'[]'::jsonb);
END $$;

CREATE FUNCTION auth.staff_change(ticket bytea,card uuid,action_name text,reference uuid,token_hash bytea)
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
    UPDATE core.staff_invite SET status='REVOKED' WHERE business_id=u.business AND employee_id=card AND status='APPROVED';
  ELSE RAISE EXCEPTION 'unknown_action'; END IF;
  INSERT INTO core.staff_event(business_id,employee_id,actor,applicant,action)
    VALUES(u.business,card,u.account,applicant_id,action_name);
END $$;

-- Deactivation is also possible through the existing catalog fixture. Keep it atomic
-- with removal of the grant and its sessions. Re-enabling a schedule grants nothing.
CREATE FUNCTION auth.suspend_staff() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog AS $$
BEGIN
  INSERT INTO core.staff_event(business_id,employee_id,applicant,action)
    SELECT NEW.business_id,NEW.id,applicant,'SUSPENDED' FROM core.staff_invite
      WHERE business_id=NEW.business_id AND employee_id=NEW.id AND status IN ('INVITED','PENDING','APPROVED');
  UPDATE core.staff_invite SET status='SUSPENDED'
    WHERE business_id=NEW.business_id AND employee_id=NEW.id AND status IN ('INVITED','PENDING','APPROVED');
  DELETE FROM core.membership WHERE business_id=NEW.business_id AND employee_id=NEW.id AND role='EMPLOYEE';
  RETURN NEW;
END $$;
CREATE TRIGGER suspend_access AFTER UPDATE OF active ON core.employee FOR EACH ROW
  WHEN (OLD.active AND NOT NEW.active) EXECUTE FUNCTION auth.suspend_staff();

-- Version changes invalidate every outstanding password reset even for CLI changes.
CREATE FUNCTION auth.credential_changed() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog AS $$
BEGIN
  NEW.version:=OLD.version+1;
  DELETE FROM auth.challenge WHERE account_id=OLD.account_id;
  DELETE FROM auth.session WHERE account_id=OLD.account_id;
  INSERT INTO auth.identity_event(account_id,action) VALUES(OLD.account_id,'password');
  RETURN NEW;
END $$;
CREATE TRIGGER credential_changed BEFORE UPDATE OF verifier ON auth.credential
  FOR EACH ROW EXECUTE FUNCTION auth.credential_changed();

-- The operator CLI can reconstruct a message for private display. Neither
-- application login gets the capability or chooses its digest.
CREATE FUNCTION auth.mailbox_token(message_id uuid) RETURNS text
LANGUAGE sql SECURITY DEFINER SET search_path=pg_catalog AS $$
  SELECT encode(public.hmac(decode('00','hex')||uuid_send(message_id),key_bytes,'sha256'),'hex')
  FROM auth.lookup_secret WHERE singleton
$$;
CREATE FUNCTION auth.request_reset(email text) RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog AS $$
DECLARE message_id uuid:=gen_random_uuid();
BEGIN
  DELETE FROM auth.challenge WHERE expires<=statement_timestamp();
  INSERT INTO auth.challenge(id,purpose,account_id,version,proof,expires)
    SELECT message_id,'reset',a.id,c.version,sha256(convert_to(auth.mailbox_token(message_id),'UTF8')),
      statement_timestamp()+interval '15 minutes'
    FROM auth.account a JOIN auth.identity i ON a.id=i.account_id JOIN auth.credential c ON c.account_id=a.id
    WHERE a.enabled AND i.issuer='local' AND i.subject=email;
END $$;

CREATE FUNCTION auth.reset_password(token_hash bytea,encoded text) RETURNS boolean
LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog AS $$
BEGIN
  PERFORM pg_advisory_xact_lock(14001,1);
  UPDATE auth.credential c SET verifier=encoded FROM auth.challenge ch JOIN auth.account a ON a.id=ch.account_id
    WHERE ch.proof=token_hash AND ch.purpose='reset' AND ch.expires>clock_timestamp()
      AND a.enabled AND c.account_id=a.id AND c.version=ch.version;
  RETURN FOUND;
END $$;

-- Node verifies a CLI-signed local assertion for the current browser and purpose.
-- Only wp1_proof can stage the ephemeral proof. wp1_auth can only consume it.
CREATE FUNCTION auth.begin_google(challenge_id uuid,nonce bytea,prior bytea) RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog AS $$
DECLARE who uuid;
BEGIN
  IF prior IS NOT NULL THEN SELECT account INTO STRICT who FROM auth.resolve(prior); END IF;
  DELETE FROM auth.challenge WHERE expires<=statement_timestamp();
  INSERT INTO auth.challenge(id,purpose,account_id,browser,session_digest,expires)
    VALUES(challenge_id,CASE WHEN prior IS NULL THEN 'signin' ELSE 'link' END,
      who,nonce,prior,statement_timestamp()+interval '5 minutes');
END $$;

CREATE FUNCTION auth.assertion(challenge_id uuid,nonce bytea,prior bytea) RETURNS jsonb
LANGUAGE sql SECURITY DEFINER SET search_path=pg_catalog AS $$
  SELECT assertion FROM auth.challenge WHERE id=challenge_id AND browser=nonce
    AND session_digest IS NOT DISTINCT FROM prior AND purpose IN ('signin','link')
    AND expires>statement_timestamp() AND proof IS NULL
$$;

CREATE FUNCTION auth.stage_google(challenge_id uuid,nonce bytea,verified_subject text,one_use bytea) RETURNS boolean
LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog AS $$
BEGIN
  UPDATE auth.challenge SET proof=sha256(one_use),subject=verified_subject
    WHERE id=challenge_id AND browser=nonce AND assertion->>'sub'=verified_subject
      AND expires>clock_timestamp() AND proof IS NULL AND purpose IN ('signin','link');
  RETURN FOUND;
END $$;

CREATE FUNCTION auth.finish_google(challenge_id uuid,nonce bytea,one_use bytea,prior bytea,expected text,fresh bytea)
RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog AS $$
DECLARE ch auth.challenge; who uuid;
BEGIN
  PERFORM pg_advisory_xact_lock(14001,1);
  DELETE FROM auth.challenge WHERE id=challenge_id AND browser=nonce AND proof=sha256(one_use)
    AND purpose IN ('signin','link') AND session_digest IS NOT DISTINCT FROM prior AND expires>clock_timestamp()
    RETURNING * INTO STRICT ch;
  IF ch.purpose='link' THEN
    SELECT account INTO STRICT who FROM auth.resolve(prior);
    IF who<>ch.account_id OR NOT EXISTS(SELECT FROM auth.credential WHERE account_id=who AND verifier=expected)
      THEN RAISE EXCEPTION 'reauth_required'; END IF;
    INSERT INTO auth.identity VALUES('synthetic-google',ch.subject,who);
    INSERT INTO auth.identity_event(account_id,action) VALUES(who,'link');
    DELETE FROM auth.session WHERE account_id=who;
    RETURN true;
  END IF;
  SELECT account_id INTO who FROM auth.identity WHERE issuer='synthetic-google' AND subject=ch.subject;
  IF who IS NULL THEN
    who:=gen_random_uuid();
    INSERT INTO auth.account(id) VALUES(who);
    INSERT INTO auth.identity VALUES('synthetic-google',ch.subject,who);
  END IF;
  RETURN auth.new_session(who,fresh);
END $$;

CREATE FUNCTION auth.unlink_google(ticket bytea,expected text) RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog AS $$
DECLARE who uuid;
BEGIN
  SELECT account INTO STRICT who FROM auth.resolve(ticket);
  IF NOT EXISTS(SELECT FROM auth.credential c JOIN auth.identity i USING(account_id)
    WHERE c.account_id=who AND i.issuer='local' AND c.verifier=expected) THEN RAISE EXCEPTION 'reauth_required'; END IF;
  DELETE FROM auth.identity WHERE account_id=who AND issuer='synthetic-google';
  IF NOT FOUND THEN RAISE EXCEPTION 'not_linked'; END IF;
  DELETE FROM auth.session WHERE account_id=who;
  INSERT INTO auth.identity_event(account_id,action) VALUES(who,'unlink');
END $$;

-- Keep private helpers and trigger functions unreachable from login roles.
ALTER FUNCTION auth.allowed(uuid) OWNER TO wp1_auth_reader;
ALTER FUNCTION auth.resolve(bytea) OWNER TO wp1_auth_reader;
ALTER FUNCTION auth.current_session(bytea) OWNER TO wp1_auth_reader;
ALTER FUNCTION auth.new_session(uuid,bytea) OWNER TO wp1_auth_reader;
ALTER FUNCTION auth.register(text,text) OWNER TO wp1_auth_reader;
ALTER FUNCTION auth.my_access(bytea) OWNER TO wp1_auth_reader;
ALTER FUNCTION auth.bind(bytea,uuid,bytea) OWNER TO wp1_auth_reader;
ALTER FUNCTION auth.assigned(bytea) OWNER TO wp1_auth_reader;
ALTER FUNCTION auth.redeem(bytea,bytea) OWNER TO wp1_auth_reader;
ALTER FUNCTION auth.team(bytea) OWNER TO wp1_auth_reader;
ALTER FUNCTION auth.staff_change(bytea,uuid,text,uuid,bytea) OWNER TO wp1_auth_reader;
ALTER FUNCTION auth.suspend_staff() OWNER TO wp1_auth_reader;
ALTER FUNCTION auth.credential_changed() OWNER TO wp1_auth_reader;
ALTER FUNCTION auth.mailbox_token(uuid) OWNER TO wp1_auth_reader;
ALTER FUNCTION auth.request_reset(text) OWNER TO wp1_auth_reader;
ALTER FUNCTION auth.reset_password(bytea,text) OWNER TO wp1_auth_reader;
ALTER FUNCTION auth.begin_google(uuid,bytea,bytea) OWNER TO wp1_auth_reader;
ALTER FUNCTION auth.assertion(uuid,bytea,bytea) OWNER TO wp1_auth_reader;
ALTER FUNCTION auth.stage_google(uuid,bytea,text,bytea) OWNER TO wp1_auth_reader;
ALTER FUNCTION auth.finish_google(uuid,bytea,bytea,bytea,text,bytea) OWNER TO wp1_auth_reader;
ALTER FUNCTION auth.unlink_google(bytea,text) OWNER TO wp1_auth_reader;
REVOKE ALL ON ALL FUNCTIONS IN SCHEMA auth FROM PUBLIC;
GRANT EXECUTE ON FUNCTION auth.request_reset(text),auth.begin_google(uuid,bytea,bytea),
  auth.assertion(uuid,bytea,bytea),auth.stage_google(uuid,bytea,text,bytea) TO wp1_proof;
GRANT EXECUTE ON FUNCTION auth.resolve(bytea),auth.current_session(bytea),auth.register(text,text),
  auth.my_access(bytea),auth.bind(bytea,uuid,bytea),auth.assigned(bytea),auth.redeem(bytea,bytea),
  auth.team(bytea),auth.staff_change(bytea,uuid,text,uuid,bytea),auth.reset_password(bytea,text),
  auth.finish_google(uuid,bytea,bytea,bytea,text,bytea),auth.unlink_google(bytea,text) TO wp1_auth;
