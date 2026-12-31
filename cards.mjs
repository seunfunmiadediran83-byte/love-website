// Stores and returns shared celebrations. Needs an Upstash Redis database (see README).
import { randomBytes } from 'node:crypto';

const URL_ = process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL;
const TOKEN = process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN;

async function redis(...command) {
  const r = await fetch(URL_, {
    method: 'POST',
    headers: { Authorization: `Bearer ${TOKEN}`, 'Content-Type': 'application/json' },
    body: JSON.stringify(command),
  });
  const data = await r.json();
  if (!r.ok || data.error) throw new Error(data.error || `Redis ${r.status}`);
  return data.result;
}

const text = (v, max) => String(v ?? '').slice(0, max);
const int = (v, n) => Math.abs(parseInt(v, 10) || 0) % n;

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  if (!URL_ || !TOKEN) return res.status(503).json({ error: 'not_configured' });
  try {
    if (req.method === 'GET') {
      const id = String(req.query.id || '');
      if (!/^[a-f0-9]{20}$/.test(id)) return res.status(400).json({ error: 'bad_id' });
      const card = await redis('GET', `card:${id}`);
      return card ? res.status(200).json(JSON.parse(card)) : res.status(404).json({ error: 'not_found' });
    }
    if (req.method === 'POST') {
      // 30 new links per visitor per hour, to limit abuse
      const ip = String(req.headers['x-forwarded-for'] || 'unknown').split(',')[0].trim();
      const key = `rate:${ip}`;
      const count = await redis('INCR', key);
      if (count === 1) await redis('EXPIRE', key, 3600);
      if (count > 30) return res.status(429).json({ error: 'too_many' });

      const b = req.body || {};
      const l = b.look || {};
      const card = {
        title: text(b.title, 20), name: text(b.name, 30), from: text(b.from, 30),
        msg: text(b.msg, 1500), award: text(b.award, 50), rel: text(b.rel, 20),
        gift: int(b.gift, 3), sealed: !!b.sealed,
        look: { g: int(l.g, 2), o: int(l.o, 4), h: int(l.h, 4), c: int(l.c, 6), m: text(l.m, 12) },
      };
      if (!card.name || !card.msg) return res.status(400).json({ error: 'missing_fields' });
      const id = randomBytes(10).toString('hex');
      await redis('SET', `card:${id}`, JSON.stringify(card));
      return res.status(201).json({ id });
    }
    res.setHeader('Allow', 'GET, POST');
    return res.status(405).json({ error: 'method_not_allowed' });
  } catch (e) {
    console.error(e);
    return res.status(500).json({ error: 'server_error' });
  }
}
