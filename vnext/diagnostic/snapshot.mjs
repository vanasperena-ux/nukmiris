// Observation AFTER a known HELD only. No call to enter_submission or any mutator.
// Existing reducer grants and RLS only. A later view cannot explain a past SQL
// predicate with certainty. No envelope or identifier leaves PostgreSQL.
const query = `
WITH sample AS MATERIALIZED (SELECT core.local_now($1) AS t)
SELECT a.state, a.owner_id=$3 AS owner_ok, a.arm_seal IS NOT NULL AS sealed,
 b.dispatch_enabled AND b.status='ACTIVE' AS active,
 b.revision=(e->>'businessRevision')::bigint AND b.recovery_epoch=(e->>'recoveryEpoch')::bigint AS business_ok,
 ch.verified AND ch.revision=(e->>'channelRevision')::bigint AND ch.waba=e->>'waba'
   AND ch.number_id=e->>'numberId' AS channel_ok,
 cal.revision=(e->>'calendarRevision')::bigint AND cal.grant_id=e->>'grantId' AS calendar_ok,
 coalesce(ctx.mode='HUMAN',false) AS human,
 coalesce(ctx.revision::text,'0')=e->>'conversationRevision' AS context_ok,
 CASE WHEN i.id IS NOT NULL THEN core.head_ready($1,i.conversation_id,i.sequence) END AS ready,
 EXISTS (SELECT 1 FROM core.attempt prev JOIN core.operation oldop
   ON oldop.business_id=prev.business_id AND oldop.id=prev.operation_id
   JOIN core.input older ON older.business_id=prev.business_id AND older.id=oldop.input_id
   WHERE prev.business_id=$1 AND older.conversation_id=i.conversation_id
     AND older.sequence<i.sequence AND prev.state='ABANDONED') AS predecessor_abandoned,
 CASE WHEN a.output_id IS NULL THEN ap.revision=op.expected_revision ELSE ap.schedule_revision=o.schedule_revision END AS revision_ok,
 CASE WHEN a.output_id IS NULL THEN EXISTS (SELECT 1 FROM core.mutation_guard g WHERE g.business_id=$1
   AND g.appointment_id=ap.id AND g.operation_id=op.id) END AS guarded,
 round(1000*extract(epoch FROM t))::float8 AS sampled,
 round(1000*extract(epoch FROM t-(e->>'dueAt')::timestamptz))::float8 AS since_due,
 round(1000*extract(epoch FROM (e->>'deadlineAt')::timestamptz-t))::float8 AS until_deadline,
 round(1000*extract(epoch FROM (e->>'windowEnd')::timestamptz-t))::float8 AS until_window,
 round(1000*extract(epoch FROM ap.start_at-t))::float8 AS until_start
FROM core.attempt a CROSS JOIN sample CROSS JOIN LATERAL (SELECT a.envelope AS e) env
JOIN core.business b ON b.business_id=a.business_id
LEFT JOIN core.channel ch ON ch.business_id=$1 AND ch.id=(e->>'channelId')::uuid
LEFT JOIN core.calendar cal ON cal.business_id=$1 AND cal.id=(e->>'calendarId')::uuid
LEFT JOIN core.conversation_context ctx ON ctx.business_id=$1 AND ctx.conversation_id=(e->>'conversationId')::uuid
LEFT JOIN core.output_intent o ON o.business_id=$1 AND o.id=a.output_id
LEFT JOIN core.operation op ON op.business_id=$1 AND op.id=coalesce(a.operation_id,o.parent_operation_id)
LEFT JOIN core.input i ON i.business_id=$1 AND i.id=op.input_id
LEFT JOIN core.appointment ap ON ap.business_id=$1 AND ap.id=op.appointment_id
WHERE a.business_id=$1 AND a.id=$2`;

const flags = ['owner_ok','sealed','active','business_ok','channel_ok','calendar_ok','human',
  'context_ok','ready','predecessor_abandoned','revision_ok','guarded'];
const states = ['PREPARED','ARMED','SUBMISSION_ENTERED','UNKNOWN','VERIFIED_APPLIED','ABANDONED'];
const ms = value => Number.isSafeInteger(value) ? value : null;

export async function snapshot(reducer,{businessId,attemptId,ownerId},caller) {
  if (businessId !== 'synthetic-a') return null;
  const db = await reducer.pool.connect();
  try {
    await db.query('BEGIN READ ONLY');
    await db.query("SELECT set_config('wp1.business_id',$1,true)",[businessId]);
    const before = Date.now();
    const {rows:[row]} = await db.query(query,[businessId,attemptId,ownerId]);
    const after = Date.now();
    if (!row) return {found:false};
    const out = {found:true,state:states.includes(row.state) ? row.state : null};
    for (const name of flags) out[name] = typeof row[name]==='boolean' ? row[name] : null;
    for (const name of ['since_due','until_deadline','until_window','until_start']) out[name]=ms(row[name]);
    if (Number.isSafeInteger(row.sampled)) {
      out.dbMinusCaller = ms(row.sampled-Date.parse(caller));
      out.dbMinusHostMin = ms(row.sampled-after);
      out.dbMinusHostMax = ms(row.sampled-before);
    }
    return out;
  } finally {
    try { await db.query('ROLLBACK'); } finally { db.release(true); }
  }
}
