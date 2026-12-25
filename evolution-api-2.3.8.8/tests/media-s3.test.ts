import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { proto } from 'baileys';

const source = readFileSync('src/api/integrations/channel/whatsapp/whatsapp.baileys.service.ts', 'utf8');
const guard = source.match(/if \(\s*(Object\.keys\(msg\.message\)\.length === 1 &&\s*Object\.prototype\.hasOwnProperty\.call\(msg\.message, 'messageContextInfo'\))\s*\)/);
assert.ok(guard);
const skips = new Function('msg', 'return ' + guard[1]);
const decode = (value: proto.IMessage) => proto.Message.decode(proto.Message.encode(proto.Message.fromObject(value)).finish());

test('protobuf media with one own field is not discarded', () => {
  for (const value of [{ imageMessage: {} }, { audioMessage: {} }, { videoMessage: {} }, { documentMessage: {} }, { stickerMessage: {} }]) {
    const message = decode(value);
    assert.equal(Object.keys(message).length, 1);
    assert.equal(skips({ message }), false);
  }
});
test('context-only protobuf is discarded', () => {
  assert.equal(skips({ message: decode({ messageContextInfo: {} }) }), true);
});
test('captioned document inner protobuf is accepted', () => {
  const message = decode({ documentWithCaptionMessage: { message: { documentMessage: { caption: 'test' } } } });
  assert.equal(skips({ message: message.documentWithCaptionMessage.message }), false);
});
test('S3 blocks do not terminate the enclosing message handler', () => {
  const blocks = [...source.matchAll(/if \(isVideo && !this\.configService\.get<S3>\('S3'\)\.SAVE_VIDEO\) \{[\s\S]*?\} catch \(error\) \{/g)];
  assert.equal(blocks.length, 2);
  for (const [block] of blocks) {
    assert.doesNotMatch(block, /\b(?:return|continue)\s*;/);
    assert.match(block, /if \(!media\) \{[\s\S]*?\} else \{/);
  }
});
