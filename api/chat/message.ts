import type { IncomingMessage, ServerResponse } from 'http';
import chatHandler from '../chat';

interface MessageRequest extends IncomingMessage {
  body?: any;
}

interface MessageResponse extends ServerResponse {
  send?: (body: any) => MessageResponse;
  json?: (jsonBody: any) => MessageResponse;
  status?: (statusCode: number) => MessageResponse;
}

export default async function handler(req: MessageRequest, res: MessageResponse) {
  const body = req.body;
  if (body && typeof body === 'object' && !Array.isArray(body)) {
    req.body = {
      ...body,
      history: Array.isArray(body.history) ? body.history : body.conversationHistory,
    };
  }

  req.url = '/api/chat';
  return chatHandler(req, res);
}
