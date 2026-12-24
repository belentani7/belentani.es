# db.py — constructor SQLite del perfil integro + constelación determinista.
#
# `build()` extrae las fuentes del repo, crea data/belentani.db (sqlite3
# stdlib, sin ORM) y deriva las estrellas/aristas de la constelación con
# posiciones SHA-256(id) — deterministas: misma fuente, mismos artefactos.

from __future__ import annotations

import hashlib
import json
import math
import os
import sqlite3
import tempfile

from . import extract

DB_DEFAULT = os.path.join("data", "belentani.db")
SCHEMA_PATH = os.path.join(os.path.dirname(__file__), "schema.sql")

KIND_COLORS = {
    "chapter": "#ff073a",
    "appendix": "#d4af37",
    "system": "#ff073a",
    "world": "#4de8e0",
    "track": "#f2e8ef",
}
HEX_OK = lambda c: isinstance(c, str) and len(c) == 7 and c[0] == "#" and all(ch in "0123456789abcdefABCDEF" for ch in c[1:])


def _hash_pos(star_id: str) -> tuple[float, float, float]:
    """Disco galáctico determinista en [-1, 1]^3 (y achatado en y)."""
    digest = hashlib.sha256(star_id.encode("utf-8")).digest()
    angle = (int.from_bytes(digest[0:4], "big") / 0xFFFFFFFF) * math.tau
    radius = 0.18 + 0.78 * (int.from_bytes(digest[4:8], "big") / 0xFFFFFFFF)
    z = (int.from_bytes(digest[8:12], "big") / 0xFFFFFFFF) * 0.7 - 0.35
    return round(math.cos(angle) * radius, 6), round(math.sin(angle) * radius * 0.62, 6), round(z, 6)


def _constellation_rows(data: dict) -> tuple[list[tuple], list[tuple]]:
    stars: list[tuple] = []
    edges: list[tuple] = []
    chapter_ids: list[str] = []

    for ch in data["chapters"]:
        kind = "appendix" if ch["kind"] == "appendix" else "chapter"
        sid = f"{kind}:{ch['id']}"
        if kind == "chapter":
            chapter_ids.append(sid)
        x, y, z = _hash_pos(sid)
        stars.append((sid, ch["name"], kind, x, y, z, 3.2 if kind == "chapter" else 2.4,
                      KIND_COLORS[kind], "chapters", ch["id"],
                      json.dumps({"scene": ch["scene"], "ord": ch["ord"]}, ensure_ascii=False)))

    for prev, nxt in zip(chapter_ids, chapter_ids[1:]):
        edges.append((prev, nxt, "chapter-chain"))

    for sy in data["systems"]:
        sid = f"system:{sy['id']}"
        color = sy["color"] if HEX_OK(sy["color"]) else KIND_COLORS["system"]
        stars.append((sid, sy["name"], "system", sy["pos_x"], sy["pos_y"], 0.0,
                      2.0 + float(sy["size"] or 1.0), color, "systems", sy["id"],
                      json.dumps({"panel": sy["panel"], "tag": sy["tag"]}, ensure_ascii=False)))

    known_chapters = {f"chapter:{c['id']}" for c in data["chapters"]} | {f"appendix:{c['id']}" for c in data["chapters"]}
    for w in data["worlds"]:
        sid = f"world:{w['id']}"
        x, y, z = _hash_pos(sid)
        color = w["accent"] if HEX_OK(w["accent"]) else KIND_COLORS["world"]
        stars.append((sid, w["name"], "world", x, y, z, 2.0, color, "worlds", w["id"],
                      json.dumps({"kind": w["kind"], "role": w["role"]}, ensure_ascii=False)))
        try:
            stations = json.loads(w["station_ids"] or "[]")
        except (TypeError, ValueError):
            stations = []
        for st in stations:
            dst = f"chapter:{st}"
            if dst in known_chapters:
                edges.append((sid, dst, "station"))

    for rec in data["recordings"]:
        sid = f"track:{rec['id']}"
        x, y, z = _hash_pos(sid)
        stars.append((sid, rec["title"], "track", x, y, z, 1.8, KIND_COLORS["track"],
                      "recordings", rec["id"],
                      json.dumps({"status": rec["status"]}, ensure_ascii=False)))
        if chapter_ids:
            edges.append((chapter_ids[0], sid, "origin"))

    return stars, edges


def _collect(repo: str) -> dict:
    return {
        "artist": extract.artist(repo),
        "routes": extract.routes(repo),
        "systems": extract.galaxy_systems(repo),
        "chapters": extract.judas_chapters(repo),
        "worlds": extract.worlds(repo),
        "sections": extract.sections(repo),
        "nav_links": extract.nav_links(repo),
        "recordings": extract.recordings(repo),
        "tools": extract.tools_inventory(repo),
        "webgl_modules": extract.webgl_modules(repo),
    }


