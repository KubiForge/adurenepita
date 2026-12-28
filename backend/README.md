# Beyond the Darkness chat API

The Express API keeps the xAI credential on the server and sends chat requests to xAI's Responses API with response storage disabled. Chat messages are not persisted by this API. Messages are still sent to xAI to generate responses; do not describe them as confidential or end-to-end encrypted.

## Setup

1. Install the backend dependencies:

   ```sh
   cd backend
   npm install
   ```

2. Copy `.env.example` to `.env` and set `XAI_API_KEY` in `backend/.env` to the **secret key value** from the xAI Console. The API Key ID shown in the console is not the secret; if you no longer have the secret value, create a new API key. Never use a `VITE_` prefix for this credential or commit the `.env` file.
3. Optionally adjust `XAI_MODEL`, `PORT`, `CLIENT_URL`, and `XAI_BASE_URL`. `GROK_MODEL` is supported as a legacy fallback; the default is `grok-4.7`.
4. Start the server:

   ```sh
   npm run dev
   ```

   The API listens on port `5001` by default to avoid common local port conflicts. From the repository root, start the React app separately with `npm run dev` (Vite defaults to port `3000`). Set `VITE_API_BASE_URL=http://localhost:5001` in the frontend environment when using a non-default API URL.

## Endpoints

- `GET /api/ai/health` (also `GET /api/health`) — reports API status and configured model; never returns the API key.
- `POST /api/chat/message` — accepts `{ "message": "...", "conversationHistory": [], "language": "auto" }` and returns `{ "success": true, "reply": "...", "model": "..." }`.
- `POST /api/chat/reset` — stateless reset acknowledgement; conversation state remains in the browser only.

Chat messages are limited to 2,000 characters, history to 20 user/assistant messages and 12,000 characters, and requests are rate limited. Client-provided system messages are not accepted. The API does not log message contents.

The provider request is `POST https://api.x.ai/v1/responses` with `Authorization: Bearer <XAI_API_KEY>` and `Content-Type: application/json`. Its JSON body contains `model`, `instructions`, `input` (validated user/assistant history followed by the current user message), `max_output_tokens: 1200`, and `store: false`.

## Testing

```sh
npm test
```

The automated tests use a mocked xAI response. To verify a real provider request, start the server with a valid key and use the chat endpoint with a non-sensitive test message. The API key must be active and have access to the configured model.

Run `npm run test:xai` from `backend/` to send a minimal live `hello` request. This consumes API usage and reports the provider error if it fails. It never prints the API key.

## Common issues

- **Missing `XAI_API_KEY`:** add it to `backend/.env` and restart the API.
- **API Key ID used as `XAI_API_KEY`:** the API continues to run, but `/api/ai/health` reports a configuration error and chat requests return `XAI_API_KEY_ID` without contacting xAI. Replace it with the secret key value from the xAI Console and restart the API.
- **Browser CORS error:** set `CLIENT_URL` to the exact frontend origin (for example `http://localhost:3000`) and restart the API.
- **Provider authentication/model errors:** check that `XAI_API_KEY` is the secret key (not its ID), available xAI credits, and model access in the xAI Console. Provider error messages are returned in the chat API response and logged without the API key.
- **Frontend cannot connect:** confirm the API is listening on port `5001` and `VITE_API_BASE_URL` points to it.

Because chat content is transmitted to xAI, review xAI's current data-handling terms and avoid entering unnecessary sensitive or identifying information.
