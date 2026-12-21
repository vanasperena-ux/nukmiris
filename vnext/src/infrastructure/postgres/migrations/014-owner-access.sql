-- Applied only to a verified R0 interactive database under the stopped writer lock.
CREATE TABLE core.schema_migration (
  name text PRIMARY KEY, sha256 text NOT NULL CHECK (sha256 ~ '^[0-9a-f]{64}$'),
  applied_at timestamptz NOT NULL DEFAULT transaction_timestamp()
);

CREATE ROLE wp1_auth LOGIN NOINHERIT;
CREATE ROLE wp1_auth_reader NOLOGIN BYPASSRLS;
CREATE SCHEMA auth;
REVOKE ALL ON SCHEMA auth FROM PUBLIC;
GRANT USAGE ON SCHEMA auth TO wp1_auth,wp1_auth_reader;
GRANT USAGE ON SCHEMA core TO wp1_auth_reader;

CREATE TABLE auth.account (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(), enabled boolean NOT NULL DEFAULT true
);
CREATE TABLE auth.identity (
  issuer text NOT NULL, subject text NOT NULL, account_id uuid NOT NULL REFERENCES auth.account,
  PRIMARY KEY(issuer,subject), UNIQUE(account_id,issuer)
);
CREATE TABLE auth.credential (
  account_id uuid PRIMARY KEY REFERENCES auth.account, verifier text NOT NULL
);
CREATE TABLE auth.session (
  digest bytea PRIMARY KEY CHECK(octet_length(digest)=32),
  account_id uuid NOT NULL REFERENCES auth.account,
  issued_at timestamptz NOT NULL DEFAULT statement_timestamp(),
  last_seen timestamptz NOT NULL DEFAULT statement_timestamp()
);
CREATE TABLE core.membership (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  business_id text NOT NULL REFERENCES core.business,
  account_id uuid NOT NULL REFERENCES auth.account,
  employee_id uuid, role text NOT NULL CHECK(role='OWNER'),
  UNIQUE(business_id,account_id), UNIQUE(business_id,employee_id),
  FOREIGN KEY(business_id,employee_id) REFERENCES core.employee(business_id,id)
);
CREATE UNIQUE INDEX owner_business ON core.membership(business_id) WHERE role='OWNER';
CREATE UNIQUE INDEX owner_account ON core.membership(account_id) WHERE role='OWNER';
ALTER TABLE core.membership ENABLE ROW LEVEL SECURITY;
ALTER TABLE core.membership FORCE ROW LEVEL SECURITY;
CREATE POLICY scoped ON core.membership USING(core.scope_allowed(business_id))
  WITH CHECK(core.scope_allowed(business_id));

-- No owner transfer or demotion in alpha. Administrative session revocation remains possible.
CREATE FUNCTION auth.keep_owner() RETURNS trigger LANGUAGE plpgsql SET search_path=pg_catalog AS $$
BEGIN
  RAISE EXCEPTION 'owner_membership_protected';
END $$;
CREATE TRIGGER keep_owner BEFORE DELETE OR UPDATE OF account_id,business_id,role
  ON core.membership FOR EACH ROW EXECUTE FUNCTION auth.keep_owner();

-- The non-login definer may only resolve owner scope and manage sessions.
GRANT SELECT ON auth.identity,auth.account,auth.credential,core.membership TO wp1_auth_reader;
GRANT SELECT(business_id,status) ON core.business TO wp1_auth_reader;
GRANT SELECT,INSERT,DELETE,UPDATE(last_seen) ON auth.session TO wp1_auth_reader;

CREATE FUNCTION auth.lookup(email text) RETURNS text
LANGUAGE sql SECURITY DEFINER SET search_path=pg_catalog AS $$
  SELECT c.verifier FROM auth.identity i JOIN auth.credential c USING(account_id)
  WHERE i.issuer='local' AND i.subject=email
$$;

CREATE FUNCTION auth.issue(email text, expected text, ticket bytea) RETURNS boolean
LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog AS $$
DECLARE who uuid;
BEGIN
  SELECT i.account_id INTO who FROM auth.identity i
  JOIN auth.credential c USING(account_id) JOIN auth.account a ON a.id=i.account_id
  JOIN core.membership m ON m.account_id=i.account_id
  JOIN core.business b USING(business_id)
  WHERE i.issuer='local' AND i.subject=email AND c.verifier=expected
    AND a.enabled AND m.role='OWNER' AND b.status='ACTIVE';
  IF who IS NULL THEN RETURN false; END IF;
  INSERT INTO auth.session(digest,account_id) VALUES(ticket,who);
  RETURN true;
END $$;

CREATE FUNCTION auth.resolve(ticket bytea)
RETURNS TABLE(account uuid,membership uuid,business text,role text)
LANGUAGE sql SECURITY DEFINER SET search_path=pg_catalog AS $$
  UPDATE auth.session s SET last_seen=statement_timestamp()
  FROM auth.account a JOIN core.membership m ON m.account_id=a.id
  JOIN core.business b ON b.business_id=m.business_id
  WHERE s.digest=ticket AND s.account_id=a.id AND a.enabled
    AND m.role='OWNER' AND b.status='ACTIVE'
    AND s.issued_at > statement_timestamp()-interval '30 days'
    AND s.last_seen > statement_timestamp()-interval '14 days'
  RETURNING a.id,m.id,m.business_id,m.role
$$;

CREATE FUNCTION auth.revoke(ticket bytea) RETURNS void
LANGUAGE sql SECURITY DEFINER SET search_path=pg_catalog AS $$
  DELETE FROM auth.session WHERE digest=ticket
$$;
ALTER FUNCTION auth.lookup(text) OWNER TO wp1_auth_reader;
ALTER FUNCTION auth.issue(text,text,bytea) OWNER TO wp1_auth_reader;
ALTER FUNCTION auth.resolve(bytea) OWNER TO wp1_auth_reader;
ALTER FUNCTION auth.revoke(bytea) OWNER TO wp1_auth_reader;
REVOKE ALL ON ALL FUNCTIONS IN SCHEMA auth FROM PUBLIC;
GRANT EXECUTE ON FUNCTION auth.lookup(text),auth.issue(text,text,bytea),
  auth.resolve(bytea),auth.revoke(bytea) TO wp1_auth;
