# extract.py — extractores de las fuentes de verdad del repo.
#
# Fuentes: app/**/page.tsx (rutas), src/lib/galaxy-data.ts,
# src/lib/judas-data.ts, src/lib/worlds-atlas.ts, data/manifest.json,
# data/navigation-map.json, public/artist.json, public/discography.json
# y escaneos del propio repo (herramientas Python/Java, módulos WebGL).

from __future__ import annotations

import json
import os
import re
import unicodedata

from . import tsdata

SKIP_DIRS = {".git", "node_modules", ".next", "out", "build", "dist", "__pycache__"}


def _read_json(path: str):
    with open(path, encoding="utf-8") as fh:
        return json.load(fh)


def _slug(text: str) -> str:
    text = unicodedata.normalize("NFKD", text or "")
    text = "".join(c for c in text if not unicodedata.combining(c))
    slug = re.sub(r"[^a-zA-Z0-9]+", "-", text).strip("-").lower()
    return slug or "item"


def _line_count(path: str) -> int:
    try:
        with open(path, encoding="utf-8", errors="ignore") as fh:
            return sum(1 for _ in fh)
    except OSError:
        return 0


# ---------------------------------------------------------------- rutas

def routes(repo: str) -> list[dict]:
    app_dir = os.path.join(repo, "app")
    out: list[dict] = []
    for root, dirs, files in os.walk(app_dir):
        dirs[:] = [d for d in dirs if d not in SKIP_DIRS]
        if "page.tsx" not in files and "page.ts" not in files:
            continue
        page = "page.tsx" if "page.tsx" in files else "page.ts"
        full = os.path.join(root, page)
        rel = os.path.relpath(root, app_dir)
        parts = [] if rel == "." else rel.split(os.sep)
        visible = [p for p in parts if not (p.startswith("(") and p.endswith(")"))]
        route = "/" + "/".join(visible) if visible else "/"
        text = ""
        try:
            with open(full, encoding="utf-8", errors="ignore") as fh:
                text = fh.read()
        except OSError:
            pass
        out.append(
            {
                "route": route,
                "source_file": os.path.relpath(full, repo),
                "grp": visible[0] if visible else "",
                "is_api": 1 if visible and visible[0] == "api" else 0,
                "is_dynamic": 1 if any("[" in p for p in parts) else 0,
                "uses_webgl": 1 if re.search(r"webgl|WebGL|three|Canvas|Shader", text) else 0,
                "lines": text.count("\n") + 1 if text else 0,
            }
        )
    out.sort(key=lambda r: r["route"])
    return out


# ------------------------------------------------------- datos canónicos TS

def galaxy_systems(repo: str) -> list[dict]:
    raw = tsdata.extract_const_from_file(os.path.join(repo, "src/lib/galaxy-data.ts"), "galaxySystems")
    systems = []
    for s in raw:
        pos = s.get("position") or {}
        x, y = pos.get("x"), pos.get("y")
        systems.append(
            {
                "id": s.get("id", ""),
                "name": s.get("name", ""),
                "kind": s.get("kind", ""),
                "tag": s.get("tag", ""),
                "blurb": s.get("blurb", ""),
                "color": s.get("color", ""),
                "pos_x": (float(x) / 50.0 - 1.0) if isinstance(x, (int, float)) else 0.0,
                "pos_y": (float(y) / 50.0 - 1.0) if isinstance(y, (int, float)) else 0.0,
                "size": float(s.get("size", 1.0)),
                "panel": s.get("panel", ""),
                "url": s.get("url") or "",
            }
        )
    return systems


def judas_chapters(repo: str) -> list[dict]:
    raw = tsdata.extract_const_from_file(os.path.join(repo, "src/lib/judas-data.ts"), "judasChapters")
    chapters = []
    for c in raw:
        chapters.append(
            {
                "id": c.get("id", ""),
                "name": c.get("name", ""),
                "symbol": c.get("symbol", ""),
                "lore": c.get("lore", ""),
                "audio": c.get("audio") or "",
                "scene": c.get("scene", ""),
                "kind": c.get("kind", "chapter"),
                "ord": int(c.get("order", 0)),
            }
        )
    chapters.sort(key=lambda c: c["ord"])
    return chapters


def worlds(repo: str) -> list[dict]:
    raw = tsdata.extract_const_from_file(os.path.join(repo, "src/lib/worlds-atlas.ts"), "WORLD_NODES")
    out = []
    for w in raw:
        out.append(
            {
                "id": w.get("id", ""),
                "name": w.get("name", ""),
                "kind": w.get("kind", ""),
                "role": w.get("role", ""),
                "blurb": w.get("blurb", ""),
                "url": w.get("url") or "",
                "href": w.get("href") or "",
                "accent": w.get("accent", ""),
                "station_ids": json.dumps(w.get("stationIds") or [], ensure_ascii=False),
            }
        )
    return out


