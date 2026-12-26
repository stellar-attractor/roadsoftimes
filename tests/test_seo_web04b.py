"""WEB-04-B checks for Roads Blogger head metadata."""
import hashlib
import unittest
from pathlib import Path
import xml.etree.ElementTree as ET

REPO = Path(__file__).resolve().parents[1]
XML = REPO / "template" / "roadsoftimes.xml"
PRE_SEO_BACKUP = (
    REPO / "docs" / "templates" / "backups" / "2026-12-26" / "roadsoftimes.xml"
)
PRE_SEO_SHA256 = "98613999dc5dda34eb4b658158aa2d7486cf0895287faf61705e496e8ec66d49"
SITE_FALLBACK_DESCRIPTION = (
    "Путешествия, музеи, история, военная техника, архитектура и культура."
)


class SeoWeb04BThemeTest(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.xml = XML.read_text(encoding="utf-8")
        cls.root = ET.fromstring(XML.read_bytes())

    def test_html_lang_is_russian(self):
        self.assertEqual("ru", self.root.get("lang"))
        self.assertIn("lang='ru'", self.xml.split("<head>", 1)[0])

    def test_theme_does_not_repeat_blogger_open_graph_identity_tags(self):
        self.assertNotIn("property='og:title'", self.xml)
        self.assertNotIn("property='og:url'", self.xml)
        self.assertNotIn("property='og:description'", self.xml)
        self.assertEqual(1, self.xml.count("property='og:site_name'"))
        self.assertEqual(2, self.xml.count("property='og:type'"))
        self.assertIn("<meta content='article' property='og:type'/>", self.xml)
        self.assertIn("<meta content='website' property='og:type'/>", self.xml)
        self.assertIn("data:blog.pageType == &quot;item&quot;", self.xml)

    def test_twitter_description_falls_back_when_search_description_empty(self):
        self.assertIn("<b:if cond='data:blog.metaDescription'>", self.xml)
        self.assertIn(
            "<meta expr:content='data:blog.metaDescription' name='twitter:description'/>",
            self.xml,
        )
        self.assertIn(
            f"<meta content='{SITE_FALLBACK_DESCRIPTION}' name='twitter:description'/>",
            self.xml,
        )
        # The empty unconditional emission from the pre-SEO theme is gone:
        # twitter:description now sits inside the metaDescription branch.
        head = self.xml.split("</head>", 1)[0]
        twitter_block = head.split("name='twitter:card'", 1)[1]
        self.assertIn("<b:if cond='data:blog.metaDescription'>", twitter_block)
        self.assertIn("<b:else/>", twitter_block)

    def test_missing_search_description_uses_existing_theme_fallback(self):
        self.assertIn("<b:if cond='!data:blog.metaDescription'>", self.xml)
        self.assertIn(
            f"<meta content='{SITE_FALLBACK_DESCRIPTION}' name='description'/>",
            self.xml,
        )

    def test_consent_v1_and_layout_anchors_remain(self):
        self.assertIn("id='il-consent-manifest'", self.xml)
        self.assertIn('"siteId": "roadsoftimes"', self.xml)
        self.assertIn("il-consent-v1", self.xml)
        self.assertIn("G-QDXYG1SE7B", self.xml)
        self.assertIn("<h1>Уведомление о конфиденциальности</h1>", self.xml)
        self.assertIn("https://cdn.roadsoftimes.com/js/media-runtime.js?v=mp1", self.xml)
        widget_ids = [
            element.attrib.get("id")
            for element in self.root.iter("{http://www.google.com/2005/gml/b}widget")
        ]
        for widget_id in ("HTML4", "HTML6", "HTML13"):
            self.assertIn(widget_id, widget_ids)

    def test_pre_seo_backup_matches_consent_v1_canonical(self):
        digest = hashlib.sha256(PRE_SEO_BACKUP.read_bytes()).hexdigest()
        self.assertEqual(PRE_SEO_SHA256, digest)
        self.assertNotEqual(digest, hashlib.sha256(XML.read_bytes()).hexdigest())
        backup = PRE_SEO_BACKUP.read_text(encoding="utf-8")
        self.assertIn("property='og:title'", backup)
        self.assertNotIn("lang='ru'", backup.split("<head>", 1)[0])


if __name__ == "__main__":
    unittest.main()
