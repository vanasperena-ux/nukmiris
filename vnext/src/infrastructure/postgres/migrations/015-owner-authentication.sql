-- 014 sessions may have been issued without password knowledge. Require a fresh login.
DELETE FROM auth.session;
ALTER ROLE wp1_auth SET lock_timeout = '3s';
ALTER ROLE wp1_auth SET idle_in_transaction_session_timeout = '10s';
ALTER ROLE wp1_auth SET statement_timeout = '10s';

-- Preserve the exact 014 scrypt format. Reject incompatible records before
-- extracting any public parameter fields. No password or verifier backfill.
ALTER TABLE auth.credential ADD CONSTRAINT local_scrypt_format CHECK (
  verifier ~ '^[$]scrypt[$]ln=17,r=8,p=1[$][A-Za-z0-9+/]{22}==[$][A-Za-z0-9+/]{43}=$'
);

-- The decoy key lives in the private backup, never in the function source.
CREATE TABLE auth.lookup_secret (
  singleton boolean PRIMARY KEY CHECK (singleton),
  key_bytes bytea NOT NULL CHECK (octet_length(key_bytes)=32)
);
INSERT INTO auth.lookup_secret VALUES (true,public.gen_random_bytes(32));
GRANT SELECT ON auth.lookup_secret TO wp1_auth_reader;
-- pgcrypto is already installed by 001. Only the NOLOGIN definer needs it.
GRANT USAGE ON SCHEMA public TO wp1_auth_reader;

CREATE OR REPLACE FUNCTION auth.lookup(email text) RETURNS text
LANGUAGE sql SECURITY DEFINER SET search_path=pg_catalog AS $$
  SELECT '$scrypt$ln=17,r=8,p=1$' || coalesce(
    (SELECT split_part(c.verifier,'$',4)
       FROM auth.identity i JOIN auth.credential c USING(account_id)
      WHERE i.issuer='local' AND i.subject=email),
    encode(substr(public.hmac(convert_to(email,'UTF8'),k.key_bytes,'sha256'),1,16),'base64')
  ) || '$'
  FROM auth.lookup_secret k WHERE k.singleton
$$;

-- Only a complete candidate derived from the submitted password can match.
-- Recheck the current credential and scope together, under the same lock
-- used by owner-password. A lookup result cannot be used as a candidate.
CREATE OR REPLACE FUNCTION auth.issue(email text, expected text, ticket bytea) RETURNS boolean
LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog AS $$
DECLARE who uuid;
BEGIN
  PERFORM pg_advisory_xact_lock(14001,1);
  SELECT i.account_id INTO who FROM auth.identity i
  JOIN auth.credential c USING(account_id) JOIN auth.account a ON a.id=i.account_id
  JOIN core.membership m ON m.account_id=i.account_id
  JOIN core.business b USING(business_id)
  WHERE i.issuer='local' AND i.subject=email AND c.verifier=expected
    AND a.enabled AND m.role='OWNER' AND b.status='ACTIVE';
  IF who IS NULL THEN RETURN false; END IF;
  DELETE FROM auth.session
    WHERE account_id=who AND (issued_at <= statement_timestamp()-interval '30 days'
                         OR last_seen <= statement_timestamp()-interval '14 days');
  INSERT INTO auth.session(digest,account_id) VALUES(ticket,who);
  RETURN true;
END $$;

-- CREATE OR REPLACE preserves the 014 function ownership and grants.
REVOKE ALL ON FUNCTION auth.lookup(text),auth.issue(text,text,bytea) FROM PUBLIC;
