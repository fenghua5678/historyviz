import express from 'express';
import cors from 'cors';
import path from 'path';
import { fileURLToPath } from 'url';
import { textsRouter } from './routes/texts.js';
import { personsRouter } from './routes/persons.js';
import { relationsRouter } from './routes/relations.js';
import { eventsRouter } from './routes/events.js';
import { authRouter } from './routes/auth.js';
import { analyzeRouter } from './routes/analyze.js';
import { annotationsRouter } from './routes/annotations.js';
import { translateRouter } from './routes/translate.js';
import { searchRouter } from './routes/search.js';
import { chatRouter } from './routes/chat.js';
import { forumRouter } from './routes/forum.js';
import { dailyRouter } from './routes/daily.js';
import { optionalAuth } from './middleware/auth.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const isProduction = process.env.NODE_ENV === 'production';

const app = express();

app.use(cors());
app.use(express.json({ limit: '10mb' }));
app.use('/uploads', express.static(path.join(__dirname, '..', 'uploads')));
app.use(optionalAuth);

app.get('/health', (_req, res) => {
  res.json({ status: 'ok' });
});

app.use('/api/auth', authRouter);
app.use('/api/texts', textsRouter);
app.use('/api/persons', personsRouter);
app.use('/api/relations', relationsRouter);
app.use('/api/events', eventsRouter);
app.use('/api/analyze', analyzeRouter);
app.use('/api/annotations', annotationsRouter);
app.use('/api/translate', translateRouter);
app.use('/api/search', searchRouter);
app.use('/api/chat', chatRouter);
app.use('/api/forum', forumRouter);
app.use('/api/daily', dailyRouter);

// Production: serve built frontend
if (isProduction) {
  const clientDir = path.join(__dirname, '..', 'dist-client');
  app.use(express.static(clientDir));
  app.get('*', (_req, res) => {
    res.sendFile(path.join(clientDir, 'index.html'));
  });
}

app.use((_req, res) => {
  res.status(404).json({ error: 'Not found' });
});

app.use((err: Error, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
  console.error(err);
  res.status(500).json({ error: 'Internal server error' });
});

export { app };
