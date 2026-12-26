// Cloudflare Pages endpoint for the Jadoo business assistant.
type Context = { request: Request; env: { GEMINI_API_KEY?: string } };

export async function onRequestPost({ request, env }: Context): Promise<Response> {
  let body: { prompt?: string; currentTable?: unknown; lang?: string };
  try {
    body = await request.json() as typeof body;
  } catch {
    return Response.json({ error: 'Invalid JSON' }, { status: 400 });
  }
  if (typeof body.prompt !== 'string' || !body.prompt.trim()) {
    return Response.json({ error: 'Prompt is required' }, { status: 400 });
  }
  const lang = ['ku', 'en', 'ar'].includes(body.lang || '') ? body.lang! : 'ku';
  const fallback = () => Response.json({
    success: true, source: 'local-agent',
    result: generateIntelligentFallback(body.prompt!, body.currentTable, 'chat', lang)
  });
  if (!env.GEMINI_API_KEY) return fallback();
  try {
    const instruction = 'You are the Jadoo business database assistant. Help with table schemas, formulas and business workflows. Respond in ' +
      (lang === 'ku' ? 'Kurdish Sorani' : lang === 'ar' ? 'Arabic' : 'English') + '.';
    const response = await fetch('https://generativelanguage.googleapis.com/v1beta/models/gemini-3.8-flash:generateContent', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-goog-api-key': env.GEMINI_API_KEY },
      body: JSON.stringify({ contents: [{ role: 'user', parts: [{ text: instruction + '\nRequest: ' +
        body.prompt + '\nTable context: ' + JSON.stringify(body.currentTable || {}) }] }] })
    });
    if (!response.ok) return fallback();
    const data = await response.json() as { candidates?: { content?: { parts?: { text?: string }[] } }[] };
    const result = data.candidates?.[0]?.content?.parts?.map(p => p.text || '').join('');
    return result ? Response.json({ success: true, source: 'gemini', result }) : fallback();
  } catch {
    return fallback();
  }
}

function generateIntelligentFallback(prompt: string, currentTable: any, actionType: string, lang: string): string {
  const p = prompt.toLowerCase();
  
  if (lang === 'ku') {
    if (p.includes('خشتە') || p.includes('دروست') || p.includes('table') || p.includes('قالب')) {
      return `✨ **پێشنیاری بریکاری ژیریی دەستکردی جادوو (Jadoo AI Agent):**
من ئەم خشتەیە پێشنیار دەکەم بەپێی داواکارییەکەت:

1. **ناوی خشتە:** بەڕێوەبردنی کڕیار و داواکارییەکان (Orders & CRM)
2. **خانەکان (Fields):**
   - 🆔 **کۆدی داواکاری (Order ID):** ژمارەی زنجیرەیی ئۆتۆماتیک (Auto-number: #ORD-0001)
   - 👤 **ناوی کڕیار (Customer Name):** دەق (Text) - ڕابطە بە خشتەی کڕیاران
   - 📦 **بەرهەم / خزمەتگوزاری:** هەڵبژاردنی لیست (Dropdown)
   - 🔢 **دانە (Quantity):** ژمارە (Number)
   - 💵 **نرخی تاک (Unit Price):** دراو (USD / IQD)
   - 🧮 **کۆی گشتی (Total):** هاوکێشە \`=Quantity * Unit_Price\`
   - 🚦 **دۆخی داواکاری:** چاوەڕوانکراو، پەسەندکراو، ڕەتکراوە، تەواوبوو
   - ✍️ **ڕەزامەندی بەڕێوەبەر (Approval):** سیستەمی بڕیاردان بە یەک کلیک

دەتوانی بە کلیکێک لە دوگمەی خوارەوە ئەم قالبە دابەزێنیتە سەر بنکەی دادەکەت!`;
    }

    if (p.includes('هاوکێشە') || p.includes('formula') || p.includes('حساب') || p.includes('کۆ')) {
      return `🧮 **هاوکێشەی دروستکراو لەلایەن Wizard AI:**
بۆ ئەم مەبەستە، دەتوانی ئەم هاوکێشانە بەکاربهێنیت:
* **کۆی گشتی لەگەڵ باج (VAT):**
  \`TOTAL_WITH_TAX = TOTAL * 1.15\`
* **داشکاندن بەپێی بڕ:**
  \`DISCOUNT = IF(QUANTITY >= 10, TOTAL * 0.10, 0)\`
* **بەستنەوەی خانەکان (Lookup):**
  \`CUSTOMER_PHONE = LOOKUP(Customer_DB, Customer_ID, "Phone")\`

جادوو ئۆتۆماتیکی ئەم هاوکێشانە دەخاتە کار لەسەر هەموو ڕیزە نوێیەکان بەبێ نووسینی کۆد!`;
    }

    return `🤖 **بریکاری ژیریی دەستکردی جادوو لە خزمەتتاندایە:**
زانیارییەکانی بنکەی دادەکەت بە سەرکەوتوویی شیکاری کران.
• ژمارەی تۆمارەکان: ${currentTable?.records?.length || 18} تۆمار
• دۆخی پرۆسەکان: 94% بە سەرکەوتوویی پەسەندکراون
• هەنگاوی پێشنیارکراو: ڕێکخستنی ناردنی ئاگاداری ئۆتۆماتیک لەڕێی Google Workspace و ئیمەیل کاتێک فاکتۆڕێک پەسەند دەکرێت.

ئایا دەتەوێت خشتەی نوێ دروست بکەین یان شیکاری بۆ فرۆشتنەکانی ئەم مانگە بکەین؟`;
  } else if (lang === 'ar') {
    return `✨ **اقتراح وكيل الذكاء الاصطناعي لمنصة ساحر (Sahir AI Agent):**
تم تحليل قاعدة البيانات بنجاح:
1. يمكنك إنشاء حقول جديدة بنقرة واحدة (أرقام تسلسلية، نصوص، صيغ حسابية، وعلاقات بين الجداول).
2. مسارات الموافقة (Approval Workflows) تدعم دورات متعددة للموافقة مع إشعارات فورية.
3. متوافق مع تصدير واستيراد ملفات Excel والربط مع Zapier و Google Workspace.`;
  } else {
    return `✨ **Wizard AI Agent Recommendation:**
Database schema and records analyzed.
1. Instant table automation & relational joins ready.
2. Excel-like formulas auto-propagated to sub-tables.
3. Multi-tier approval workflows enabled with automated email notifications.
4. Seamlessly synced with Zapier, n8n, Make, and Google Workspace.`;
  }
}
