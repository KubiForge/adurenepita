import { aiConfig } from '../src/config/ai.config.js';
import { generateGrokReply } from '../src/services/grok.service.js';

if (aiConfig.apiKeyIssue) {
  console.error(JSON.stringify({
    success: false,
    code: aiConfig.apiKeyIssue.code,
    error: aiConfig.apiKeyIssue.message,
  }));
  process.exitCode = 1;
} else {
  try {
    const result = await generateGrokReply({
      message: 'hello',
      conversationHistory: [],
      language: 'en',
    });
    console.log(JSON.stringify({ success: true, model: result.model, reply: result.reply }));
  } catch (error) {
    console.error(JSON.stringify({
      success: false,
      code: error.code || 'XAI_TEST_FAILED',
      status: error.status || 500,
      error: error.message,
    }));
    process.exitCode = 1;
  }
}