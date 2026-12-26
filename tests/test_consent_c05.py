"""C05 Consent V1 checks against the canonical Roads Blogger XML."""
import hashlib
import unittest
from pathlib import Path
import xml.etree.ElementTree as ET

REPO = Path(__file__).resolve().parents[1]
XML = REPO / "template" / "roadsoftimes.xml"
BACKUP = REPO / "docs" / "templates" / "backups" / "2026-12-24" / "theme-7149217884973224797.xml"
VENDOR = {
    "consent-core.js": "b68f9c70a7b184061536e3b36d02b67486d9ef470f6e6ed1d4f4ceddb601b5d1",
    "preferences-store.js": "582467c6c5198af42d2d69541f55a5615998f918fcecaf0a1cf396b1debf7e4e",
    "consent-ui.js": "c1ddb3634d70abfb216fb8753959c6f8ad0f01b8504d64f1f344dc856d28bfae",
    "consent-ui.css": "7775f5e866ab8acd0fd502473f25c5747f3715b5eb288a9970da76d4ce80a621",
    "roadsoftimes.json": "53053ea2670fe5250ab0fe3f5b84af85a3cdaeb7819c1f32db05418264a22174",
}
BLOGGER_NS = "http://www.google.com/2005/gml/b"


def sha256_bytes(data: bytes) -> str:
    return hashlib.sha256(data).hexdigest()


