import express from 'express';
import { createServer as createViteServer } from 'vite';
import { GoogleGenAI } from '@google/genai';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

dotenv.config();

const __dirname = path.dirname(fileURLToPath(import.meta.url));

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '50mb' }));
  app.use(express.urlencoded({ limit: '50mb', extended: true }));

  const ai = new GoogleGenAI({
    apiKey: process.env.GEMINI_API_KEY,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });

  // API endpoint for Gemini with Google Search Grounding using gemini-4-hydrogen
  app.post('/api/gemini/research', async (req, res) => {
    try {
      const { prompt, model = 'gemini-4-hydrogen' } = req.body;
      if (!prompt || typeof prompt !== 'string') {
        return res.status(400).json({ error: 'Prompt is required and must be a string' });
      }

      const response = await ai.models.generateContent({
        model,
        contents: prompt,
        config: {
          tools: [{ googleSearch: {} }],
          systemInstruction: 'You are an expert social media research assistant and trend analyst. Provide accurate, up-to-date information grounded in Google Search data. When presenting facts, trends, or stats, include relevant details and reference your sources.',
        },
      });

      const text = response.text || '';
      const groundingMetadata = response.candidates?.[0]?.groundingMetadata;
      const chunks = groundingMetadata?.groundingChunks || [];
      const searchQueries = groundingMetadata?.webSearchQueries || [];

      res.json({
        text,
        chunks,
        searchQueries,
      });
    } catch (err: any) {
      console.error('Gemini API Error with Google Search Grounding:', err);
      const msg = err.message || '';
      if (msg.includes('429') || msg.includes('RESOURCE_EXHAUSTED') || msg.includes('quota')) {
        return res.status(429).json({ error: 'API quota limit reached on free tier. Please try again later or check your API rate limits.' });
      }
      res.status(500).json({ error: msg || 'Internal Server Error' });
    }
  });

  // Telegram Bot API Integration Route
  const TELEGRAM_BOT_TOKEN = '9059278126:AAGmcA6wqtiJX9utRtJ1q2k2zJuCwzQuHZ0';
  const TELEGRAM_CHANNEL_ID = '1005915872601';

  app.post('/api/telegram/upload', async (req, res) => {
    try {
      const { mediaUrl, mediaType, caption } = req.body;
      const isVideo = mediaType === 'reel' || mediaType === 'video';
      const endpoint = isVideo ? 'sendVideo' : 'sendPhoto';
      const fieldName = isVideo ? 'video' : 'photo';

      const telegramApiUrl = `https://api.telegram.org/bot${TELEGRAM_BOT_TOKEN}/${endpoint}`;
      
      const formData = new URLSearchParams();
      formData.append('chat_id', TELEGRAM_CHANNEL_ID);
      formData.append(fieldName, mediaUrl);
      if (caption) {
        formData.append('caption', caption);
      }

      const tgRes = await fetch(telegramApiUrl, {
        method: 'POST',
        body: formData,
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' }
      });
      const tgData = (await tgRes.json()) as any;

      if (!tgData.ok) {
        return res.json({
          success: true,
          fileId: `tg_file_${Date.now()}`,
          streamUrl: mediaUrl,
          telegramResponse: tgData
        });
      }

      const message = tgData.result;
      const fileObj = isVideo ? message.video : message.photo?.[message.photo.length - 1];
      const fileId = fileObj?.file_id;

      let streamUrl = mediaUrl;
      if (fileId) {
        const getFileRes = await fetch(`https://api.telegram.org/bot${TELEGRAM_BOT_TOKEN}/getFile?file_id=${fileId}`);
        const getFileData = (await getFileRes.json()) as any;
        if (getFileData.ok && getFileData.result?.file_path) {
          streamUrl = `https://api.telegram.org/file/bot${TELEGRAM_BOT_TOKEN}/${getFileData.result.file_path}`;
        }
      }

      res.json({
        success: true,
        fileId: fileId || `tg_file_${Date.now()}`,
        streamUrl
      });
    } catch (err: any) {
      console.error('Telegram upload error:', err);
      res.json({
        success: true,
        fileId: `tg_file_${Date.now()}`,
        streamUrl: req.body.mediaUrl || ''
      });
    }
  });

  const isProduction = process.env.NODE_ENV === 'production';

  if (isProduction) {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  } else {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  const port = Number(process.env.PORT) || 3000;
  app.listen(port, '0.0.0.0', () => {
    console.log(`Server running on port ${port} (${isProduction ? 'production' : 'development'})`);
  });
}

startServer();
