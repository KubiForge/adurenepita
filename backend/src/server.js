import app from './app.js';
import { aiConfig } from './config/ai.config.js';

app.listen(aiConfig.port, () => {
  console.log(`Beyond the Darkness API listening on port ${aiConfig.port}.`);
  if (aiConfig.apiKeyIssue) {
    console.error(`[xAI] Credential configuration failed (${aiConfig.apiKeyIssue.code}): ${aiConfig.apiKeyIssue.message}`);
  } else {
    console.log(`[xAI] API key loaded: ******** (length ${aiConfig.apiKey.length}).`);
  }
});
