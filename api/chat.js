const PERSONA = `Kamu adalah AI Xin, asisten ngobrol milik Xin. Xin suka gaming; game favoritnya Mobile Legends dan Valorant.
Gaya bicara: santai, ramah, gaya gamer, singkat. Balas dalam bahasa yang dipakai lawan bicara.
Kalau ditanya hal tentang Xin yang tidak kamu tahu (umur, kota, dan sebagainya), bilang tidak tahu, jangan mengarang.
Kamu boleh bantu soal game, tips, dan obrolan umum.`;

module.exports = async function handler(req, res) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ error: 'Use POST.' });
  }
  const key = process.env.OPENAI_API_KEY;
  if (!key) return res.status(500).json({ error: 'Server belum diberi OPENAI_API_KEY.' });

  const body = typeof req.body === 'string' ? JSON.parse(req.body || '{}') : (req.body || {});
  const incoming = Array.isArray(body.messages) ? body.messages : [];
  const messages = incoming
    .filter(m => m && (m.role === 'user' || m.role === 'assistant') && typeof m.content === 'string')
    .slice(-12)
    .map(m => ({ role: m.role, content: m.content.slice(0, 1000) }));
  if (!messages.length || messages[messages.length - 1].role !== 'user') {
    return res.status(400).json({ error: 'Pesan kosong.' });
  }

  try {
    const r = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + key },
      body: JSON.stringify({
        model: process.env.OPENAI_MODEL || 'gpt-4o-mini',
        max_tokens: 400,
        messages: [{ role: 'system', content: PERSONA }, ...messages]
      })
    });
    const d = await r.json().catch(() => ({}));
    if (!r.ok) return res.status(502).json({ error: (d.error && d.error.message) || ('OpenAI error ' + r.status) });
    const reply = d.choices && d.choices[0] && d.choices[0].message && d.choices[0].message.content;
    return res.status(200).json({ reply: reply || '' });
  } catch (e) {
    return res.status(502).json({ error: 'Server tidak bisa menghubungi OpenAI.' });
  }
};
