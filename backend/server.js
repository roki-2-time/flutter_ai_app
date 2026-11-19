require('dotenv').config();
const express = require('express');
const cors = require('cors');
const OpenAI = require('openai');

const app = express();
app.use(cors());
app.use(express.json({ limit: '100kb' }));

// Ключ берётся из переменной окружения и НИКОГДА не уходит клиенту
const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
const MODEL = process.env.OPENAI_MODEL || 'gpt-4o-mini';

app.get('/health', (_, res) => res.json({ ok: true }));

// POST /chat  { messages: [{role: 'user'|'assistant', content: '...'}] }
app.post('/chat', async (req, res) => {
  const { messages } = req.body || {};

  if (!Array.isArray(messages) || messages.length === 0) {
    return res.status(400).json({ error: 'Поле messages обязательно' });
  }

  // Берём последние 20 сообщений и фильтруем роли
  const history = messages
    .slice(-20)
    .filter((m) => ['user', 'assistant'].includes(m.role) && typeof m.content === 'string')
    .map((m) => ({ role: m.role, content: m.content.slice(0, 4000) }));

  try {
    const completion = await openai.chat.completions.create({
      model: MODEL,
      messages: [
        { role: 'system', content: 'Ты полезный AI-помощник. Отвечай кратко и по делу, на языке пользователя.' },
        ...history,
      ],
    });

    const reply = completion.choices[0]?.message?.content ?? '';
    res.json({ reply });
  } catch (err) {
    console.error('OpenAI error:', err.status, err.message);
    const status = err.status === 429 ? 429 : 502;
    const msg =
      err.status === 401 ? 'Неверный API-ключ на сервере'
      : err.status === 429 ? 'Превышен лимит запросов, попробуйте позже'
      : 'Не удалось получить ответ от AI';
    res.status(status).json({ error: msg });
  }
});

const port = process.env.PORT || 3000;
app.listen(port, () => console.log(`Backend запущен: http://localhost:${port}`));
