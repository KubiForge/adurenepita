import dotenv from 'dotenv';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const configDirectory = path.dirname(fileURLToPath(import.meta.url));
const envFilePath = path.resolve(configDirectory, '../../.env');
dotenv.config({ path: envFilePath });

export function getApiKeyConfigurationIssue(value) {
  const apiKey = value?.trim() || '';
  if (!apiKey) {
    return {
      code: 'XAI_API_KEY_MISSING',
      message: `XAI_API_KEY is missing. Expected the secret key value in ${envFilePath}.`,
    };
  }
  if (/^(?:key-)?[\da-f]{8}(?:-[\da-f]{4}){3}-[\da-f]{12}$/i.test(apiKey)) {
    return {
      code: 'XAI_API_KEY_ID',
      message: `XAI_API_KEY is an API Key ID, not the secret key. Set the secret key value from the xAI Console in ${envFilePath} and restart the API.`,
    };
  }
  if (/[\s'"]/.test(apiKey)) {
    return {
      code: 'XAI_API_KEY_FORMAT',
      message: `XAI_API_KEY contains whitespace or quote characters. Set only the secret key value in ${envFilePath} and restart the API.`,
    };
  }
  return null;
}

const apiKey = process.env.XAI_API_KEY?.trim() || '';
const apiKeyIssue = getApiKeyConfigurationIssue(apiKey);

function normalizeModel(value) {
  const normalized = value?.trim() || '';
  return normalized.replace(/^(['"])(.*)\1$/, '$2').trim().toLowerCase();
}

const AVAILABLE_TEXT_MODELS = new Set([
  'grok-4.7',
  'grok-4.6',
  'grok-4.5',
  'grok-4.3',
  'grok-4.20-0309-reasoning',
  'grok-4.20-0309-non-reasoning',
  'grok-4.20-multi-agent-0309',
]);

export function getConfiguredModel(xaiModel, legacyModel) {
  const configured = normalizeModel(xaiModel) || normalizeModel(legacyModel);
  return AVAILABLE_TEXT_MODELS.has(configured) ? configured : 'grok-4.7';
}

const baseUrl = process.env.XAI_BASE_URL?.trim() || 'https://api.x.ai/v1';
try {
  const parsedBaseUrl = new URL(baseUrl);
  if (parsedBaseUrl.protocol !== 'https:') {
    throw new Error();
  }
} catch {
  throw new Error('XAI_BASE_URL must be a valid HTTPS URL.');
}

const port = Number(process.env.PORT || '5001');
if (!Number.isInteger(port) || port < 1 || port > 65_535) {
  throw new Error('PORT must be a valid TCP port between 1 and 65535.');
}

export const aiConfig = Object.freeze({
  apiKey,
  apiKeyIssue,
  baseUrl: baseUrl.replace(/\/+$/, ''),
  model: getConfiguredModel(process.env.XAI_MODEL, process.env.GROK_MODEL),
  port,
  clientOrigins: (process.env.CLIENT_URL || 'http://localhost:3000')
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean),
  timeoutMs: 30_000,
});
