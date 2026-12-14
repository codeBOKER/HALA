<div align="center">

<img src="admin/public/hala-logo.svg" alt="HALA Logo" width="150" height="150" />

# HALA

**Open-source, self-hosted AI agent stack for WhatsApp & omnichannel customer operations.**

Build, customize, and operate multimodal AI chat & voice agents powered by LangGraph, pgvector RAG, multi-provider LLM failover, human-in-the-loop handoff, and a multilingual operator dashboard.

[![License: Apache-2.0](https://img.shields.io/badge/License-Apache--2.0-blue.svg)](core/LICENSE)
[![Python 3.13+](https://img.shields.io/badge/Python-3.13%2B-3776AB?logo=python&logoColor=white)](core/pyproject.toml)
[![FastAPI](https://img.shields.io/badge/FastAPI-009688?logo=fastapi&logoColor=white)](core/pyproject.toml)
[![React 19](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=black)](admin/package.json)
[![PostgreSQL + pgvector](https://img.shields.io/badge/PostgreSQL-pgvector-4169E1?logo=postgresql&logoColor=white)](docker-compose.yml)

[Overview](#overview) · [Features](#features) · [Architecture](#architecture) · [Screenshots](#screenshots) · [Quick Start](#quick-start) · [Local Development](#local-development) · [Extending HALA](#extending-hala)

</div>

---

## Overview

**HALA** is a modular, production-oriented stack for deploying custom AI customer-service and sales assistants—built **WhatsApp-first** and designed around a **channel-agnostic core**.

Instead of coupling AI prompts, memory, tools, and knowledge retrieval to a specific messaging SDK, HALA separates responsibilities into clean services:

- **Stateless Channel Gateways** (`whatsapp/`, `whatsapp-waha/`) translate platform webhooks (Meta WhatsApp Cloud API or self-hosted WhatsApp Web via WAHA/GOWS) into HALA's canonical message contract.
- **HALA Core** (`core/`) runs the LangGraph agent loop, manages pgvector-backed FAQ/document RAG and long-term memory, routes across LLM providers with LiteLLM failover, debounces burst messages, and executes pluggable tool modules.
- **Operator Admin Panel** (`admin/`) gives teams a live web console to configure agents and personas, curate knowledge bases, scan WhatsApp QR codes, capture leads, and take over conversations in real time.
- **Live Voice Worker** (`core/app/services/voice_agent.py`) connects incoming WhatsApp Cloud API calls through LiveKit Cloud to **Gemini Live** with full access to the agent's instructions, history, and tools.

---

## Features

### AI Agent & Multi-Provider Orchestration
- **LangGraph Agent Runtime**: Built on LangChain / LangGraph (`create_agent`) with automatic tool discovery, per-agent tool filtering, and fault-tolerant tool error recovery.
- **Decoupled Agents & Personas**: Configure agent policies, instructions, tool permissions, and module settings independently from response styles (`Persona`), and assign them per conversation. Changes take effect on the next turn without redeploying.
- **Multi-Provider LLM Failover**: Configure ordered provider profiles and model pools in `core/llm_providers.json` via **LiteLLM** (e.g., Gemini, Groq, OpenRouter, OpenAI, Anthropic, Ollama) with per-model retries, cooldowns, and multi-account API key failover.
- **Multimodal Understanding & STT Fallback**: Native support for inbound images and voice notes when the selected model pool (`vision_models` / `voice_models`) supports them, with automatic Speech-to-Text transcription fallback (Groq Whisper, OpenAI, or compatible endpoints) when using text-only models.
- **Inbound Message Coalescing**: Built-in Postgres-backed debounce worker (`FOR UPDATE SKIP LOCKED`, multi-replica safe, zero external broker required) merges rapid bursts of user messages into a single coherent turn.

### Knowledge, RAG & Long-Term Memory
- **FAQ Knowledge Base (`faq`)**: Curated Q&A entries embedded into `pgvector` on save, retrieved via cosine similarity with configurable `top_k`, `min_similarity`, and optional prompt question-index injection.
- **WhatsApp-to-FAQ Extraction**: Automatically mine resolved WhatsApp conversations from connected WAHA accounts using your configured LLM, review source-linked suggestions, edit answers, translate/output in English, Spanish, Arabic, or source language, and approve directly into FAQ-RAG.
- **Document-RAG (`knowledge`)**: Drag-and-drop upload for `.pdf`, `.docx`, `.txt`, `.md`, and `.html` files (up to 10 MB) with background text extraction, chunking, embedding, live status tracking (`pending` → `processing` → `ready` / `error`), and retrieval preview.
- **Knowledge Groups**: Group specific documents and FAQ entries and bind them to selected agents so each assistant answers only from its authorized knowledge scope.
- **Intelligent Retriever Coexistence**: `faq_search` and `search_documents` guide the agent to cross-check the sibling store on misses or near-misses for grounded answers.
- **Long-Term Contact Memory (`memory`)**: Silent durable fact extraction (`save_memory` with cosine deduplication), contradiction updates (`update_memory`), and forgetting (`forget_memory`) with automatic pre-turn memory injection.
- **Swappable Embeddings & Auto-Indexed pgvector**: Supports Google, OpenAI, and Ollama embeddings with configurable `EMBEDDING_DIM` (default `768`) and automatic HNSW / `halfvec` index selection.

### WhatsApp Channels & Live Voice Calls
- **Managed Self-Hosted WhatsApp (WAHA / GOWS)**: Connect personal or business numbers without Meta Business API approval. Core automatically spins up and manages a private `devlikeapro/waha:gows-2026.10.1` container via Docker Engine, persists sessions in a Docker volume, and displays live **QR codes inside the Admin panel**. Supports multiple independent WhatsApp accounts, `@c.us` and `@lid` identities, media, voice notes, and delivery status tracking.
- **Official WhatsApp Cloud API (`whatsapp/`)**: Stateless **PyWa 4.x** (BSUID-first) gateway supporting text, images, audio, interactive buttons, and 24-hour customer service window error handling (`WINDOW_EXPIRED`).
- **Live WhatsApp Voice Calls**: Handle incoming WhatsApp Cloud API voice calls through **LiveKit Cloud** and **Gemini Live** (`live_models`) with multi-account failover, multilingual detection (English, Arabic, Spanish), tool calling during live calls, and automatic transcript persistence into the chat timeline.

### Human-in-the-Loop & Lead Capture
- **Seamless Human Handoff (`human_handoff`)**: Agents can escalate conversations to human mode—or operators can take over/resume any thread manually from the inbox. While in `human` mode, the AI goes completely silent across all channels.
- **Real-Time Escalation Alerts**: Optional best-effort notifications via webhook (`NOTIFY_WEBHOOK_URL` for Slack/Zapier/n8n) and/or SMTP email (`NOTIFY_EMAIL_TO`).
- **Configurable Lead Capture (`lead_capture`)**: Automatically captures qualified leads into a dedicated `leads` table with operator-configured required fields (`email`, `phone`) and custom `extra_fields`.
- **Media Storage**: Stores inbound/outbound media on local disk by default (`core/.data/media` / Docker volume) or any S3-compatible bucket (AWS S3, Cloudflare R2, DigitalOcean Spaces, Backblaze B2, or bundled **RustFS** via Compose profile).

### Operator Admin Panel (`admin/`)
- **Multilingual UI & RTL Support**: Full localization in **English (`en`)**, **Spanish (`es`)**, and **Arabic (`ar` with RTL layout)**.
- **Customizable Appearance**: Light/dark mode, preset color palettes, and a built-in custom theme palette editor.
- **Unified Operations Console**: Dashboard with live "waiting for human" alert counter, agent/persona builders with auto-generated module settings forms, conversation timeline with inline media & audio playback, leads viewer, and channel management.

---

## Architecture

```mermaid
flowchart LR
    WA["WhatsApp Cloud API"] -->|"Webhooks / Calls"| GW1["whatsapp/ (PyWa)"]
    WAWeb["WhatsApp Web (GOWS)"] <-->|"Private Docker Network"| WAHA["Managed WAHA Container"]
    WAHA -->|"Signed Webhooks"| CORE["core/ (FastAPI + LangGraph)"]
    CORE -->|"Internal Forward"| GW2["whatsapp-waha/"]

    GW1 -->|"POST /ingest"| CORE
    GW2 -->|"POST /ingest"| CORE
    CORE -->|"POST /send"| GW1
    CORE -->|"POST /send"| GW2

    GW1 <-->|"LiveKit Cloud"| VOICE["voice-agent (Gemini Live)"]
    VOICE <-->|"History / Tools"| DB[("PostgreSQL + pgvector")]

    CORE <--> DB
    CORE <-->|"LiteLLM Failover"| LLM["Gemini / Groq / OpenRouter / OpenAI / Ollama"]
    CORE <-->|"Local Disk or S3"| MEDIA["Media Storage"]
    ADMIN["admin/ (React + Vite)"] <-->|"JWT REST API"| CORE
```

### Repository Structure

| Path | Service / Purpose | Default Port | Docs |
| :--- | :--- | :--- | :--- |
| [`core/`](core/) | FastAPI + LangGraph agent core, RAG, memory, tool registry, and WAHA lifecycle manager | `:8090` | [core/README.md](core/README.md) |
| [`admin/`](admin/) | React 19 + TypeScript + Vite + shadcn/ui operator panel | `:3000` (Docker) / `:5191` (dev) | [admin/README.md](admin/README.md) |
| [`whatsapp/`](whatsapp/) | Official WhatsApp Cloud API gateway (PyWa 4.x) + LiveKit call bridge | `:8000` | [whatsapp/README.md](whatsapp/README.md) |
| [`whatsapp-waha/`](whatsapp-waha/) | Self-hosted WhatsApp channel adapter for WAHA (GOWS) | `:8003` | [whatsapp-waha/README.md](whatsapp-waha/README.md) |
| [`docker-compose.yml`](docker-compose.yml) | Full-stack orchestration with optional profiles (`whatsapp`, `voice`, `gateway`, `object-storage`) | — | — |
| [`PRPs/`](PRPs/) | Project planning and feature specifications (e.g. WhatsApp Live Calls) | — | — |

---

## Screenshots

<details open>
<summary><strong>Admin Panel & WhatsApp Previews</strong> (click to collapse)</summary>

| Dashboard & Waiting-for-Human Queue | Agents, Personas & Dynamic Tool Config |
| :---: | :---: |
| ![Dashboard](docs/screenshots/dashboard.png) | ![Agents](docs/screenshots/agents.png) |
| **Conversations Inbox & Human Takeover** | **FAQ Knowledge Base & WhatsApp Extraction** |
| ![Conversations](docs/screenshots/conversations.png) | ![FAQ Extraction](docs/screenshots/faq-extraction.png) |
| **Document-RAG & Knowledge Groups** | **WAHA Multi-Account QR Pairing** |
| ![Knowledge Base](docs/screenshots/knowledge-base.png) | ![Channels WAHA QR](docs/screenshots/channels-waha.png) |

</details>

---

## Quick Start

### Prerequisites
- **Docker** and **Docker Compose** (Docker Engine must be accessible to `core` for managed WAHA WhatsApp containers)
- At least one LLM / Embedding API key (e.g., Gemini, Groq, OpenRouter, OpenAI, or local Ollama)

### 1. Configure Environment & LLM Providers

Copy the example configuration files and add your secrets:

```bash
# Core environment & LLM provider failover config
cp core/.env.example core/.env
cp core/llm_providers.example.json core/llm_providers.json

# Admin environment
cp admin/.env.example admin/.env

# Optional: WhatsApp Cloud API gateway (only needed with --profile whatsapp)
cp whatsapp/.env.example whatsapp/.env
```

Edit `core/.env` and `core/llm_providers.json` to set:
- `JWT_SECRET_KEY` (generate with `openssl rand -hex 32`)
- `INTERNAL_API_KEY` (a shared secret used between `core` and channel gateways)
- Your provider API keys (e.g., `GEMINI_API_KEY`, `GOOGLE_API_KEY`, `GROQ_API_KEY`, etc.)

> **Linux Docker Socket Permission:** The Compose stack mounts `/var/run/docker.sock` into `core` so it can launch managed WAHA containers. If your host's `docker` group ID is not `999`, export `DOCKER_GID=$(getent group docker | cut -d: -f3)` before starting Compose.

### 2. Start the Stack

Start PostgreSQL (`pgvector`), Core, Admin, and the WAHA adapter:

```bash
docker compose up --build -d
```

Optional Docker Compose profiles:

```bash
# Enable official WhatsApp Cloud API gateway
docker compose --profile whatsapp up --build -d

# Enable WhatsApp Cloud API + LiveKit Gemini Live voice call worker
docker compose --profile whatsapp --profile voice up --build -d

# Enable local S3-compatible object storage (RustFS on ports 9000/9001)
STORAGE_BACKEND=s3 docker compose --profile object-storage up --build -d
```

### 3. Create Your First Admin User

```bash
docker compose exec core python scripts/create_admin.py \
  --email admin@example.com \
  --name "Admin" \
  --password "your-strong-password"
```

### 4. Open HALA
- **Admin Panel:** [http://localhost:3000](http://localhost:3000)
- **Core API & Swagger Docs:** [http://localhost:8090/docs](http://localhost:8090/docs)
- **Connect WhatsApp:** Go to **Channels → WhatsApp via WAHA → + Add WhatsApp Account** and scan the QR code from WhatsApp **Linked Devices**.

> **Upgrade Note:** WAHA authentication data is persisted in the `chasqui-waha-sessions` Docker volume. Do not delete that volume when upgrading if you want to keep linked WhatsApp sessions active.

---

## Local Development

You can run each service natively for fast iteration while using Postgres (local or via `docker compose up -d postgres`).

### Core (`:8090`)
```bash
cd core
cp .env.example .env
cp llm_providers.example.json llm_providers.json
uv sync
make migrate
make dev
```

### Admin Panel (`:5191`)
```bash
cd admin
cp .env.example .env
npm install
npm run dev
```

> **UI Preview Without Login:** Run `npm run auth:off` in `admin/` to mint a dev JWT into `.env.local` and browse every page (conversations use local sample data in this mode). Run `npm run auth:on` to re-enable login.

### WhatsApp Cloud API Gateway (`:8000`)
```bash
cd whatsapp
cp .env.example .env
uv sync
make dev
```

### WhatsApp WAHA Gateway (`:8003`)
```bash
cd whatsapp-waha
cp .env.example .env
uv sync
make dev
```

### Running Tests & Evaluations

```bash
# Core tests (auto-creates isolated <postgres_db>_test database with rollback isolation)
cd core && make test

# Real-LLM FAQ vs. Documents routing evaluation
cd core && make eval-routing runs=5

# Admin unit & i18n locale parity tests
cd admin && npm test

# Gateway tests
cd whatsapp && make test
cd whatsapp-waha && make test
```

---

## Extending HALA

HALA discovers self-contained tool modules automatically from [`core/app/modules/`](core/app/modules/). A module can register LangChain tools, SQLModel database tables, JWT-protected `/admin/modules/<name>` API routes, dynamic system prompt fragments, and Pydantic config schemas that automatically render as settings forms in the Admin UI:

```python
# core/app/modules/my_feature/__init__.py
from langchain.tools import ToolRuntime, tool
from app.services.agent_context import TurnContext

@tool
def my_tool(query: str, runtime: ToolRuntime[TurnContext]) -> str:
    """Describe when and how the agent should call this tool."""
    return f"Handled: {query}"

class MyModule:
    name = "my_feature"

    def register_tools(self):
        return [my_tool]

module = MyModule()
```

Reference the shipped modules for full patterns:
- [`core/app/modules/faq/`](core/app/modules/faq/) — pgvector Q&A RAG, admin CRUD, and WhatsApp extraction jobs
- [`core/app/modules/knowledge/`](core/app/modules/knowledge/) — Document extraction, chunking, and Knowledge Groups
- [`core/app/modules/memory/`](core/app/modules/memory/) — Contact memory deduplication and prompt fragment injection
- [`core/app/modules/handoff/`](core/app/modules/handoff/) — Human mode switching, notifications, and lead capture

---

## Service Documentation

- **Core Backend:** [core/README.md](core/README.md) — LLM failover, embeddings, WAHA management, live voice calls, inbound coalescing, media storage, and API reference
- **Admin Frontend:** [admin/README.md](admin/README.md) — Pages, i18n rules (`en`/`es`/`ar`), and design system ([admin/DESIGN.md](admin/DESIGN.md))
- **WhatsApp Cloud Gateway:** [whatsapp/README.md](whatsapp/README.md) — PyWa BSUID setup and Meta Calling API prerequisites
- **WhatsApp WAHA Gateway:** [whatsapp-waha/README.md](whatsapp-waha/README.md) — GOWS setup, HMAC security, deduplication, and `@lid` identity handling

---

## License

HALA is open-source software licensed under the [Apache-2.0 License](core/LICENSE).
