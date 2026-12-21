// node ig.test.js — 비밀번호 없거나 틀리면 401, 게시 시도 안 함
import assert from 'node:assert';
import handler from './api/ig.js';
process.env.POST_KEY = 'secret';
globalThis.fetch = () => { throw new Error('Instagram을 호출하면 안 됨'); };
const call = body => new Promise(done => {
  const res = { status(c) { this.c = c; return this; }, json(j) { done([this.c, j]); } };
  handler({ method: 'POST', body }, res);
});
assert.equal((await call({}))[0], 401);
assert.equal((await call({ key: 'wrong' }))[0], 401);
delete process.env.POST_KEY;
assert.equal((await call({ key: undefined }))[0], 401);
console.log('ok');
