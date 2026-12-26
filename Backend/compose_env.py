"""Generate local Compose credentials once, preserving existing values and volumes."""
import os
from pathlib import Path
import secrets

keys = (
    "CONFIG_SERVER_PASSWORD", "KC_ADMIN_PASSWORD", "RABBIT_PASSWORD",
    "VOYAGE_PASSWORD", "ASSURANCE_PASSWORD", "INDEMNISATION_PASSWORD",
    "MONGO_ADMIN_PASSWORD", "CLAIMS_PASSWORD",
)
path = Path(__file__).resolve().parent.parent / ".env"
existing = path.read_text(encoding="utf-8") if path.exists() else ""
defined = {line.partition("=")[0].strip() for line in existing.splitlines()}
missing = [key for key in keys if key not in defined]
if missing:
    with os.fdopen(os.open(path, os.O_WRONLY | os.O_CREAT | os.O_APPEND, 0o600), "a") as env:
        if existing and not existing.endswith("\n"):
            env.write("\n")
        for key in missing:
            env.write(f"{key}={secrets.token_hex(24)}\n")
print(f"Compose credentials ready in {path.name} ({len(missing)} generated).")