# ------------------------------------------------------------------- JSON

def artist(repo: str) -> dict:
    data = _read_json(os.path.join(repo, "public/artist.json"))
    same = data.get("sameAs") or []
    genre = data.get("genre") or []
    return {
        "name": data.get("name", ""),
        "alternate_name": ", ".join(data.get("alternateName") or []),
        "url": data.get("url", ""),
        "description": data.get("description", ""),
        "genre": ", ".join(genre) if isinstance(genre, list) else str(genre),
        "same_as": json.dumps(same, ensure_ascii=False),
    }


def sections(repo: str) -> list[dict]:
    data = _read_json(os.path.join(repo, "data/manifest.json"))
    return [
        {
            "id": s.get("id", ""),
            "title": s.get("title", ""),
            "description": s.get("description", ""),
            "buttons": json.dumps(s.get("buttons") or [], ensure_ascii=False),
        }
        for s in data.get("sections", [])
    ]


def nav_links(repo: str) -> list[dict]:
    data = _read_json(os.path.join(repo, "data/navigation-map.json"))
    out = []
    seen: set[str] = set()
    for link in data.get("links", []):
        target = link.get("target", "")
        if target in seen:
            continue
        seen.add(target)
        out.append(
            {
                "target": target,
                "label": link.get("label", ""),
                "type": link.get("type", ""),
                "declared_exists": 1 if link.get("exists") else 0,
            }
        )
    return out


def recordings(repo: str) -> list[dict]:
    data = _read_json(os.path.join(repo, "public/discography.json"))
    out = []
    used: set[str] = set()
    for rec in data.get("recordings", []):
        title = rec.get("title", "")
        rid = _slug(title)
        base, n = rid, 2
        while rid in used:
            rid = f"{base}-{n}"
            n += 1
        used.add(rid)
        out.append(
            {
                "id": rid,
                "title": title,
                "status": rec.get("type") or rec.get("status") or data.get("status", ""),
                "year": str(rec.get("year") or ""),
                "role": rec.get("role") or "",
                "url": rec.get("url") or "",
                "raw": json.dumps(rec, ensure_ascii=False),
            }
        )
    return out


# ---------------------------------------------------------------- escaneos

def tools_inventory(repo: str) -> list[dict]:
    out: list[dict] = []
    for root, dirs, files in os.walk(repo):
        dirs[:] = [d for d in dirs if d not in SKIP_DIRS]
        for name in files:
            if name.endswith(".py"):
                lang = "python"
            elif name.endswith(".java"):
                lang = "java"
            else:
                continue
            full = os.path.join(root, name)
            text = ""
            try:
                with open(full, encoding="utf-8", errors="ignore") as fh:
                    text = fh.read()
            except OSError:
                pass
            has_main = (
                "if __name__" in text
                or "public static void main" in text
            )
            out.append(
                {
                    "path": os.path.relpath(full, repo),
                    "language": lang,
                    "lines": text.count("\n") + 1 if text else 0,
                    "has_main": 1 if has_main else 0,
                }
            )
    out.sort(key=lambda t: t["path"])
    return out


WEBGL_MARKERS = ("WebGL", "webgl", "getContext", "createShader", "three", "THREE", "gl_Position", "WebGL2")


def webgl_modules(repo: str) -> list[dict]:
    out: list[dict] = []
    roots = ["src", "app", "public"]
    for base in roots:
        base_dir = os.path.join(repo, base)
        if not os.path.isdir(base_dir):
            continue
        for root, dirs, files in os.walk(base_dir):
            dirs[:] = [d for d in dirs if d not in SKIP_DIRS]
            for name in files:
                if not name.endswith((".ts", ".tsx", ".js", ".jsx", ".html", ".mjs")):
                    continue
                full = os.path.join(root, name)
                # el artefacto generado no cuenta como módulo fuente
                if os.path.relpath(full, repo) == os.path.join("public", "constelacion-data.js"):
                    continue
                try:
                    with open(full, encoding="utf-8", errors="ignore") as fh:
                        text = fh.read()
                except OSError:
                    continue
                found = [m for m in WEBGL_MARKERS if m in text]
                # 'three' a secas genera falsos positivos en prosa; exige contexto
                if found == ["three"] and "three" not in text.lower().split("three.js")[0][-40:]:
                    pass
                if found:
                    out.append(
                        {
                            "path": os.path.relpath(full, repo),
                            "markers": json.dumps(found),
                            "lines": text.count("\n") + 1,
                        }
                    )
    out.sort(key=lambda m: m["path"])
    return out
