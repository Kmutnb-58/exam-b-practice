// แอดมินออกลิงก์ตั้งรหัสผ่านใหม่ให้สมาชิก (ส่งต่อทาง LINE)
// คืนค่าเป็น token แบบใช้ครั้งเดียว แอดมินไม่เห็นและไม่ได้ตั้งรหัสผ่านแทนสมาชิก
// ตรวจ JWT และสิทธิ์แอดมินเองด้านล่าง จึง deploy แบบ verify_jwt = false ได้
import { createClient } from 'npm:@supabase/supabase-js@2';

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};
const json = (status: number, body: unknown) =>
  new Response(JSON.stringify(body), { status, headers: { ...CORS, 'Content-Type': 'application/json', 'Cache-Control': 'no-store' } });

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS });
  if (req.method !== 'POST') return json(405, { error: 'ใช้ POST เท่านั้น' });

  const db = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  const jwt = (req.headers.get('Authorization') || '').replace(/^Bearer\s+/i, '');
  const { data: who } = jwt ? await db.auth.getUser(jwt) : { data: { user: null } };
  if (!who?.user) return json(401, { error: 'กรุณาเข้าสู่ระบบใหม่' });

  const { user_id } = await req.json().catch(() => ({}));
  if (typeof user_id !== 'string' || !/^[0-9a-f-]{36}$/i.test(user_id)) return json(400, { error: 'ไม่พบสมาชิก' });

  const { data: rows, error } = await db.from('profiles').select('id,is_admin,admin_until,is_owner').in('id', [who.user.id, user_id]);
  if (error) return json(500, { error: 'ตรวจสิทธิ์ไม่สำเร็จ ลองใหม่อีกครั้ง' });
  const me = rows.find((r) => r.id === who.user.id);
  const target = rows.find((r) => r.id === user_id);

  const active = me?.is_admin && (!me.admin_until || new Date(me.admin_until) > new Date());
  if (!active) return json(403, { error: 'เฉพาะแอดมินเท่านั้น' });
  if (!target) return json(404, { error: 'ไม่พบสมาชิก' });
  // กันแอดมินทั่วไปยึดบัญชีเจ้าของระบบหรือแอดมินคนอื่น
  if (target.is_owner) return json(403, { error: 'บัญชีเจ้าของระบบต้องรีเซ็ตทางอีเมลเท่านั้น' });
  if (target.is_admin && !me.is_owner) return json(403, { error: 'เฉพาะเจ้าของระบบเท่านั้นที่ออกลิงก์ให้แอดมินได้' });

  // ใช้อีเมลจากระบบล็อกอิน ไม่ใช้จาก profiles ซึ่งแอดมินแก้ได้
  const { data: u } = await db.auth.admin.getUserById(user_id);
  if (!u?.user?.email) return json(404, { error: 'ไม่พบสมาชิก' });
  const { data: link, error: e2 } = await db.auth.admin.generateLink({ type: 'recovery', email: u.user.email });
  if (e2 || !link?.properties?.hashed_token) return json(500, { error: 'สร้างลิงก์ไม่สำเร็จ ลองใหม่อีกครั้ง' });

  console.log(`reset link: by=${who.user.id} for=${user_id}`);
  return json(200, { token: link.properties.hashed_token, email: u.user.email });
});
