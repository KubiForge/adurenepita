# Beyond the Darkness – AASHI AI Assistant
## Complete Cloudflare Worker & Frontend Deployment Guide

> **Legacy worker path:** The Cloudflare Worker/Gemini instructions below describe the legacy worker deployment. The current React chat integration uses the Express/xAI API documented in [backend/README.md](backend/README.md). Deploy that API separately and configure `VITE_API_BASE_URL` and `CLIENT_URL` for the deployed origins.

This guide provides step-by-step instructions for deploying the **AASHI AI Assistant** using a **zero-budget architecture**:
- **Frontend**: Hosted on GitHub Pages (Free).
- **Backend / API Layer**: Cloudflare Workers (Free tier, 100,000 requests/day).
- **AI Engine**: Google Gemini API (`gemini-1.5-flash`).
- **Secret Storage**: Cloudflare Worker Secrets (never exposed to browser or GitHub).

---

## Architecture Overview

```
                      +---------------------------------------+
                      |    Browser (User / React App)         |
                      |   Hosted on GitHub Pages (Static)     |
                      +-------------------+-------------------+
                                          |
                      1. POST /api/chat   | (Preflight & CORS checked)
                                          v
                      +---------------------------------------+
                      |       Cloudflare Worker Gateway       |
                      |    (Free Tier - 100k req/day)         |
                      |                                       |
                      |  * Deterministic Emergency Detector   |
                      |    (Sinhala, Singlish, Tamil, Eng)    |
                      |  * Rate Limiting (25 req/min/IP)      |
                      |  * Strict CORS (kubiforge.github.io)  |
                      |  * Body & Size Validation (< 50KB)    |
                      |  * Verified RAG Grounding Engine      |
                      +-------------------+-------------------+
                                          |
                      2. Official Gemini  | (Only for non-emergencies;
                         REST API Call    |  Emergencies bypass Gemini)
                                          v
                      +---------------------------------------+
                      |         Google Gemini API             |
                      |       (Generative Language)           |
                      +---------------------------------------+
```

---

## Step 1: Prerequisites

