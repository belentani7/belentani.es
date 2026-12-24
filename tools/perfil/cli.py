# cli.py — CLI del perfil integro.
#
#   python3 -m tools.perfil build     # constela BD + artefactos WebGL/CSV
#   python3 -m tools.perfil audit     # verificación de integridad (exit 1 si falla)
#   python3 -m tools.perfil report    # reporte Markdown desde la BD
#   python3 -m tools.perfil emit      # solo regenera constelación (json/csv/js)

from __future__ import annotations

import argparse
import os
import sys

from . import audit as auditmod
from . import db as dbmod
from . import emit_webgl, report


def _repo_root() -> str:
    # tools/perfil/cli.py -> raíz del repo
    return os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(prog="tools.perfil", description="Perfil integro belentani.es")
    parser.add_argument("--repo", default=_repo_root(), help="raíz del repositorio")
    sub = parser.add_subparsers(dest="cmd", required=True)
    sub.add_parser("build", help="construye data/belentani.db + artefactos de constelación")
    sub.add_parser("emit", help="regenera solo data/perfil-constelacion.* y public/constelacion-data.js")
    p_audit = sub.add_parser("audit", help="verifica integridad del perfil")
    p_audit.add_argument("--no-generated", action="store_true", help="omite el check de artefactos generados")
    sub.add_parser("report", help="imprime reporte Markdown desde la BD")
    args = parser.parse_args(argv)
    repo = args.repo

    if args.cmd == "build":
        db_path = dbmod.build(repo)
        written = emit_webgl.emit(repo)
        print(f"BD: {os.path.relpath(db_path, repo)}")
        print("Artefactos actualizados:" if written else "Artefactos ya al día:")
        for w in written or ["(ninguno)"]:
            print(f"  - {w}")
        return 0

    if args.cmd == "emit":
        written = emit_webgl.emit(repo)
        for w in written or ["(ya al día)"]:
            print(w)
        return 0

    if args.cmd == "audit":
        result = auditmod.run_audit(repo, skip_generated=args.no_generated)
        for line in result.checks:
            print(line)
        for err in result.errors:
            print(f"FAIL  {err}", file=sys.stderr)
        print("AUDIT OK" if result.passed else f"AUDIT FAIL ({len(result.errors)} errores)")
        return 0 if result.passed else 1

    if args.cmd == "report":
        db_path = os.path.join(repo, dbmod.DB_DEFAULT)
        if not os.path.exists(db_path):
            print("BD no encontrada — ejecuta: python3 -m tools.perfil build", file=sys.stderr)
            return 2
        print(report.render(db_path))
        return 0

    return 2


if __name__ == "__main__":
    raise SystemExit(main())
