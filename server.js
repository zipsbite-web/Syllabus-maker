import express from "express";
import multer from "multer";
import dotenv from "dotenv";
import path from "path";
import { fileURLToPath } from "url";

dotenv.config();
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const app = express();
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 8 * 1024 * 1024, files: 12 },
  fileFilter: (_req, file, cb) => {
    if (!file.mimetype.startsWith("image/")) return cb(new Error("صرف تصویر والی فائلیں اپ لوڈ کریں۔"));
    cb(null, true);
  }
});

app.use(express.static(path.join(__dirname, "public")));
app.use(express.json({ limit: "1mb" }));

app.get("/api/status", (_req, res) => {
  res.json({ ready: Boolean(process.env.OPENAI_API_KEY), model: process.env.AI_MODEL || "gpt-6.3-astra" });
});

app.post("/api/generate", upload.array("pages", 12), async (req, res) => {
  try {
    if (!process.env.OPENAI_API_KEY) {
      return res.status(503).json({ error: "AI کنکشن ابھی سیٹ نہیں۔ .env فائل میں OPENAI_API_KEY درج کریں۔" });
    }
    if (!req.files?.length) return res.status(400).json({ error: "کم از کم ایک صفحے کی تصویر اپ لوڈ کریں۔" });

    const { school = "Pine Hills School", subject = "", gradeA = "", gradeB = "",
      month = "", chapter = "", daysPerWeek = "5", notes = "" } = req.body;

    const instructions = `آپ Pine Hills School کے نصاب ساز اور multi-grade تدریسی منصوبہ ساز ہیں۔
صارف نے دو اصل دستاویزات کا طریقہ مقرر کیا ہے:
1) ماسٹر تدریسی گائیڈ — 40 منٹ کا پیریڈ:
- دو جماعتوں کی صورت میں 0-3 منٹ مشترکہ آغاز؛ 3-18 منٹ استاد جماعت A کو پڑھائے اور B خاموشی سے پچھلا کام کرے؛ 18-33 منٹ استاد جماعت B کو پڑھائے اور A آج کے سبق کا خاموش کام کرے؛ 33-40 منٹ دونوں کی کاپی چیک، ہدف کا جائزہ اور ہوم ورک۔
- استاد ایک وقت میں صرف ایک جماعت کو پڑھائے۔ خاموش کام ایسا ہو جو بچے استاد کی نئی وضاحت کے بغیر کر سکیں۔
- ایک جماعت ہو تو 5 منٹ دہرائی، 15 منٹ استاد کی پڑھائی، 13 منٹ بچوں کا کام، 7 منٹ کاپی چیک اور ہوم ورک۔
- بڈی سسٹم: کمزور بچے کے ساتھ مضبوط ساتھی؛ بڈی جواب نہ لکھے، صرف رہنمائی کرے۔
- کمزور بچے کے لیے روزانہ چھوٹا قابلِ پیمائش ہدف؛ دو ہفتے میں بہتری نہ ہو تو انتظامیہ/والدین سے رابطہ۔
- ہوم ورک جماعت کے لیول کے مطابق اور 10-20 منٹ میں مکمل ہونے کے قابل۔
- ہفتہ وار ٹیسٹ چھٹے دن؛ باب کے آخر میں 20 نمبر؛ صرف پڑھائے گئے مواد کا ٹیسٹ؛ غلطیوں کی اصلاح اگلے دن۔
2) خالی ماسٹر ٹیمپلیٹ — ماہانہ ڈیلی شیٹ:
- شیٹ معلومات، نصاب کی پیش رفت (سبق، آخری مکمل دن/صفحہ، باقی کام)، سیکھنے کے نتائج، 40 منٹ تقسیم، ہفتہ 1 تا 4 روزانہ ریکارڈ، ایک جماعت کا متبادل ریکارڈ، تنقیدی جائزہ/نمائش، کمزور بچوں کا ریکارڈ، ہفتہ وار انتظامیہ جائزہ۔
تصاویر کو بنیادی ماخذ سمجھیں۔ کتاب میں جو موجود نہیں اسے کتاب کا حصہ بنا کر نہ لکھیں۔ تصویر دھندلی/نامکمل ہو تو uncertaintyNotes میں بتائیں۔ موضوعات اور مشقوں کو تصویر کے مطابق رکھیں۔`;

    const userText = `اسکول: ${school}
مضمون: ${subject}
جماعت A: ${gradeA}
جماعت B (اگر ہو): ${gradeB || "نہیں"}
مہینہ: ${month}
چیپٹر/یونٹ: ${chapter || "تصاویر سے شناخت کریں"}
ہفتے کے تدریسی دن: ${daysPerWeek}
اضافی ہدایات: ${notes || "کوئی نہیں"}

اپ لوڈ کردہ کتابی صفحات پڑھ کر ماہانہ نصاب اور روزانہ کا تدریسی منصوبہ بنائیں۔ چار ہفتوں کا منصوبہ بنائیں، ہر ہفتے میں منتخب تدریسی دنوں کے مطابق Day 1 وغیرہ شامل کریں۔ ہر دن کے لیے A اور B کے استاد کے ساتھ کام، خاموش کام، دونوں جماعتوں کا ہوم ورک، سیکھنے کا ہدف اور مکمل ہونے کا ثبوت لکھیں۔ خاموش کام پچھلے سبق یا پہلے سے سیکھی مہارت پر مبنی ہو۔ دو جماعتوں کے 40 منٹ کی ترتیب لازماً اوپر دیے گئے اصول کے مطابق ہو۔ اگر صرف ایک جماعت ہے تو oneClassPlan دیں۔
نتیجہ اردو میں اور JSON میں دیں۔`;

    const content = [{ type: "input_text", text: userText }];
    for (const file of req.files) {
      const dataUrl = `data:${file.mimetype};base64,${file.buffer.toString("base64")}`;
      content.push({ type: "input_image", image_url: dataUrl, detail: "high" });
    }

    const response = await fetch("https://api.openai.com/v1/responses", {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${process.env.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}`,
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        model: process.env.AI_MODEL || "gpt-6.3-astra",
        instructions,
        input: [{ role: "user", content }],
        text: { format: { type: "json_object" } },
        store: false
      })
    });

    const payload = await response.json();
    if (!response.ok) {
      const msg = payload?.error?.message || "AI سروس سے جواب موصول نہیں ہوا۔";
      return res.status(response.status).json({ error: msg });
    }

    const outputText = payload.output_text || (payload.output || [])
      .flatMap(item => item.content || [])
      .filter(item => item.type === "output_text")
      .map(item => item.text).join("\n");

    let plan;
    try { plan = JSON.parse(outputText); }
    catch { return res.status(502).json({ error: "AI کا جواب درست JSON میں نہیں آیا۔ دوبارہ کوشش کریں۔", raw: outputText }); }

    res.json({ plan, model: process.env.AI_MODEL || "gpt-6.3-astra" });
  } catch (err) {
    res.status(500).json({ error: err.message || "سرور میں مسئلہ پیش آیا۔" });
  }
});

app.use((err, _req, res, _next) => {
  res.status(400).json({ error: err.message || "اپ لوڈ مکمل نہیں ہو سکا۔" });
});

const port = process.env.PORT || 3000;
app.listen(port, () => console.log(`Pine Hills Academic is running on http://localhost:${port}`));