1. A **Cloudflare Account** (Free tier is sufficient): [https://dash.cloudflare.com/sign-up](https://dash.cloudflare.com/sign-up).
2. A **Google Gemini API Key**: [https://aistudio.google.com/app/apikey](https://aistudio.google.com/app/apikey).
3. **Node.js** (v18 or v20+) installed on your machine.

---

## Step 2: Install Cloudflare Wrangler CLI

Open your terminal in the project directory and verify or install Wrangler:

```bash
# Verify Wrangler via npx
npx wrangler --version
```

If you prefer to install it globally:
```bash
npm install -g wrangler
```

---

## Step 3: Log in to Cloudflare

Authenticate your machine with Cloudflare:

```bash
npx wrangler login
```

This will open your browser and prompt you to authorize Wrangler. Click **Allow**.

---

## Step 4: Configure GEMINI_API_KEY as a Worker Secret

**CRITICAL SECURITY PROTOCOL**: Never write your Gemini API key into any source file, frontend `.env`, or commit it to GitHub. Cloudflare Worker Secrets encrypt your key at rest and in transit.

Run the following command in your terminal:

```bash
npx wrangler secret put GEMINI_API_KEY
```

Wrangler will prompt:
```
✔ Enter a secret value: ************************************
```
Paste your Google Gemini API key (starts with `AIzaSy...`) and press **Enter**.

---

## Step 5: Verify Worker Configuration (wrangler.jsonc)

The project includes `wrangler.jsonc` in the root directory:

```jsonc
{
  "$schema": "node_modules/wrangler/config-schema.json",
  "name": "beyond-the-darkness-aashi",
  "main": "worker/src/index.ts",
  "compatibility_date": "2024-11-01",
  "compatibility_flags": ["nodejs_compat"],
  "vars": {
    "GEMINI_MODEL": "gemini-1.5-flash",
    "ALLOWED_ORIGINS": "https://kubiforge.github.io,http://localhost:3000,http://localhost:5173,http://127.0.0.1:3000,http://127.0.0.1:5173"
  }
}
```

- `GEMINI_MODEL`: Defaults to `gemini-1.5-flash`.
- `ALLOWED_ORIGINS`: Includes your production GitHub Pages origin (`https://kubiforge.github.io`) and local development URLs.

---

## Step 6: Deploy the Cloudflare Worker

Deploy the Worker to Cloudflare's edge network:

```bash
npx wrangler deploy
```

Sample output:
```
Uploaded beyond-the-darkness-aashi (1.23 sec)
Deployed beyond-the-darkness-aashi triggers (0.45 sec)
  https://beyond-the-darkness-aashi.<your-subdomain>.workers.dev
Current Deployment ID: a1b2c3d4-e5f6-7890-...
```

**Copy your deployed Worker URL** (e.g. `https://beyond-the-darkness-aashi.<your-subdomain>.workers.dev`).

---

## Step 7: Test the Deployed Worker

### 7A. Test Health Endpoint
Run this in PowerShell, Bash, or terminal:

```bash
curl https://beyond-the-darkness-aashi.<your-subdomain>.workers.dev/api/health
```

Expected JSON response:
```json
{
  "status": "ok",
  "service": "aashi-api-gateway",
  "organization": "Beyond the Darkness",
  "aiProvider": "google-gemini",
  "model": "gemini-1.5-flash",
  "hasApiKeyConfigured": true,
  "timestamp": "2026-11-21T..."
}
```

### 7B. Test Emergency Detection Endpoint (Bypasses Gemini)
```bash
curl -X POST https://beyond-the-darkness-aashi.<your-subdomain>.workers.dev/api/chat \
  -H "Content-Type: application/json" \
  -H "Origin: https://kubiforge.github.io" \
  -d '{"message": "My friend is unconscious"}'
```

Expected response:
- `emergency: true`
- `safetyLevel: 3`
- Direct instructions to Call 1990 immediately
- Structured recovery position guidance

### 7C. Test Regular AI Conversation Endpoint
```bash
curl -X POST https://beyond-the-darkness-aashi.<your-subdomain>.workers.dev/api/chat \
  -H "Content-Type: application/json" \
  -H "Origin: https://kubiforge.github.io" \
  -d '{"message": "What are the health risks of ICE?", "language": "en"}'
```

---

## Step 8: Configure the Frontend for GitHub Pages

To connect your GitHub Pages frontend to your deployed Cloudflare Worker:

### Option A: Set GitHub Repository Secret / Action Variable (Recommended)
1. Go to your GitHub repository: `https://github.com/KubiForge/adurenepita`.
2. Navigate to **Settings** > **Secrets and variables** > **Actions** > **Variables** tab.
3. Click **New repository variable**.
4. Set:
   - **Name**: `VITE_AI_API_URL`
   - **Value**: `https://beyond-the-darkness-aashi.<your-subdomain>.workers.dev` (your Worker URL from Step 6, without trailing slash).
5. Next time your GitHub Actions workflow runs, it will build the frontend with this Worker URL!

### Option B: Local `.env.production`
If you build locally before pushing:
Create or edit `.env.production` (which is in `.gitignore`):
```ini
VITE_AI_API_URL=https://beyond-the-darkness-aashi.<your-subdomain>.workers.dev
```

---

## Step 9: Local Development Workflow

When running the application locally:

```bash
# Terminal 1: Run Vite dev server (frontend + built-in /api/chat middleware)
npm run dev
```

The Vite dev server runs at `http://localhost:3000`. In development mode, all `/api/chat` requests are handled by the local dev server middleware using your local `.env`.

To test against your Cloudflare Worker locally:
```bash
# Terminal 2: Run Cloudflare Worker in local simulation mode
npm run worker:dev
```

---

## Step 10: Redeploying After Updates

### To update the Worker code:
```bash
npx wrangler deploy
```

### To change the Gemini Model:
In `wrangler.jsonc`, update `GEMINI_MODEL`:
```jsonc
"vars": {
  "GEMINI_MODEL": "gemini-2.0-flash",
  ...
}
```
Then redeploy:
```bash
npx wrangler deploy
```

### To update your Gemini API key:
```bash
npx wrangler secret put GEMINI_API_KEY
```

---

## Running Verification Tests

Run the full master test suite at any time:

```bash
# Run all 78 comprehensive tests
npm test

# Run emergency detection tests only
npm run test:emergency
```