def build(repo: str, db_path: str | None = None) -> str:
    repo = os.path.abspath(repo)
    if db_path is None:
        db_path = os.path.join(repo, DB_DEFAULT)
    os.makedirs(os.path.dirname(db_path), exist_ok=True)
    data = _collect(repo)
    stars, edges = _constellation_rows(data)

    if os.path.exists(db_path):
        os.remove(db_path)
    conn = sqlite3.connect(db_path)
    try:
        with open(SCHEMA_PATH, encoding="utf-8") as fh:
            conn.executescript(fh.read())
        a = data["artist"]
        conn.execute(
            "INSERT INTO artist VALUES (1,?,?,?,?,?,?)",
            (a["name"], a["alternate_name"], a["url"], a["description"], a["genre"], a["same_as"]),
        )
        conn.executemany("INSERT INTO routes VALUES (?,?,?,?,?,?,?)",
                         [(r["route"], r["source_file"], r["grp"], r["is_api"], r["is_dynamic"], r["uses_webgl"], r["lines"]) for r in data["routes"]])
        conn.executemany("INSERT INTO systems VALUES (?,?,?,?,?,?,?,?,?,?,?)",
                         [(s["id"], s["name"], s["kind"], s["tag"], s["blurb"], s["color"], s["pos_x"], s["pos_y"], s["size"], s["panel"], s["url"]) for s in data["systems"]])
        conn.executemany("INSERT INTO chapters VALUES (?,?,?,?,?,?,?,?)",
                         [(c["id"], c["name"], c["symbol"], c["lore"], c["audio"], c["scene"], c["kind"], c["ord"]) for c in data["chapters"]])
        conn.executemany("INSERT INTO worlds VALUES (?,?,?,?,?,?,?,?,?)",
                         [(w["id"], w["name"], w["kind"], w["role"], w["blurb"], w["url"], w["href"], w["accent"], w["station_ids"]) for w in data["worlds"]])
        conn.executemany("INSERT INTO sections VALUES (?,?,?,?)",
                         [(s["id"], s["title"], s["description"], s["buttons"]) for s in data["sections"]])
        conn.executemany("INSERT INTO nav_links VALUES (?,?,?,?)",
                         [(n["target"], n["label"], n["type"], n["declared_exists"]) for n in data["nav_links"]])
        conn.executemany("INSERT INTO recordings VALUES (?,?,?,?,?,?,?)",
                         [(r["id"], r["title"], r["status"], r["year"], r["role"], r["url"], r["raw"]) for r in data["recordings"]])
        conn.executemany("INSERT INTO tools VALUES (?,?,?,?)",
                         [(t["path"], t["language"], t["lines"], t["has_main"]) for t in data["tools"]])
        conn.executemany("INSERT INTO webgl_modules VALUES (?,?,?)",
                         [(m["path"], m["markers"], m["lines"]) for m in data["webgl_modules"]])
        conn.executemany("INSERT INTO constellation VALUES (?,?,?,?,?,?,?,?,?,?,?)", stars)
        conn.executemany("INSERT INTO constellation_edges VALUES (?,?,?)", edges)

        counts = {
            f"count_{t}": len(data[t])
            for t in ("routes", "systems", "chapters", "worlds", "sections",
                      "nav_links", "recordings", "tools", "webgl_modules")
        }
        counts["count_constellation"] = len(stars)
        counts["count_constellation_edges"] = len(edges)
        meta = {"schema_version": "1", "generator": "python3 -m tools.perfil build", **{k: str(v) for k, v in counts.items()}}
        conn.executemany("INSERT INTO meta VALUES (?,?)", sorted(meta.items()))
        conn.commit()
    finally:
        conn.close()
    return db_path


def _constellation(repo: str) -> tuple[list[tuple], list[tuple]]:
    """Estrellas/aristas derivadas sin depender de la BD commiteada."""
    fd, tmp = tempfile.mkstemp(suffix=".db")
    os.close(fd)
    try:
        build(repo, db_path=tmp)
        conn = sqlite3.connect(tmp)
        try:
            stars = conn.execute(
                "SELECT star_id,label,kind,x,y,z,size,color,ref_table,ref_id,meta FROM constellation ORDER BY star_id"
            ).fetchall()
            # ORDER BY star_id daría otro orden; el orden canónico es el de
            # inserción (rowid), estable para diffs:
            stars = conn.execute(
                "SELECT star_id,label,kind,x,y,z,size,color,ref_table,ref_id,meta FROM constellation ORDER BY rowid"
            ).fetchall()
            edges = conn.execute("SELECT src,dst,kind FROM constellation_edges ORDER BY rowid").fetchall()
            return stars, edges
        finally:
            conn.close()
    finally:
        if os.path.exists(tmp):
            os.remove(tmp)
