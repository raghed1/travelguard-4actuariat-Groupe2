"""Staff-facing snapshots of the latest rule-based assessment per record."""
import json
import os
import sqlite3
from contextlib import closing

DB = os.getenv("ASSESSMENTS_DB", "assessments.sqlite3")


def initialize():
    with closing(sqlite3.connect(DB)) as db:
        db.execute("""CREATE TABLE IF NOT EXISTS assessments (
            kind TEXT NOT NULL, source_id INTEGER NOT NULL, payload TEXT NOT NULL,
            assessed_at TEXT DEFAULT CURRENT_TIMESTAMP, PRIMARY KEY(kind, source_id))""")


def save(kind, result):
    source = result[kind + "Id"]
    score = result["riskScore"]
    level = result["riskLevel"]
    reasons = result.get("reasons") or ["Aucun seuil de majoration atteint."]
    advice = result.get("recommendations") or ["Vérifier les garanties et la franchise du contrat."]
    if kind == "claim":
        score = round(score * 100, 2)
        reasons = ["Montant demandé divisé par 10 000, plafonné à 100 %. Aucun autre facteur pris en compte."]
        advice = ["Contrôler les justificatifs et le plafond avant toute décision."
                  if level != "LOW" else "Suivre la procédure de vérification habituelle."]
    payload = json.dumps(dict(score=score, level={"FAIBLE": "LOW", "MOYEN": "MEDIUM",
                         "ELEVE": "HIGH"}.get(level, level), reasons=reasons, advice=advice))
    with closing(sqlite3.connect(DB, timeout=10)) as db, db:
        db.execute("""INSERT INTO assessments(kind,source_id,payload) VALUES(?,?,?)
            ON CONFLICT(kind,source_id) DO UPDATE SET payload=excluded.payload,
            assessed_at=CURRENT_TIMESTAMP WHERE payload != excluded.payload""", (kind, source, payload))


def recent():
    with closing(sqlite3.connect(DB)) as db:
        return [dict(kind=k, id=i, date=t.replace(" ", "T") + "Z", **json.loads(p))
                for k, i, p, t in db.execute("""SELECT kind,source_id,payload,assessed_at
                    FROM assessments ORDER BY assessed_at DESC, rowid DESC LIMIT 100""")]
