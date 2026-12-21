# test_tsdata.py — parser de literales TS

import os
import unittest

from tools.perfil import tsdata

REPO = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "..", ".."))


SAMPLE = """
// comentario suelto
export interface Chapter { id: string; order: number }
/* bloque
   multilínea */
export const demoChapters: Chapter[] = [
  { id: 'genesis', name: "Génesis", order: 1, tags: ['a', 'b'], ok: true, ratio: 1.5, missing: null },
  { id: 'fin', name: 'Fin — \\'final\\'', order: 2, tags: [], ok: false },
];
"""


class TsDataTest(unittest.TestCase):
    def test_extract_array(self):
        data = tsdata.extract_const(SAMPLE, "demoChapters")
        self.assertEqual(len(data), 2)
        self.assertEqual(data[0]["id"], "genesis")
        self.assertEqual(data[0]["order"], 1)
        self.assertEqual(data[0]["tags"], ["a", "b"])
        self.assertIs(data[0]["ok"], True)
        self.assertEqual(data[0]["ratio"], 1.5)
        self.assertIsNone(data[0]["missing"])
        self.assertIn("final", data[1]["name"])

    def test_comments_inside_and_outside(self):
        data = tsdata.extract_const(SAMPLE, "demoChapters")
        self.assertEqual(data[1]["id"], "fin")  # comentario de bloque no rompe

    def test_string_concatenation(self):
        data = tsdata.extract_const(
            "export const xs = [{ url: 'https://x/' + 'y' + '-z/' }];", "xs"
        )
        self.assertEqual(data[0]["url"], "https://x/y-z/")

    def test_real_sources(self):
        from tools.perfil import extract

        systems = extract.galaxy_systems(REPO)
        chapters = extract.judas_chapters(REPO)
        worlds = extract.worlds(REPO)
        self.assertGreaterEqual(len(systems), 3)
        self.assertGreaterEqual(len(chapters), 6)
        self.assertGreaterEqual(len(worlds), 5)
        for s in systems:
            self.assertTrue(s["id"] and s["name"])
        ords = sorted(c["ord"] for c in chapters)
        self.assertEqual(ords, list(range(1, len(ords) + 1)))


if __name__ == "__main__":
    unittest.main()
