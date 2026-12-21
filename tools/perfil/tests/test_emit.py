# test_emit.py — artefactos de constelación: determinismo y formato

import json
import os
import unittest

from tools.perfil import emit_webgl

REPO = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "..", ".."))


class EmitTest(unittest.TestCase):
    def test_deterministic(self):
        a = emit_webgl.collect(REPO)
        b = emit_webgl.collect(REPO)
        self.assertEqual(emit_webgl.render_json(a), emit_webgl.render_json(b))
        self.assertEqual(emit_webgl.render_csv(a), emit_webgl.render_csv(b))
        self.assertEqual(emit_webgl.render_js(a), emit_webgl.render_js(b))

    def test_json_shape(self):
        data = emit_webgl.collect(REPO)
        self.assertGreater(len(data["stars"]), 10)
        for s in data["stars"]:
            for key in ("id", "label", "kind", "x", "y", "z", "size", "color"):
                self.assertIn(key, s)
        star_ids = {s["id"] for s in data["stars"]}
        for e in data["edges"]:
            self.assertIn(e["src"], star_ids)
            self.assertIn(e["dst"], star_ids)

    def test_js_is_plain_script(self):
        data = emit_webgl.collect(REPO)
        js = emit_webgl.render_js(data)
        self.assertTrue(js.startswith("/* GENERATED"))
        self.assertIn("window.__PERFIL_CONSTELACION__ = ", js)
        # sin timestamps ni rutas absolutas: artefacto estable para diffs
        self.assertNotIn("/home/", js)
        payload = js.split("= ", 1)[1].rstrip().rstrip(";")
        parsed = json.loads(payload)
        self.assertEqual(len(parsed["stars"]), len(data["stars"]))

    def test_csv_roundtrip(self):
        data = emit_webgl.collect(REPO)
        csv_text = emit_webgl.render_csv(data)
        lines = [l for l in csv_text.splitlines() if l]
        self.assertEqual(lines[0].split(",")[0], "star_id")
        self.assertEqual(len(lines) - 1, len(data["stars"]))

    def test_committed_artifacts_up_to_date(self):
        stale = emit_webgl.drift(REPO)
        self.assertEqual(stale, [], f"artefactos desactualizados: {stale} — python3 -m tools.perfil build")

    def test_emit_idempotent_on_real_repo(self):
        written = emit_webgl.emit(REPO)
        self.assertEqual(written, [], "emit debió ser idempotente sobre artefactos al día")


if __name__ == "__main__":
    unittest.main()
