"""Generate local-only credentials without printing them or overwriting an existing file."""

import base64
import os
import secrets
from pathlib import Path

root = Path(__file__).resolve().parents[1]
template = (root / ".env.example").read_text(encoding="utf8")
values = {
    "POSTGRES_PASSWORD": secrets.token_urlsafe(32),
    "POSTGRES_ADMIN_PASSWORD": secrets.token_urlsafe(32),
    "INTEGRATION_KEY": base64.urlsafe_b64encode(secrets.token_bytes(32)).decode(),
}
for name, value in values.items():
    template = template.replace(f"{name}=\n", f"{name}={value}\n")

with os.fdopen(os.open(root / ".env", os.O_WRONLY | os.O_EXCL | os.O_CREAT, 0o600), "w") as f:
    f.write(template)
print("Created .env for local development. Keep this file private.")
