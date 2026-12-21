// 인스타그램 게시 (Facebook/통합 로그인 시스템 사용자 토큰 EAA..., graph.facebook.com)
// env: IG_TOKEN, IG_USER_ID, POST_KEY, BLOB_READ_WRITE_TOKEN
import { put } from '@vercel/blob';

const G = 'https://graph.facebook.com/v27.0';

async function ig(path, params) {
  const r = await fetch(`${G}/${path}`, {
    method: params ? 'POST' : 'GET',
    headers: { Authorization: `Bearer ${process.env.IG_TOKEN}` },
    body: params ? new URLSearchParams(params) : undefined,
  });
  const j = await r.json();
  if (!r.ok || j.error) throw new Error(j.error?.message || `Instagram ${r.status}`);
  return j;
}

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'POST만 돼요' });
  const { key, caption = '', image, dry } = req.body || {};
  if (!process.env.POST_KEY || key !== process.env.POST_KEY) return res.status(401).json({ error: '게시 비밀번호가 틀렸어요' });
  try {
    const uid = process.env.IG_USER_ID;
    const me = await ig(`${uid}?fields=username`);
    if (dry) return res.json({ ok: true, username: me.username });
    if (!/^data:image\/jpeg;base64,/.test(image || '')) return res.status(400).json({ error: '사진(JPEG)이 필요해요' });
    if (caption.length > 2200) return res.status(400).json({ error: '문구는 2200자까지예요' });
    const blob = await put(`ig/${Date.now()}.jpg`, Buffer.from(image.split(',')[1], 'base64'), { access: 'public', contentType: 'image/jpeg' });
    const { id: creation_id } = await ig(`${uid}/media`, { image_url: blob.url, caption });
    const { id } = await ig(`${uid}/media_publish`, { creation_id });
    const { permalink } = await ig(`${id}?fields=permalink`).catch(() => ({}));
    res.json({ ok: true, id, permalink, username: me.username });
  } catch (e) {
    res.status(502).json({ error: e.message });
  }
}
