# report.py — reporte Markdown del perfil integro desde la BD SQLite.

from __future__ import annotations

import sqlite3


def render(db_path: str) -> str:
    conn = sqlite3.connect(db_path)
    conn.row_factory = sqlite3.Row
    try:
        def count(table: str) -> int:
            return conn.execute(f"SELECT COUNT(*) FROM {table}").fetchone()[0]

        artist = conn.execute("SELECT * FROM artist WHERE id = 1").fetchone()
        lines: list[str] = []
        lines.append("# Perfil integro — belentani.es")
        lines.append("")
        if artist:
            lines.append(f"**{artist['name']}** — {artist['url']}")
            lines.append("")
            lines.append(artist["description"] or "")
            lines.append("")
        lines.append("## Conteos")
        lines.append("")
        for table in ("routes", "systems", "chapters", "worlds", "sections",
                      "nav_links", "recordings", "tools", "webgl_modules",
                      "constellation", "constellation_edges"):
            lines.append(f"- `{table}`: {count(table)}")
        lines.append("")
        lines.append("## Capítulos JUDAS")
        lines.append("")
        for ch in conn.execute("SELECT ord,id,name,kind,scene FROM chapters ORDER BY ord"):
            lines.append(f"{ch['ord']}. **{ch['name']}** (`{ch['id']}`, {ch['kind']}/{ch['scene']})")
        lines.append("")
        lines.append("## Sistemas de la galaxia")
        lines.append("")
        for sy in conn.execute("SELECT id,name,kind,panel FROM systems ORDER BY id"):
            lines.append(f"- **{sy['name']}** (`{sy['id']}`, {sy['kind']}, panel {sy['panel']})")
        lines.append("")
        lines.append("## Mundos")
        lines.append("")
        for w in conn.execute("SELECT id,name,kind FROM worlds ORDER BY id"):
            lines.append(f"- **{w['name']}** (`{w['id']}`, {w['kind']})")
        lines.append("")
        lines.append("## Grabaciones")
        lines.append("")
        for r in conn.execute("SELECT id,title,status FROM recordings ORDER BY title"):
            lines.append(f"- **{r['title']}** (`{r['id']}`, {r['status']})")
        lines.append("")
        lines.append("## Constelación por tipo")
        lines.append("")
        for row in conn.execute("SELECT kind, COUNT(*) c FROM constellation GROUP BY kind ORDER BY kind"):
            lines.append(f"- {row['kind']}: {row['c']}")
        lines.append("")
        return "\n".join(lines)
    finally:
        conn.close()
