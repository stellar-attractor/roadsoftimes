"""Local regression tests for the non-destructive theme build."""
import hashlib
from pathlib import Path
import shutil
import subprocess
import sys
import tempfile
import unittest
import xml.etree.ElementTree as ET


REPO = Path(__file__).resolve().parents[1]
SCRIPT = REPO / "build_template.py"
CANONICAL = REPO / "template" / "roadsoftimes.xml"
BACKUP = REPO / "docs" / "templates" / "backups" / "2026-12-24" / "theme-7149217884973224797.xml"
BACKUP_SHA256 = "d415b0f657a693190335bc6f3feece77aec10cfeb71fa0bb07d29a98fcaac553"
BLOGGER_NS = "http://www.google.com/2005/gml/b"


class ThemeBuildTest(unittest.TestCase):
    def setUp(self):
        self.temp = tempfile.TemporaryDirectory()
        self.addCleanup(self.temp.cleanup)
        self.root = Path(self.temp.name)
        self.source = self.root / "template" / "roadsoftimes.xml"
        self.source.parent.mkdir()
        shutil.copyfile(SCRIPT, self.root / "build_template.py")
        shutil.copyfile(CANONICAL, self.source)
        self.preview = self.root / "preview" / "roadsoftimes.xml"
        self.original = self.source.read_bytes()

    def run_build(self, *args):
        # Run from outside the fixture repository to verify path resolution.
        return subprocess.run(
            [sys.executable, str(self.root / "build_template.py"), *args],
            cwd=self.root.parent, capture_output=True, text=True
        )

    def assert_source_unchanged(self):
        self.assertEqual(self.original, self.source.read_bytes())

    def test_build_reproduces_canonical_bytes(self):
        for _ in range(2):
            result = self.run_build()
            self.assertEqual(0, result.returncode, result.stderr)
            self.assertEqual(self.original, self.preview.read_bytes())
            self.assertIn(hashlib.sha256(self.original).hexdigest(), result.stdout)
            self.assert_source_unchanged()

    def test_check_only_creates_no_preview(self):
        result = self.run_build("--check")
        self.assertEqual(0, result.returncode, result.stderr)
        self.assertFalse(self.preview.parent.exists())
        self.assert_source_unchanged()

    def test_invalid_xml_does_not_replace_existing_preview(self):
        self.assertEqual(0, self.run_build().returncode)
        self.source.write_bytes(b"<broken>")
        result = self.run_build()
        self.assertNotEqual(0, result.returncode)
        self.assertEqual(self.original, self.preview.read_bytes())
        self.assertEqual(b"<broken>", self.source.read_bytes())

    def test_missing_layout_widget_is_rejected(self):
        root = ET.fromstring(self.original)
        target = next(e for e in root.iter(f"{{{BLOGGER_NS}}}widget") if e.get("id") == "HTML13")
        target.set("id", "HTML13Changed")
        self.source.write_bytes(ET.tostring(root, encoding="utf-8"))
        result = self.run_build()
        self.assertNotEqual(0, result.returncode)
        self.assertIn("HTML13", result.stderr)
        self.assertFalse(self.preview.exists())

    def test_missing_media_runtime_is_rejected(self):
        data = self.original.replace(
            b"https://cdn.roadsoftimes.com/js/media-runtime.js",
            b"https://cdn.roadsoftimes.com/js/removed-runtime.js"
        )
        self.assertNotEqual(self.original, data)
        self.source.write_bytes(data)
        result = self.run_build()
        self.assertNotEqual(0, result.returncode)
        self.assertIn("media-runtime.js", result.stderr)
        self.assertFalse(self.preview.exists())

    def test_redirected_preview_directory_is_rejected(self):
        try:
            self.preview.parent.symlink_to(self.source.parent, target_is_directory=True)
        except (OSError, NotImplementedError):
            self.skipTest("symlinks not available on this platform")
        result = self.run_build()
        self.assertNotEqual(0, result.returncode)
        self.assert_source_unchanged()

    def test_redirected_preview_file_is_rejected(self):
        self.preview.parent.mkdir()
        try:
            self.preview.symlink_to(self.source)
        except (OSError, NotImplementedError):
            self.skipTest("symlinks not available on this platform")
        result = self.run_build()
        self.assertNotEqual(0, result.returncode)
        self.assert_source_unchanged()

    def test_dated_backup_remains_byte_identical(self):
        self.assertEqual(BACKUP_SHA256, hashlib.sha256(BACKUP.read_bytes()).hexdigest())


if __name__ == "__main__":
    unittest.main()