class ConsentC05ThemeTest(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.xml = XML.read_text(encoding="utf-8")
        cls.backup = BACKUP.read_text(encoding="utf-8")
        cls.root = ET.fromstring(XML.read_bytes())

    def test_vendor_files_match_pinned_hashes(self):
        for name, digest in VENDOR.items():
            path = REPO / "consent" / "vendor" / name
            self.assertEqual(digest, sha256_bytes(path.read_bytes()), name)

    def test_xml_inlines_unchanged_vendor_bytes(self):
        for name in ("consent-core.js", "preferences-store.js", "consent-ui.js"):
            source = (REPO / "consent" / "vendor" / name).read_text(encoding="utf-8")
            self.assertIn(source, self.xml, name)
        css = (REPO / "consent" / "vendor" / "consent-ui.css").read_text(encoding="utf-8")
        self.assertIn(css, self.xml)
        vendor_css_at = self.xml.find(css)
        roads_override_at = self.xml.find("/* Consent V1 on the dark Roads theme. Must follow vendor CSS. */")
        self.assertGreater(vendor_css_at, 0)
        self.assertGreater(roads_override_at, vendor_css_at)
        manifest = (REPO / "consent" / "vendor" / "roadsoftimes.json").read_text(encoding="utf-8")
        self.assertIn(manifest, self.xml)
        adapter = (REPO / "consent" / "roads-consent.js").read_text(encoding="utf-8")
        self.assertIn(adapter, self.xml)
        loader = (REPO / "consent" / "ga4-loader.js").read_text(encoding="utf-8")
        self.assertIn(loader, self.xml)
        self.assertIn("G-QDXYG1SE7B", self.xml)
        self.assertIn("google-analytics4", self.xml)

    def test_legacy_google_integrations_removed(self):
        self.assertNotIn("plusone.js", self.xml)
        self.assertNotIn("google.com/jsapi", self.xml)
        self.assertNotIn("google.load", self.xml)
        self.assertIn("plusone.js", self.backup)

    def test_preference_keys_are_no_longer_written_raw(self):
        self.assertNotIn("localStorage.setItem('rot-sidebar-tab'", self.xml)
        self.assertNotIn("localStorage.getItem('rot-sidebar-tab'", self.xml)
        self.assertNotIn("localStorage.setItem(&#39;rot-view&#39;", self.xml)
        self.assertNotIn("localStorage.getItem(&#39;rot-view&#39;", self.xml)
        self.assertIn("RoadsConsent.setSidebarTab", self.xml)
        self.assertIn("RoadsConsent.setView", self.xml)
        self.assertIn("rot-ui-settings", self.xml)

    def test_layout_widgets_and_media_runtime_are_preserved(self):
        widget_ids = [
            element.attrib.get("id")
            for element in self.root.iter(f"{{{BLOGGER_NS}}}widget")
        ]
        for widget_id in ("Blog1", "HTML4", "HTML6", "HTML9", "HTML10", "HTML13"):
            self.assertIn(widget_id, widget_ids)
        self.assertIn("https://cdn.roadsoftimes.com/js/media-runtime.js?v=mp1", self.xml)
        self.assertIn("Карточки", self.xml)
        self.assertIn("Метки", self.xml)

    def test_notice_exists_before_adapter_boot(self):
        notice = self.xml.find("<div id='rot-privacy-notice'")
        adapter = self.xml.find('var SETTINGS_KEY = "rot-ui-settings";')
        footer = self.xml.find("href='#rot-privacy-notice' data-notice='privacy'")
        self.assertGreater(notice, 0)
        self.assertGreater(adapter, notice)
        self.assertGreater(footer, 0)
        self.assertIn("data-notice-close='privacy'", self.xml)
        self.assertNotIn("scanYoutube", self.xml)
        self.assertNotIn("isOwnedPlayer", self.xml)
        self.assertNotIn("Плеер не загружается", self.xml)

    def test_approved_notice_and_preference_only_scope(self):
        notice = (REPO / "docs" / "consent" / "privacy-notice-draft.html").read_text(encoding="utf-8")
        self.assertIn("Последнее обновление: 25 декабря 2026 г.", notice)
        self.assertIn("проект IncusLuminis", notice)
        self.assertIn("incusluminis@gmail.com", notice)
        self.assertIn("Диалог запоминания настроек сайта не управляет этими запросами.", notice)
        self.assertIn("С вашего разрешения сайт использует Google Analytics 4", notice)
        self.assertNotIn("Cloudflare Web Analytics", notice)
        self.assertNotIn("Фактический сбор браузерных метрик", notice)
        self.assertIn("С вашего разрешения сайт использует Google Analytics 4", self.xml)
        self.assertNotIn("Cloudflare Web Analytics", self.xml)
        collapsed = " ".join(notice.split())
        self.assertIn(
            "По вопросам конфиденциальности, обработки предоставленных вами данных, включая комментарии и электронную переписку, обращайтесь по адресу",
            collapsed,
        )
        self.assertIn(
            "Вы также вправе обратиться в компетентный орган по защите персональных данных.",
            collapsed,
        )
        self.assertNotIn("Черновик для проверки", notice)
        self.assertNotIn("не утверждены владельцем", notice)
        self.assertNotIn("contact@mortain.band", notice)
        self.assertIn("проект IncusLuminis", self.xml)
        self.assertIn("incusluminis@gmail.com", self.xml)
        self.assertIn("Диалог запоминания настроек сайта не управляет этими запросами.", self.xml)
        self.assertNotIn("Черновик для проверки", self.xml)
        self.assertIn("Настройки конфиденциальности", self.xml)
        self.assertIn("il-consent-footer-link", self.xml)
        adapter = (REPO / "consent" / "roads-consent.js").read_text(encoding="utf-8")
        self.assertIn("il-consent-footer-link", adapter)
        self.assertIn('"media": false', self.xml)
        self.assertNotIn('"media": ["youtube"]', self.xml)
        self.assertNotIn("загрузка видео YouTube включаются только по вашему выбору", self.xml)

    def test_december_backup_is_unchanged(self):
        digest = sha256_bytes(BACKUP.read_bytes())
        self.assertEqual(
            "d415b0f657a693190335bc6f3feece77aec10cfeb71fa0bb07d29a98fcaac553",
            digest,
        )
        self.assertNotEqual(digest, sha256_bytes(XML.read_bytes()))


if __name__ == "__main__":
    unittest.main()
