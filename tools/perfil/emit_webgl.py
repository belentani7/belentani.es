# emit_webgl.py — emite los artefactos de la constelación WebGL del perfil.
#
# Salidas (committeadas, offline-first — la página funciona sin build):
#   data/perfil-constelacion.json   fuente canónica (también la lee el kernel Java)
#   data/perfil-constelacion.csv    misma data en CSV (parser trivial en Java)
#   public/constelacion-data.js     variable global para public/constelacion.html
#
# Regenerar con: python3 -m tools.perfil build

from __future__ import annotations

import csv
import io
import json
import os
from typing import Any

from . import db as dbmod

JSON_PATH = os.path.join("data", "perfil-constelacion.json")
CSV_PATH = os.path.join("data", "perfil-constelacion.csv")
JS_PATH = os.path.join("public", "constelacion-data.js")

HEADER_NOTE = (
    "GENERADO por python3 -m tools.perfil build — no editar a mano; "
    "la fuente es src/lib/*.ts + public/discography.json"
)


def collect(repo: str) -> dict[str, Any]:
    stars, edges = dbmod._constellation(repo)
    return {
        "note": HEADER_NOTE,
        "repo": "belentani.es",
        "schema": 1,
        "stars": [
            {
                "id": s[0],
                "label": s[1],
                "kind": s[2],
                "x": s[3],
                "y": s[4],
                "z": s[5],
                "size": s[6],
                "color": s[7],
                "ref_table": s[8],
                "ref_id": s[9],
                "meta": json.loads(s[10]) if s[10] else {},
            }
            for s in stars
        ],
        "edges": [{"src": e[0], "dst": e[1], "kind": e[2]} for e in edges],
    }


def render_json(data: dict[str, Any]) -> str:
    return json.dumps(data, ensure_ascii=False, indent=2, sort_keys=False) + "\n"


def render_csv(data: dict[str, Any]) -> str:
    buf = io.StringIO()
    writer = csv.writer(buf, lineterminator="\n")
    writer.writerow(["star_id", "label", "kind", "x", "y", "z", "size", "color", "ref_table", "ref_id"])
    for s in data["stars"]:
        writer.writerow([s["id"], s["label"], s["kind"], s["x"], s["y"], s["z"], s["size"], s["color"], s["ref_table"], s["ref_id"]])
    return buf.getvalue()


def render_js(data: dict[str, Any]) -> str:
    # Sin timestamp: artefacto determinista para diffs limpios.
    payload = json.dumps(data, ensure_ascii=False, separators=(",", ":"), sort_keys=True)
    return (
        "/* GENERATED — python3 -m tools.perfil build. No editar a mano. */\n"
        "window.__PERFIL_CONSTELACION__ = "
        + payload
        + ";\n"
    )


def _artifacts(repo: str) -> list[tuple[str, str]]:
    data = collect(repo)
    return [
        (JSON_PATH, render_json(data)),
        (CSV_PATH, render_csv(data)),
        (JS_PATH, render_js(data)),
    ]


def emit(repo: str) -> list[str]:
    written: list[str] = []
    for rel, content in _artifacts(repo):
        path = os.path.join(repo, rel)
        os.makedirs(os.path.dirname(path), exist_ok=True)
        old = None
        if os.path.exists(path):
            with open(path, encoding="utf-8") as fh:
                old = fh.read()
        if old != content:
            with open(path, "w", encoding="utf-8") as fh:
                fh.write(content)
            written.append(rel)
    return written


def drift(repo: str) -> list[str]:
    """Lista de artefactos cuyo contenido difiere de la regeneración."""
    stale: list[str] = []
    for rel, content in _artifacts(repo):
        path = os.path.join(repo, rel)
        if not os.path.exists(path):
            stale.append(rel)
            continue
        with open(path, encoding="utf-8") as fh:
            if fh.read() != content:
                stale.append(rel)
    return stale
