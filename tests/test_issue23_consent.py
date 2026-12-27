"""Issue 23: suppress the duplicate Blogger cookie notice on Roads."""
import hashlib
import unittest
from pathlib import Path
import xml.etree.ElementTree as ET

REPO = Path(__file__).resolve().parents[1]
XML = REPO / "template" / "roadsoftimes.xml"
BACKUP = REPO / "docs" / "templates" / "backups" / "2026-12-27-issue23" / "roadsoftimes.xml"
BACKUP_SHA256 = "6bff57e865d547d4f4bc3160ee891b1e08c4b91b53d1ef910bc095dad62e74ac"


class Issue23RoadsConsentTest(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.xml = XML.read_text(encoding="utf-8")
        cls.backup = BACKUP.read_text(encoding="utf-8")
        cls.notice = (REPO / "docs" / "consent" / "privacy-notice-draft.html").read_text(encoding="utf-8")

    def test_xml_is_well_formed(self):
        ET.parse(XML)

    def test_dated_backup_matches_pre_change_canonical(self):
        digest = hashlib.sha256(BACKUP.read_bytes()).hexdigest()
        self.assertEqual(BACKUP_SHA256, digest)
        self.assertNotEqual(digest, hashlib.sha256(XML.read_bytes()).hexdigest())
        sums = (BACKUP.parent / "SHA256SUMS").read_text(encoding="utf-8")
        self.assertIn(BACKUP_SHA256, sums)
        self.assertNotIn("cookieChoices = {}", self.backup)

    def test_blogger_notice_is_disabled_in_head_without_css_cover(self):
        head = self.xml.split("</head>", 1)[0]
        self.assertIn("<script type='text/javascript'>cookieChoices = {};</script>", head)
        self.assertNotIn("cookieChoiceInfo", self.xml)
        self.assertNotIn("#cookieChoiceInfo", self.xml)
        self.assertNotIn(".cookie-choices-bar", self.xml)

    def test_privacy_notice_covers_blogger_cookies_and_current_ads(self):
        collapsed_notice = " ".join(self.notice.split())
        collapsed_xml = " ".join(self.xml.split())
        for text in (
            "Последнее обновление: 27 декабря 2026 г.",
            "Blogger и Google могут использовать cookies",
            "Стандартное уведомление Blogger о cookies на этом сайте не показывается отдельно",
            "скрипт Google AdSense",
            "Это уведомление не утверждает, что реклама уже остановлена.",
            "ads.txt",
        ):
            self.assertIn(text, collapsed_notice)
            self.assertIn(text, collapsed_xml)
        self.assertIn("href='#rot-privacy-notice' data-notice='privacy'", self.xml)
        self.assertIn("Настройки конфиденциальности", self.xml)

    def test_consent_v1_and_adsense_verification_markers_remain(self):
        self.assertIn("il-consent-manifest", self.xml)
        self.assertIn("G-QDXYG1SE7B", self.xml)
        self.assertIn("google-analytics4", self.xml)
        self.assertIn("showInlineAds'>false", self.xml)
        self.assertNotIn("adsbygoogle.js", self.xml)
        vendor = (REPO / "consent" / "vendor" / "consent-core.js").read_text(encoding="utf-8")
        self.assertIn(vendor, self.xml)


if __name__ == "__main__":
    unittest.main()
