# audit.py — verificación de integridad del perfil integro.
#
# Cada check añade una línea a `checks`; los fallos van a `errors`.
# `python3 -m tools.perfil audit` sale con código 1 si hay errores.

from __future__ import annotations

import os
from dataclasses import dataclass, field

from . import emit_webgl, extract


@dataclass
class AuditResult:
    checks: list[str] = field(default_factory=list)
    errors: list[str] = field(default_factory=list)

    @property
    def passed(self) -> bool:
        return not self.errors


def _unique(rows: list[dict], key: str, label: str, result: AuditResult) -> None:
    seen: set[str] = set()
    dups: list[str] = []
    for r in rows:
        v = r.get(key, "")
        if v in seen:
            dups.append(v)
        seen.add(v)
    if dups:
        result.errors.append(f"{label}: ids duplicados {sorted(set(dups))}")
        result.checks.append(f"FAIL  {label}: duplicados")
    else:
        result.checks.append(f"OK    {label}: {len(rows)} únicos")


def run_audit(repo: str, skip_generated: bool = False) -> AuditResult:
    result = AuditResult()
    repo = os.path.abspath(repo)

    # 1. Rutas App Router únicas con fuente existente
    routes = extract.routes(repo)
    _unique(routes, "route", "rutas", result)
    missing_src = [r["route"] for r in routes if not os.path.exists(os.path.join(repo, r["source_file"]))]
    if missing_src:
        result.errors.append(f"rutas sin fuente: {missing_src}")
    else:
        result.checks.append(f"OK    rutas con fuente: {len(routes)}")

    # 2. Destinos de navegación en disco (.next/* diferidos al build)
    nav = extract.nav_links(repo)
    missing_nav = []
    deferred = 0
    for n in nav:
        target = n["target"]
        if target.startswith(".next/"):
            deferred += 1
            continue
        if not os.path.exists(os.path.join(repo, target)):
            missing_nav.append(target)
    if missing_nav:
        result.errors.append(f"nav_links inexistentes en disco: {missing_nav}")
        result.checks.append("FAIL  nav_links en disco")
    else:
        result.checks.append(f"OK    nav_links en disco: {len(nav) - deferred} (+{deferred} diferidos .next/)")

    # 3-4. Capítulos: ids únicos y órdenes contiguos 1..n
    chapters = extract.judas_chapters(repo)
    _unique(chapters, "id", "capítulos", result)
    ords = sorted(c["ord"] for c in chapters)
    if ords != list(range(1, len(ords) + 1)):
        result.errors.append(f"capítulos: órdenes no contiguos {ords}")
        result.checks.append("FAIL  capítulos: órdenes")
    else:
        result.checks.append(f"OK    capítulos: órdenes contiguos 1..{len(ords)}")

    # 5-6. Sistemas y mundos: ids únicos
    systems = extract.galaxy_systems(repo)
    _unique(systems, "id", "sistemas", result)
    worlds = extract.worlds(repo)
    _unique(worlds, "id", "mundos", result)

    # 7. href de mundos contra el App Router real
    known_routes = {r["route"] for r in routes}
    bad_href = []
    for w in worlds:
        href = w["href"] or w["url"] or ""
        if href.startswith("/") and ".html" not in href:
            if href.split("?")[0] not in known_routes:
                bad_href.append(f"{w['id']}->{href}")
    if bad_href:
        result.errors.append(f"mundos: href internos sin ruta: {bad_href}")
        result.checks.append("FAIL  mundos: href")
    else:
        result.checks.append("OK    mundos: href internos verificados")

    # 8-9. Secciones del manifest y discografía: ids únicos
    sections = extract.sections(repo)
    _unique(sections, "id", "secciones", result)
    recordings = extract.recordings(repo)
    _unique(recordings, "id", "grabaciones", result)

    # 10. Inventario con Python y Java presentes
    tools = extract.tools_inventory(repo)
    langs = {t["language"] for t in tools}
    if {"python", "java"} <= langs:
        result.checks.append(f"OK    inventario: python+java ({len(tools)} archivos)")
    else:
        result.errors.append(f"inventario sin python/java: idiomas={sorted(langs)}")
        result.checks.append("FAIL  inventario: idiomas")

    # 11. Módulos WebGL detectados
    modules = extract.webgl_modules(repo)
    if modules:
        result.checks.append(f"OK    módulos WebGL detectados: {len(modules)}")
    else:
        result.errors.append("módulos WebGL: ninguno detectado")
        result.checks.append("FAIL  módulos WebGL")

    # 12. Artefactos de constelación al día (sin drift)
    if not skip_generated:
        stale = emit_webgl.drift(repo)
        if stale:
            result.errors.append(
                f"artefactos desactualizados: {stale} — ejecuta python3 -m tools.perfil build"
            )
            result.checks.append("FAIL  constelación: drift")
        else:
            result.checks.append("OK    constelación: artefactos al día")

    return result
