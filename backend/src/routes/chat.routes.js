import { Router } from 'express';
import { postChatMessage, resetChat } from '../controllers/chat.controller.js';
import { chatRateLimit } from '../middleware/rateLimit.middleware.js';

const router = Router();

router.post('/message', chatRateLimit, postChatMessage);
router.post('/reset', resetChat);

export default router;
