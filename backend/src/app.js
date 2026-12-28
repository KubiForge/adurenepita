import cors from 'cors';
import express from 'express';
import helmet from 'helmet';
import { aiConfig } from './config/ai.config.js';
import chatRoutes from './routes/chat.routes.js';
import { errorMiddleware } from './middleware/error.middleware.js';

const app = express();

app.disable('x-powered-by');
app.use(helmet());
app.use(
  cors({
    origin(origin, callback) {
      callback(null, !origin || aiConfig.clientOrigins.includes(origin));
    },
  })
);
app.use(express.json({ limit: '50kb' }));

function reportHealth(_request, response) {
  if (aiConfig.apiKeyIssue) {
    return response.status(503).json({
      status: 'configuration_error',
      model: aiConfig.model,
      code: aiConfig.apiKeyIssue.code,
      error: aiConfig.apiKeyIssue.message,
    });
  }
  return response.json({ status: 'ok', model: aiConfig.model });
}

app.get(['/api/health', '/api/ai/health'], reportHealth);
app.use('/api/chat', chatRoutes);
app.use((_request, response) => {
  response.status(404).json({ success: false, error: 'Not found.' });
});
app.use(errorMiddleware);

export default app;
