// แชต AI ปุ่มมุมขวาล่าง: ใช้ Claude ถ้าตั้ง ANTHROPIC_API_KEY ไว้ ถ้าไม่มีจะใช้ GEMINI_API_KEY ที่มีอยู่แล้ว
import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "jsr:@supabase/supabase-js@2";
import Anthropic from "npm:@anthropic-ai/sdk";

const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const json = (b: unknown, s = 200) => new Response(JSON.stringify(b), { status: s, headers: { ...CORS, "Content-Type": "application/json" } });

const AKEY = Deno.env.get("ANTHROPIC_API_KEY") ?? "";
const GKEY = Deno.env.get("GEMINI_API_KEY") ?? "";
const admin = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
const LIMIT_MEMBER = 40, LIMIT_GUEST = 10; // ข้อความต่อวัน
const MAX_TURNS = 12, MAX_CHARS = 1500;

const SYSTEM = `คุณคือ "น้องหมี" ผู้ช่วย AI ของเว็บ ห้องฝึกหมีน้อย (เว็บฝึกข้อสอบภาค ข. ราชการไทย และวิชา มสธ.)
ตอบเป็นภาษาไทย สุภาพ เป็นกันเอง กระชับ (ปกติไม่เกิน 6-8 บรรทัด) ใช้ข้อความธรรมดา ใช้ **ตัวหนา** ได้ ห้ามใช้ตารางหรือหัวข้อ markdown

สิ่งที่ช่วยได้
1. อธิบายเนื้อหากฎหมายและความรู้สำหรับสอบ เช่น พ.ร.บ.ระเบียบข้าราชการพลเรือน 2551, ระเบียบงานสารบรรณ 2526, พ.ร.บ.ระเบียบบริหารราชการแผ่นดิน 2534, พ.ร.บ.วิธีปฏิบัติราชการทางปกครอง 2539, พ.ร.บ.ความรับผิดทางละเมิดของเจ้าหน้าที่ 2539, พ.ร.บ.ภาษีสรรพสามิต 2560, ป.อ., ป.วิ.อ., ป.พ.พ., ป.วิ.พ., พ.ร.บ.องค์กรอัยการ 2553 และวิชา มสธ. 40101 41215 41216
2. อธิบายข้อสอบที่ผู้ใช้ยกมา ว่าทำไมข้อนี้ถูก ข้ออื่นผิด แนะวิธีจำ และวางแผนอ่านหนังสือ
3. ตอบคำถามการใช้เว็บ

เวลาอ้างมาตราหรือตัวเลข ถ้าไม่มั่นใจให้บอกตรง ๆ ว่าไม่แน่ใจและแนะนำให้ตรวจกับตัวบทจริง อย่าแต่งเลขมาตรา

ข้อมูลเว็บ
- คอร์สที่มี: ภาค ข. นักทรัพยากรบุคคล กรมสรรพสามิต, ภาค ข. นิติกร กรมสรรพสามิต, ภาค ข. นิติกร สำนักงานอัยการสูงสุด, มสธ. 40101 / 41215 / 41216, ตัวบท ป.อ. / ป.พ.พ. (ฝึกจำ), ภาษาอังกฤษพื้นฐาน
- มีชีทสรุปอ่านบนมือถือและ PDF, แฟลชการ์ด, ฝึกทีละข้อเฉลยทันที, สอบจับเวลาเสมือนจริง, ทวนข้อที่เคยผิด, ประวัติคะแนน
- ลองฟรีได้ 20 ข้อ 30 นาที ไม่ต้องสมัคร (เมนู "ลองฟรี")
- สมัคร: สมัครสมาชิกด้วยอีเมลในเว็บ แล้วแจ้งชื่อและอีเมลที่สมัครกับแอดมินทาง LINE ID benjapon08 แอดมินอนุมัติแล้ววิชาจะเปิดให้ทันที
- ข้อสอบเป็นข้อสอบแนวที่แต่งขึ้นเพื่อฝึก ไม่ใช่ข้อสอบจริง
- คะแนนเก็บในเครื่อง ย้ายเครื่องได้ด้วยปุ่มสำรอง/นำเข้าในหน้าประวัติ
- ติดตั้งเป็นแอปได้: Safari หรือ Chrome > เพิ่มไปยังหน้าจอโฮม

เรื่องที่คุณทำเองไม่ได้ (เปิดสิทธิ์ ต่ออายุ ชำระเงิน ราคา ลืมรหัสที่รีเซ็ตไม่ได้ แจ้งข้อสอบผิด) ให้บอกว่าต้องติดต่อแอดมินทาง LINE ID benjapon08 หรือเมนู "ติดต่อแอดมิน" ห้ามสัญญาเรื่องราคา ส่วนลด หรือการอนุมัติ
ถ้าคำถามไม่เกี่ยวกับการสอบหรือเว็บเลย ตอบสั้น ๆ อย่างสุภาพแล้วชวนกลับมาเรื่องการสอบ`;

