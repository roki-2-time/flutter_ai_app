require('dotenv').config();
const express = require('express');
const cors = require('cors');

const app = express();
app.use(cors());
app.use(express.json({ limit: '100kb' }));

// Ключ хранится только на сервере (в .env) и не уходит в приложение
const API_KEY = process.env.GEMINI_API_KEY;
const MODEL = process.env.GEMINI_MODEL || 'gemini-3.8-flash';

app.get('/health', (_, res) => res.json({ ok: true }));

app.post('/chat', async (req, res) => {
  const { messages } = req.body || {};
  if (!Array.isArray(messages) || messages.length === 0) {
    return res.status(400).json({ error: 'Поле messages обязательно' });
  }

  // Формат Gemini: роли "user" и "model"
  const contents = messages
      .slice(-20)
      .filter((m) => ['user', 'assistant'].includes(m.role) && typeof m.content === 'string')
      .map((m) => ({
        role: m.role === 'assistant' ? 'model' : 'user',
        parts: [{ text: m.content.slice(0, 4000) }],
      }));

  try {
    const response = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${MODEL}:generateContent`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'x-goog-api-key': API_KEY },
          body: JSON.stringify({
            systemInstruction: {
              parts: [{ text: 'Ты полезный AI-помощник. Отвечай кратко и по делу, на языке пользователя.' }],
            },
            contents,
          }),
        }
    );

    const data = await response.json();

    if (!response.ok) {
      console.error('Gemini error:', response.status, data?.error?.message);
        const msg = `Gemini ${response.status}: ${data?.error?.message ?? 'неизвестная ошибка'}`;
      return res.status(response.status === 429 ? 429 : 502).json({ error: msg });
    }

    const reply = data.candidates?.[0]?.content?.parts?.map((p) => p.text).join('') ?? '';
    res.json({ reply });
  } catch (err) {
    console.error('Gemini request failed:', err.message);
    res.status(502).json({ error: 'Не удалось получить ответ от AI' });
  }
});

const port = process.env.PORT || 3000;
app.listen(port, () => console.log(`Backend запущен: http://localhost:${port}`));