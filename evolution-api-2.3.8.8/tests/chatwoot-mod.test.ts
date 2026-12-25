import assert from 'node:assert/strict';
import { test } from 'node:test';
import { chatwootDeliveryStatus, echoAttributes, renderInteractive, retryUntilFound } from '../src/api/integrations/chatbot/chatwoot/utils/chatwoot-mod-helpers';
import { getMessageUpdateStatus } from '../src/utils/renderStatus';

test('missing, null, string and unknown status never become SERVER_ACK', () => {
  for (const value of [undefined, null, '2', 99]) assert.equal(getMessageUpdateStatus({ status: value as any }), undefined);
  assert.deepEqual([0,1,2,3,4,5].map(status => getMessageUpdateStatus({ status })), ['ERROR','PENDING','SERVER_ACK','DELIVERY_ACK','READ','PLAYED']);
});
test('only genuine delivery/read/failure statuses are propagated', () => {
  assert.deepEqual(['PENDING','SERVER_ACK','DELIVERY_ACK','DELIVERED','READ','PLAYED','ERROR','FAILED'].map(chatwootDeliveryStatus),
    [undefined,undefined,'delivered','delivered','read','read','failed','failed']);
});
test('external echo only for outgoing WAID copies', () => {
  assert.deepEqual(echoAttributes('outgoing','WAID:1'), { external_echo: true });
  assert.deepEqual(echoAttributes('incoming','WAID:1'), {});
  assert.deepEqual(echoAttributes('outgoing'), {});
});
test('retry handles late links and stops after bounded attempts', async () => {
  let n = 0;
  assert.equal(await retryUntilFound(async () => ++n === 3 ? 42 : 0, [0,0,0]), 42);
  assert.equal(n, 3);
  n = 0;
  assert.equal(await retryUntilFound(async () => { n++; return null; }, [0,0]), null);
  assert.equal(n, 3);
});
test('classic, template, native-flow and response text', () => {
  assert.match(renderInteractive({buttonsMessage:{contentText:'Menu',buttons:[{buttonText:{displayText:'Sim'}}]}})!, /Menu[\s\S]*Sim/);
  assert.match(renderInteractive({templateMessage:{hydratedTemplate:{hydratedContentText:'Oferta',hydratedButtons:[{urlButton:{displayText:'Abrir'}}]}}})!, /Oferta[\s\S]*Abrir/);
  assert.equal(renderInteractive({buttonsResponseMessage:{selectedButtonId:'id'}}), 'id');
  assert.equal(renderInteractive({templateButtonReplyMessage:{selectedDisplayText:'Sim'}}), 'Sim');
  assert.equal(renderInteractive({interactiveResponseMessage:{nativeFlowResponseMessage:{paramsJson:'{"id":"x"}'}}}), 'x');
  assert.equal(renderInteractive({interactiveResponseMessage:{nativeFlowResponseMessage:{paramsJson:'bad',name:'fallback'}}}), 'fallback');
});
test('malformed buttons, PIX, carousel and wrapper do not lose content', () => {
  const node = {body:{text:'Pagar'},nativeFlowMessage:{buttons:[
    {name:'payment_info',buttonParamsJson:'{"payment_settings":[{"type":"pix_static_code","pix_static_code":{"key_type":"PHONE","key":"+5511999999999","merchant_name":"Loja"}}]}'},
    {name:'quick_reply',buttonParamsJson:'null'}, {name:'cta_url',buttonParamsJson:'bad'}
  ]}, carouselMessage:{cards:[{body:{text:'Card 1'}}]}};
  const rendered = renderInteractive({viewOnceMessageV2:{message:{interactiveMessage:node}}})!;
  for (const part of ['Loja','Chave PIX: 11999999999','Telefone','Pagar','quick_reply','cta_url','Card 1']) assert.ok(rendered.includes(part));
  assert.equal(renderInteractive({imageMessage:{caption:'x'}}), undefined);
});
