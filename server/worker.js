// Accounts and encrypted backups. The app encrypts backups before upload; the server never sees message text.
const json = (data, status = 200) => new Response(JSON.stringify(data), {status, headers: {
  'content-type': 'application/json; charset=utf-8', 'access-control-allow-origin': '*',
  'access-control-allow-headers': 'authorization, content-type', 'access-control-allow-methods': 'GET,POST,PUT,DELETE,OPTIONS'}});
const hex = b => [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join('');
const random = n => hex(crypto.getRandomValues(new Uint8Array(n)));
const sha = async s => hex(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)));
async function pbkdf2(password, salt) {
  const k = await crypto.subtle.importKey('raw', new TextEncoder().encode(password), 'PBKDF2', false, ['deriveBits']);
  return hex(await crypto.subtle.deriveBits({name: 'PBKDF2', hash: 'SHA-256', salt: new TextEncoder().encode(salt), iterations: 100000}, k, 256));
}
async function limited(db, key, max) {
  const hour = Math.floor(Date.now() / 3600000);
  const row = await db.prepare('INSERT INTO hits(k,hour,n) VALUES(?,?,1) ON CONFLICT(k,hour) DO UPDATE SET n=n+1 RETURNING n').bind(key, hour).first();
  if (row.n === 1) await db.prepare('DELETE FROM hits WHERE hour < ?').bind(hour - 1).run();
  return row.n > max;
}
async function session(db, userId) {
  const token = random(32);
  await db.prepare('INSERT INTO sessions(hash,user_id,expires) VALUES(?,?,?)').bind(await sha(token), userId, Date.now() + 90 * 864e5).run();
  return token;
}
const MAX = 8_000_000, PART = 500_000;
export default {
  async fetch(req, env) {
    if (req.method === 'OPTIONS') return json({});
    const db = env.DB, path = new URL(req.url).pathname, ip = req.headers.get('cf-connecting-ip') || '-';
    try {
      if (path === '/' ) return json({ok: true});
      if (req.method === 'POST' && (path === '/register' || path === '/login')) {
        if (await limited(db, path + ip, path === '/login' ? 20 : 5)) return json({error: 'محاولات كثيرة، جرب بعد ساعة'}, 429);
        const b = await req.json();
        const email = String(b.email || '').trim().toLowerCase(), password = String(b.password || '');
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 120) return json({error: 'البريد غير صحيح'}, 400);
        if (password.length < 8 || password.length > 100) return json({error: 'كلمة المرور 8 خانات على الأقل'}, 400);
        const user = await db.prepare('SELECT * FROM users WHERE email=?').bind(email).first();
        if (path === '/register') {
          if (user) return json({error: 'البريد مسجل من قبل'}, 409);
          const salt = random(16), name = String(b.name || '').slice(0, 60);
          const r = await db.prepare('INSERT INTO users(email,name,salt,pass,created) VALUES(?,?,?,?,?)').bind(email, name, salt, await pbkdf2(password, salt), Date.now()).run();
          return json({token: await session(db, r.meta.last_row_id), name, email});
        }
        if (await limited(db, 'acct' + email, 10)) return json({error: 'محاولات كثيرة، جرب بعد ساعة'}, 429);
        if (!user || await pbkdf2(password, user.salt) !== user.pass) return json({error: 'البريد أو كلمة المرور خطأ'}, 401);
        return json({token: await session(db, user.id), name: user.name, email});
      }
      const token = (req.headers.get('authorization') || '').replace(/^Bearer /, '');
      const s = token && await db.prepare('SELECT user_id FROM sessions WHERE hash=? AND expires>?').bind(await sha(token), Date.now()).first();
      if (!s) return json({error: 'سجل دخولك من جديد'}, 401);
      const uid = s.user_id;
      if (req.method === 'POST' && path === '/logout') {
        await db.prepare('DELETE FROM sessions WHERE hash=?').bind(await sha(token)).run();
        return json({ok: true});
      }
      if (req.method === 'DELETE' && path === '/account') {
        await db.batch(['DELETE FROM parts WHERE backup_id IN (SELECT id FROM backups WHERE user_id=?)', 'DELETE FROM backups WHERE user_id=?',
          'DELETE FROM sessions WHERE user_id=?', 'DELETE FROM users WHERE id=?'].map(q => db.prepare(q).bind(uid)));
        return json({ok: true});
      }
      if (path === '/backups' && req.method === 'GET') {
        const r = await db.prepare('SELECT id,created,count,size FROM backups WHERE user_id=? ORDER BY id DESC').bind(uid).all();
        return json({backups: r.results});
      }
      if (path === '/backups' && req.method === 'POST') {
        if (await limited(db, 'bk' + uid, 20)) return json({error: 'محاولات كثيرة، جرب بعد ساعة'}, 429);
        if (Number(req.headers.get('content-length') || 0) > MAX + 1000) return json({error: 'النسخة أكبر من الحد'}, 413);
        const b = await req.json(), data = String(b.data || '');
        if (!data || data.length > MAX) return json({error: 'النسخة أكبر من الحد'}, 413);
        const r = await db.prepare('INSERT INTO backups(user_id,created,count,size) VALUES(?,?,?,?)').bind(uid, Date.now(), Number(b.count) || 0, data.length).run();
        const id = r.meta.last_row_id, parts = [];
        for (let i = 0; i * PART < data.length; i++) parts.push(db.prepare('INSERT INTO parts(backup_id,seq,data) VALUES(?,?,?)').bind(id, i, data.slice(i * PART, (i + 1) * PART)));
        await db.batch(parts);
        const old = 'SELECT id FROM backups WHERE user_id=?1 ORDER BY id DESC LIMIT -1 OFFSET 3';
        await db.batch([db.prepare('DELETE FROM parts WHERE backup_id IN (' + old + ')').bind(uid), db.prepare('DELETE FROM backups WHERE id IN (' + old + ')').bind(uid)]);
        return json({id});
      }
      const m = path.match(/^\/backups\/(\d+)$/);
      if (m && req.method === 'GET') {
        const own = await db.prepare('SELECT id FROM backups WHERE id=? AND user_id=?').bind(+m[1], uid).first();
        if (!own) return json({error: 'غير موجودة'}, 404);
        const r = await db.prepare('SELECT data FROM parts WHERE backup_id=? ORDER BY seq').bind(own.id).all();
        return json({data: r.results.map(x => x.data).join('')});
      }
      return json({error: 'غير موجود'}, 404);
    } catch (e) {
      console.log(e.stack);
      return json({error: 'خطأ في السيرفر'}, 500);
    }
  }
};
