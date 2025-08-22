**1. What this service does (high level):**

- Computes dense vector embeddings for lists of texts using a Hugging Face transformer model (default: `intfloat/multilingual-e5-small`).
- Exposes a FastAPI endpoint `POST /embeddings` that accepts `{ "texts": [...] }` and returns embeddings as lists of floats.
- Supports optional bearer-token authentication via the `Authorization` header when `API_TOKEN` is set.
- Provides a lightweight Python library interface to embed texts directly in Python without running the web service.

The embeddings can be used for personalized news ranking, semantic search, clustering, or nearest-neighbor retrieval.

---

**2. Library usage (use in another project):**

Install (from source path or your VCS):

```bash
pip install -U /path/to/meridian/services/meridian-ml-service
# or
pip install "git+https://your.git.host/your-org/meridian-ml-service.git@main"
```

Basic usage:

```python
from meridian_ml_service import embed_texts, MeridianEmbedder

# One-off call
emb = embed_texts([
    "OpenAI released a new model.",
    "The stock market rallied today.",
], e5_prefix="query: ")

# Reusable instance (keeps the model in memory)
embedder = MeridianEmbedder(e5_prefix="query: ")
batch_emb = embedder.embed([
    "Sports news headline",
    "Technology news headline",
])
```

Configuration:
- Set `EMBEDDING_MODEL_NAME` to override the default model. You can also pass `model_name` to `embed_texts` or `MeridianEmbedder`.
- E5 models benefit from prefixes like `"query: "` or `"passage: "`.

---

**3. Development Workflow & VS Code:**

- **Setup:**
  1.  Install `uv`: Follow instructions at [https://github.com/astral-sh/uv](https://github.com/astral-sh/uv)
  2.  Create a virtual environment: `uv venv` (creates `.venv`)
  3.  Activate it: `source .venv/bin/activate`
  4.  Install dependencies: `uv pip install -e .[dev]` (Installs package in editable mode + dev deps)
  5.  Copy `.env.example` to `.env` if needed for local settings.
- **Running Locally (service):**
  `uvicorn meridian_ml_service.main:app --reload --host 0.0.0.0 --port 8080`
- **Linting/Formatting:**
  `uv run ruff check . --fix`
  `uv run ruff format .`
- **Type Checking:**
  `uv run mypy src/`
- **VS Code:**
  1.  Install the official **Python** extension (Microsoft).
  2.  Install the **Ruff** extension (Astral Software). Configure it to use `ruff format` on save if desired.
  3.  Install the **Mypy Type Checker** extension (Microsoft).
  4.  Ensure VS Code detects and uses the `.venv` virtual environment. Your editor should now show linting/formatting/type errors inline.

---

**4. REST API quick reference:**

- `GET /` → health info
- `GET /ping` → `{"pong": true}`
- `POST /embeddings` → body: `{ "texts": ["string", ...] }` returns `{ "embeddings": [[float, ...], ...], "model_name": "..." }`
  - Optional header: `Authorization: Bearer <API_TOKEN>` if configured

---

**5. Building and installing locally as a package:**

```bash
# From repository root of this service
pip install -U build
python -m build
pip install dist/meridian_ml_service-*.whl
```

This project uses a `src/` layout and is configured for `setuptools`. You can also install in editable mode for development:

```bash
pip install -e .[dev]
```
