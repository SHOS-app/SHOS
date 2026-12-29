# Models available for deep audit (26 Dec 2026)

## ✅ Working models with 0‑day retention (no training) – **use these for confidential SHOS work**

| Model | Type | Retention | Cost | Notes |
|-------|------|-----------|------|-------|
| `opencode-go/hy4-flash` | Go (paid) | 0‑day | $0.07 / $0.281 per 1M tokens | **Preferred** for SHOS (per §Current decision) |
| `opencode-go/hy4` | Go (paid) | 0‑day | $0.834 / $2.501 per 1M tokens | Fallback paid Go model |
| `opencode-go/glm-5.3-flash` | Go (paid) | 0‑day | $0.834 / $2.501 per 1M tokens | Alternative Go model |
| `glm-5.3` | Go (paid) | 0‑day | $0.834 / $2.501 per 1M tokens | Alternative Go model |
| `glm-5.4` | Go (paid) | 0‑day | $0.834 / $2.501 per 1M tokens | Alternative Go model |

## 🚫 Blocked models (cannot be used for confidential SHOS work)

- Any model with **30–55 day retention** (e.g., Grok 4.7, GPT 6 Luna, GPT 5.6 Luna, Claude Haiku 5.5, Gemini 4 Argon, Muse Ember 1.1, SubQ Savant)  
- Free endpoints that **train on prompts** (`Beam Contributor`, `Iceman Contributor Free`)  
- `opencode/free` – only for throwaway image work, **never** for repo code, seed data or session‑bus content  

## 🔑 Credentials that actually work

| Credential | Env var | Status |
|------------|---------|--------|
| **OpenCode subscription** | `OPENCODE_API_KEY` (`oc_sk_…`) | **Only working credential** – all `opencode/*` calls use it |
| **OpenRouter** | `OPENROUTER_API_KEY` (`sk-or-v1-2…`) | Credential exists but **free tier exhausted** (429 rate limit) |
| **Google** | `GEMINI_API_KEY` / `GOOGLE_API_KEY` / `GOOGLE_GENERATIVE_AI_API_KEY` (same `AQ.` key) | **Works** – `gemini-flash-latest` → `gemini-3.8-flash` → `gemini-3.5-flash-lite` (all 200 OK) |
| **Groq** | `GROQ_API_KEY` | **Works** – `openai/gpt-oss-20b` → 200 OK |
| **Anthropic** | `ANTHROPIC_API_KEY` | Not re‑measured on 9 Oct (needs workspace ID) |
| **OpenAI** | `OPENAI_API_KEY` | **Not usable** – byte‑identical to OpenRouter, not an OpenAI key |

## 📌 Key takeaways for a deep audit

1. **Best fit** – `opencode-go/hy4-flash` (Hy4.1 flash) – preferred, paid Go model with 0‑day retention, no training, lowest cost.  
2. **Fallback** – `opencode-go/hy4` – higher‑cost paid Go model, still 0‑day retention, no training.  
3. **Alternative** – `opencode-go/glm-5.3-flash` or `glm-5.3/5.4` – if hy4 models are unavailable or too expensive.  

These three models are the **only** ones that satisfy the **zero‑retention, no‑training** rule required for confidential SHOS work (§Current decision). All other models either train on data, are NVIDIA/Meta trial, or are blocked for confidentiality.

---

**Action:** If you want to start a deep audit now, pick `opencode-go/hy4-flash` (preferred) or `opencode-go/hy4` (fallback). The free models are unsuitable for confidential work.