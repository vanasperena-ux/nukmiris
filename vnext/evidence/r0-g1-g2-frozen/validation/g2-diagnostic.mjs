import assert from 'node:assert/strict';
import { test } from 'node:test';
import { rc1Setup } from '../nukmiris/vnext/dist/test/support/rc1-fixture.js';

test('Observe idle, name entry and human support routing in frozen candidate', async t => {
  const setup = await rc1Setup(t);
  const idle = await setup.send('otra fecha');
  const nameFlow = await setup.choose(await setup.send('cita', 'new-date-name'), 0, 'new-date-name');
  const nameAfter = await setup.send('otra fecha', 'new-date-name');
  const human = await setup.send('humano');
  const before = await setup.app.snapshot(setup.b, setup.subject);
  const after = await setup.send('elegir fecha');
  const menu = await setup.send('menu');
  await setup.save('service', setup.service());
  const serviceBefore = await setup.send('cita', 'service-navigation');
  const serviceAfter = await setup.send('otra fecha', 'service-navigation');
  const operations = await setup.f.rows('operation');
  console.log(JSON.stringify({
    idle: setup.last(idle).outcome,
    nameBefore: setup.last(nameFlow).outcome,
    nameAfter: setup.last(nameAfter).outcome,
    human: setup.last(human).outcome,
    before: { revision: before.currentRevision, replyCount: before.replies.length, supportCount: before.supportMessages },
    after: { revision: after.currentRevision, replyCount: after.replies.length, supportCount: after.supportMessages, lastReply: setup.last(after).outcome },
    serviceBefore: setup.last(serviceBefore).outcome,
    serviceAfter: setup.last(serviceAfter).outcome,
    menuExit: setup.last(menu).outcome,
    operations: operations.length
  }));
  assert.equal(setup.last(idle).outcome, 'MENU');
  assert.equal(setup.last(nameAfter).outcome, 'NAME_REQUIRED');
  assert.equal(BigInt(after.currentRevision), BigInt(before.currentRevision) + 1n);
  assert.equal(after.replies.length, before.replies.length);
  assert.equal(after.supportMessages, before.supportMessages + 1);
  assert.equal(setup.last(after).outcome, 'HUMAN_HANDOFF');
  assert.equal(setup.last(menu).outcome, 'MENU');
  assert.equal(setup.last(serviceBefore).outcome, 'SERVICES');
  assert.notEqual(setup.last(serviceAfter).outcome, 'DATES');
  assert.equal(operations.length, 0);
});
