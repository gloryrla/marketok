// node ig.test.js — POST 401 보안 검사 + GET 반응 조회 테스트
import assert from 'node:assert';
import handler from './api/ig.js';

const call = (method, body) =>
  new Promise(done => {
    const res = {
      status(c) {
        this.c = c;
        return this;
      },
      json(j) {
        done([this.c ?? 200, j]);
      },
    };
    handler({ method, body }, res);
  });

// POST 검증 (기존 유지)
process.env.POST_KEY = 'secret';
globalThis.fetch = () => {
  throw new Error('Instagram을 호출하면 안 됨');
};
assert.equal((await call('POST', {}))[0], 401);
assert.equal((await call('POST', { key: 'wrong' }))[0], 401);
delete process.env.POST_KEY;
globalThis.fetch = async () => ({ ok: true, json: async () => ({ username: 'talkmaket' }) });
const [dryCode, dryJson] = await call('POST', { dry: true });
assert.equal(dryCode, 200);
assert.equal(dryJson.ok, true);

// GET 환경변수 누락 → 503
delete process.env.IG_TOKEN;
delete process.env.IG_USER_ID;
let [gCode, gJson] = await call('GET');
assert.equal(gCode, 503);
assert.equal(gJson.ok, false);

// GET 정상 조회 → 200 (summary + posts)
process.env.IG_TOKEN = 'tok';
process.env.IG_USER_ID = '123';
globalThis.fetch = async url => {
  const u = String(url);
  if (u.includes('fields=username')) {
    return { ok: true, json: async () => ({ username: 'dalbit_bakery', followers_count: 420, media_count: 12 }) };
  }
  if (u.includes('/media?')) {
    return {
      ok: true,
      json: async () => ({
        data: [
          { id: 'm1', caption: '소금빵 굽는 중', permalink: 'https://instagram.com/p/1', timestamp: '2026-12-20T09:00:00+0000', like_count: 24, comments_count: 3 },
        ],
      }),
    };
  }
  if (u.includes('/insights?')) {
    return {
      ok: true,
      json: async () => ({
        data: [
          { name: 'reach', values: [{ value: 310 }] },
          { name: 'saved', values: [{ value: 14 }] },
        ],
      }),
    };
  }
  return { ok: false, status: 404, json: async () => ({}) };
};

[gCode, gJson] = await call('GET');
assert.equal(gCode, 200);
assert.equal(gJson.ok, true);
assert.equal(gJson.username, 'dalbit_bakery');
assert.equal(gJson.summary.likes, 24);
assert.equal(gJson.summary.reach, 310);
assert.equal(gJson.posts.length, 1);

console.log('ok');