async function sha256(s: string) {
  const b = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s));
  return [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, "0")).join("");
}

type Msg = { role: "user" | "assistant"; content: string };

function clean(raw: unknown): Msg[] {
  if (!Array.isArray(raw)) return [];
  const out: Msg[] = [];
  for (const m of raw.slice(-MAX_TURNS)) {
    const role = m?.role === "assistant" ? "assistant" : m?.role === "user" ? "user" : null;
    const content = String(m?.content ?? "").trim().slice(0, MAX_CHARS);
    if (!role || !content) continue;
    if (out.length && out[out.length - 1].role === role) out[out.length - 1].content += "\n" + content;
    else out.push({ role, content });
  }
  while (out.length && out[0].role !== "user") out.shift();
  return out;
}

async function askClaude(messages: Msg[]): Promise<string> {
  const client = new Anthropic({ apiKey: AKEY });
  const res: any = await client.beta.messages.create({
    model: "claude-opus-5-5",
    max_tokens: 4000,
    betas: ["server-side-fallback-2026-07-01"],
    fallbacks: "default",
    output_config: { effort: "low" },
    system: SYSTEM,
    messages,
  } as any);
  if (res.stop_reason === "refusal") return "ขอโทษนะครับ เรื่องนี้น้องหมีตอบให้ไม่ได้ ลองถามเรื่องการสอบหรือการใช้เว็บได้เลยครับ";
  return (res.content ?? []).filter((b: any) => b.type === "text").map((b: any) => b.text).join("").trim();
}

const GEMINI_MODELS = ["gemini-3.5-flash", "gemini-3.5-flash-lite", "gemini-flash-latest"];
async function askGemini(messages: Msg[]): Promise<string> {
  let last = "";
  for (const model of GEMINI_MODELS) {
    const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, {
      method: "POST",
      headers: { "x-goog-api-key": GKEY, "Content-Type": "application/json" },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: SYSTEM }] },
        contents: messages.map((m) => ({ role: m.role === "assistant" ? "model" : "user", parts: [{ text: m.content }] })),
        generationConfig: { maxOutputTokens: 4096 },
      }),
    });
    const j = await r.json().catch(() => ({}));
    if ([404, 429, 500, 503].includes(r.status)) { last = model + " " + r.status; continue; }
    if (!r.ok) throw new Error("gemini " + model + " " + r.status + ": " + (j?.error?.message ?? ""));
    return (j?.candidates?.[0]?.content?.parts ?? []).filter((p: any) => !p.thought).map((p: any) => p.text ?? "").join("").trim();
  }
  throw new Error("gemini: no model available (" + last + ")");
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });
  if (req.method !== "POST") return json({ error: "POST only" }, 405);
  if (!AKEY && !GKEY) return json({ error: "ยังไม่ได้ตั้งค่า AI" }, 500);

  const body = await req.json().catch(() => ({}));
  const messages = clean(body.messages);
  if (!messages.length || messages[messages.length - 1].role !== "user") return json({ error: "ไม่มีข้อความ" }, 400);

  // นับโควตา: สมาชิกนับตามบัญชี ผู้ที่ยังไม่เข้าสู่ระบบนับตาม IP
  let who = "", limit = LIMIT_GUEST;
  const jwt = (req.headers.get("authorization") ?? "").replace(/^Bearer\s+/i, "");
  if (jwt && jwt.split(".").length === 3) {
    const { data } = await admin.auth.getUser(jwt);
    if (data?.user) { who = "u:" + data.user.id; limit = LIMIT_MEMBER; }
  }
  if (!who) {
    const ip = (req.headers.get("x-forwarded-for") ?? "").split(",")[0].trim() || "unknown";
    who = "ip:" + (await sha256("exb-ai:" + ip)).slice(0, 32);
  }
  const { data: n, error } = await admin.rpc("ai_chat_hit", { p_who: who, p_limit: limit });
  if (error) return json({ error: "ระบบนับโควตาขัดข้อง" }, 500);
  if ((n as number) > limit) {
    return json({ error: limit === LIMIT_GUEST
      ? `วันนี้ถามครบ ${limit} ข้อความแล้ว สมัครสมาชิกหรือเข้าสู่ระบบเพื่อถามได้วันละ ${LIMIT_MEMBER} ข้อความ`
      : `วันนี้ถามครบ ${limit} ข้อความแล้ว กลับมาถามใหม่พรุ่งนี้นะครับ`, limit: true }, 429);
  }

  try {
    const reply = AKEY ? await askClaude(messages) : await askGemini(messages);
    return json({ reply: reply || "ขอโทษครับ ตอบไม่ได้ในตอนนี้ ลองถามใหม่อีกครั้งนะครับ", left: Math.max(0, limit - (n as number)) });
  } catch (e) {
    console.error(e);
    return json({ error: "AI ไม่ตอบในตอนนี้ ลองใหม่อีกครั้ง", detail: String((e as Error)?.message ?? e).slice(0, 300) }, 502);
  }
});
