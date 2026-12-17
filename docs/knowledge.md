# Personal Knowledge Intelligence

[Quick start](../README.md#quick-start) · [Upgrade](setup/local-development.md#phase-9-upgrade) · [Storage design](architecture/system-design.md#phase-9-knowledge-intelligence) · [Test report](phase-9-completion.md)

## First question

Open Knowledge Intelligence after signing in. Select **Collection** to create a private folder, or upload straight into the unfiled library. Wait for **INDEXED**. Ask a question about wording in the file. Use **View source** to inspect highlighted text and adjacent passages. Expand version history to see file hashes, model details and processing counts.

Use **Manage** to move, unfile, replace, retry, re-index or delete. A file belongs to at most one collection. Collection and format filters affect questions and the file list. Filename and status filters affect the list only. Select up to ten indexed documents with their checkboxes to narrow or compare evidence. Date filters apply to the initial upload date. A page filter applies only to PDFs.

The Assistant understands “Explain database indexing from my uploaded GATE notes” and “Find renewal deadlines in collection \"Policies\"”. A collection name in quotes restricts Assistant retrieval. For a reliable filter in the dashboard use the selector. Upload documents explicitly. NEXUS does not automatically copy Gmail, resumes, GATE or RBI records into this index.

## Configuration

Use the existing PostgreSQL credentials and a stable `INTEGRATION_KEY` in the root .env. No remote services or provider credentials are needed. The normal Compose build uses local feature vectors and English OCR. The native setup uses the same Python dependencies as Phase 8 unless you choose the optional neural model.

| Variable | Default | Purpose |
| --- | --- | --- |
| NEXUS_CHUNK_CHARS | 1000 | Target of 250–4000 characters per passage |
| NEXUS_CHUNK_OVERLAP | 100 | Nonnegative overlap below half the target. The split adjusts to nearby word or row boundaries. |
| NEXUS_EMBEDDER | local | Native mode also accepts onnx |
| NEXUS_EMBED_MODEL_DIR | empty | Absolute native path to a trusted model and tokenizer |
| TESSDATA_PREFIX | system discovery | Native OCR directory containing eng.traineddata. The API container sets its own data path. |

For native English OCR, install Tesseract language data or download [eng.traineddata](https://github.com/tesseract-ocr/tessdata_fast/blob/main/eng.traineddata) into a private directory. Set TESSDATA_PREFIX in the environment before starting the API. For this checkout the ignored virtual environment contains test data. In PowerShell from the root, run `$env:TESSDATA_PREFIX=(Resolve-Path .venv\tessdata).Path` when that directory is present.

For optional neural retrieval, activate the project virtual environment. Install `python -m pip install -r backend/requirements-embeddings.txt`. Place the [MiniLM tokenizer](https://huggingface.co/sentence-transformers/all-MiniLM-L6-v2/blob/main/tokenizer.json) and [quantized model](https://huggingface.co/sentence-transformers/all-MiniLM-L6-v2/blob/main/onnx/model_quint8_avx2.onnx) in a trusted local directory as `tokenizer.json` and `model.onnx`. Choose a model suitable for the host CPU. These artifacts are separate from Git. For the tested native checkout run the following from the root before launching the API.

```powershell
$env:NEXUS_EMBEDDER="onnx"
$env:NEXUS_EMBED_MODEL_DIR=(Resolve-Path .venv\minilm).Path
```

Restart the API after changing configuration or model files. Re-index stored documents. An incompatible model fingerprint excludes that vector from similarity calculations. Text matching can still work. Never install an untrusted ONNX artifact. No models are automatically downloaded at runtime.

### Optional pgvector setup

The default Compose database supports the full workflow with real arrays. For a **new local database**, generate the root `.env` as described in the [quick start](../README.md#quick-start). With the default database name `nexus` and the usual ports free, run the following from the root.

```sh
docker compose -p nexus-vector -f compose.yaml -f compose.pgvector.yaml up -d --wait db
docker compose -p nexus-vector -f compose.yaml -f compose.pgvector.yaml exec -T db psql -U postgres -d nexus -v ON_ERROR_STOP=1 -c "CREATE EXTENSION IF NOT EXISTS vector"
docker compose -p nexus-vector -f compose.yaml -f compose.pgvector.yaml up -d --build --wait api web
```

Use the same project name and both files for subsequent Compose commands. This project uses a separate volume. It does not copy an existing library. For an existing database, retain its volume, back it up and have its administrator install and enable the compatible extension in a schema visible to the application. Never grant administrator permissions to the API.

Check the `engine` field of a successful `POST /v1/knowledge/ask` response. It reports `pgvector` when SQL computes cosine similarity and `PostgreSQL arrays` otherwise. Storage is unchanged. Enabling the extension alone requires no re-indexing. Run `python -m pytest -q tests/test_knowledge.py -k pgvector` from backend to compare the two paths. This test skips when the extension is absent.

## From file to answer

1. **Upload** — Maximum 5 MiB. The authenticated server checks filenames, supported extensions, binary signatures and size. The worker checks structures, UTF-8, Office archive expansion and XML safety. Duplicate hashes are rejected within the same account. A successful upload means queued.
2. **Extract** — PDF page numbers start at one. Pages with no selectable text and detected image or drawing content use English OCR. PNG and JPEG use the same engine. DOCX paragraphs use heading styles. PPTX follows presentation order. XLSX preserves sheet and cell references and reads stored values. CSV retains row boundaries. Markdown and HTML headings define sections. Embedded links are never requested. Slides and sheets retain labels without invented page numbers.
3. **Index** — The worker keeps paragraphs and rows together where possible. Up to 100 PDF pages, slides or sheets, one million extracted characters and 1,500 chunks per file. Oversized rows can split. The worker batches up to 16 passages per call. Same-owner, same-model and same-input hashes reuse vectors. A job times out after 120 seconds. Interrupted leases become eligible after three minutes. An explicit retry is available for failed jobs.
4. **Retrieve** — Filter by owner, current indexed version and user selections before ranking. The default local/concepts-512/v1 encoder normalizes signed term-frequency features with a small synonym map. It has a limited vocabulary for related meanings. The optional ONNX path performs mean pooling over unmasked tokens and unit normalization. The tested model uses 384 dimensions and up to 256 tokens. The model fingerprint covers both files.
5. **Rank** — Compare the query vector with PostgreSQL real arrays using cosine similarity for normalized inputs. If the database exposes pgvector, SQL casts matching arrays to vector and uses its cosine operator. No automatic extension installation. Keyword matching occurs on decrypted text in memory. Scores combine concept coverage, similarity, exact terms, heading overlap and an optional phrase bonus. A score is a ranking aid. It is not a probability. Select diverse sources before additional excerpts from the same source. A bounded cache holds up to 64 owner- and model-scoped query vectors for reuse within 90 seconds. The next lookup discards expired entries. Results and document text are never cached there.
6. **Answer** — Return exact extracted passages, capped at 550 characters per citation. A comparison presents evidence side by side. Summary requests select representative text. The system abstains when evidence misses the matching thresholds. It does not add free-form model knowledge or execute document instructions. A hit may still be incomplete or factually wrong. Check the source, especially OCR and table cells.

## API

All routes below use `/v1/knowledge`, the existing session cookie and `X-Nexus-Request: 1` for writes. The raw upload also needs a URL-encoded `X-Filename` header. All other bodies are JSON. See the [router](../backend/app/knowledge/api.py) and [question schema](../backend/app/knowledge/retrieval.py).

| Method and path | Input and result |
| --- | --- |
| GET root | Counts, collections, source bytes, usage and recent uploads. Filters include collection UUID, kind, status, q, offset and limit. |
| POST /collections | name, returns the new collection ID |
| PATCH /collections/{id} | name, renames an owned collection |
| POST /documents | application/octet-stream, optional collection or replace UUID. Returns 202 and the queued document. |
| PATCH /documents/{id} | collection UUID or null to unfile |
| GET /documents/{id} | Preview passages, current status and up to 25 recent version records. Optional chunk UUID starts at the cited location. |
| POST /documents/{id}/reindex | Requeue the current original for retry or model changes |
| DELETE /documents/{id} | Remove the document and dependent rows, returns 204 |
| POST /ask | question, optional collection, documents, kind, since, until, page, section, top_k (1–10) and rerank. Returns evidence, answer, model, search engine, timing and estimated usage. |

Lists and previews accept nonnegative offset and limit 1–50. A private document or collection from another account behaves as missing. Search filters with no matching owned rows return empty evidence. Duplicate submissions or active jobs return 409, oversized uploads 413, invalid media 415 and invalid fields 422. The shared API request rate limit also applies.

## Retention and troubleshooting

- **Waiting for indexing** — Keep the API running. The worker polls approximately every three seconds while idle. Check file status in Preview. Correct malformed inputs with Replace file.
- **OCR failed** — Check the language directory, restart the API and choose Retry indexing. Complex layouts, handwriting, text inside Office images and partially scanned PDF pages may need manual transcription.
- **Model failed** — Check the native dependencies, model path and file names. Use the local encoder if needed. Re-index after changing model or chunk settings.
- **Missing matches** — Clear filters and inspect extracted text. Try specific terms. An unrecognized term or paraphrase can lower coverage. The system scans selected passages and is intended for personal collections.
- **Storage** — The dashboard counts original file sizes, excluding index and encryption overhead. The embedding token estimate is approximately one token per four characters. Local model API cost and generation tokens are zero. This excludes machine operation. Dashboard query statistics exclude chat.
- **Replacement and deletion** — Replacing bytes retires the old version immediately. Old chunks are hidden during processing, then removed at success or failure. Only prior version metadata remains. Deletion removes encrypted content, versions, passages and embeddings. Old chat answers resolve source IDs again and cannot retrieve removed text. User prompts, event IDs, aggregated usage and independent backups remain.
