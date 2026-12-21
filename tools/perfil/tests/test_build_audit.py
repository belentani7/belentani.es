# test_build_audit.py — construcción de la BD y auditoría de integridad

import os
import sqlite3
import tempfile
import unittest

from tools.perfil import audit as auditmod
from tools.perfil import db as dbmod

REPO = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "..", ".."))


class BuildAuditTest(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.tmp = tempfile.TemporaryDirectory()
        cls.db_path = os.path.join(cls.tmp.name, "belentani.db")
        dbmod.build(REPO, db_path=cls.db_path)
        cls.conn = sqlite3.connect(cls.db_path)
        cls.conn.row_factory = sqlite3.Row

    @classmethod
    def tearDownClass(cls):
        cls.conn.close()
        cls.tmp.cleanup()

    def count(self, table: str) -> int:
        return self.conn.execute(f"SELECT COUNT(*) FROM {table}").fetchone()[0]  # noqa: S608

    def test_counts(self):
        self.assertGreater(self.count("routes"), 20)
        self.assertGreaterEqual(self.count("chapters"), 6)
        self.assertGreater(self.count("systems"), 3)
        self.assertGreater(self.count("worlds"), 5)
        self.assertGreater(self.count("recordings"), 1)
        self.assertGreater(self.count("tools"), 5)
        self.assertGreater(self.count("webgl_modules"), 3)
        self.assertGreater(self.count("constellation"), 10)

    def test_meta_counts_match(self):
        for table in ("routes", "chapters", "constellation"):
            meta = self.conn.execute("SELECT value FROM meta WHERE key = ?", (f"count_{table}",)).fetchone()
            self.assertIsNotNone(meta, table)
            self.assertEqual(int(meta["value"]), self.count(table), table)

    def test_constellation_geometry(self):
        rows = self.conn.execute("SELECT star_id, x, y, z FROM constellation").fetchall()
        ids = [r["star_id"] for r in rows]
        self.assertEqual(len(ids), len(set(ids)))
        for r in rows:
            self.assertGreaterEqual(r["x"], -1.01)
            self.assertLessEqual(r["x"], 1.01)
            self.assertGreaterEqual(r["y"], -1.01)
            self.assertLessEqual(r["y"], 1.01)

    def test_edges_reference_stars(self):
        stars = {r["star_id"] for r in self.conn.execute("SELECT star_id FROM constellation")}
        for e in self.conn.execute("SELECT src, dst FROM constellation_edges"):
            self.assertIn(e["src"], stars)
            self.assertIn(e["dst"], stars)

    def test_full_audit(self):
        result = auditmod.run_audit(REPO)
        for err in result.errors:
            print("AUDIT ERROR:", err)
        self.assertTrue(result.passed, f"errores: {result.errors}")

    def test_world_hrefs_resolve(self):
        from tools.perfil import extract

        worlds = extract.worlds(REPO)
        known = {r["route"] for r in extract.routes(REPO)}
        self.assertTrue(
            all(
                (w["href"] or "").split("?")[0] in known
                or not (w["href"] or "").startswith("/")
                or ".html" in w["href"]
                for w in worlds
            )
        )


if __name__ == "__main__":
    unittest.main()
