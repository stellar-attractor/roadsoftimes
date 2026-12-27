"""WEB-05 checks for canonical navigation, placeholders and preserved head behaviour."""
import hashlib
import re
import unittest
from pathlib import Path
import xml.etree.ElementTree as ET

REPO = Path(__file__).resolve().parents[1]
XML = REPO / "template" / "roadsoftimes.xml"
BACKUP = REPO / "docs" / "templates" / "backups" / "2026-12-27" / "roadsoftimes.xml"
BACKUP_SHA256 = "f6dd77103af4f0c8f00bf76b153bd1d6db618d39095c1cb4655f193cfa9df7d1"
SITE_FALLBACK_DESCRIPTION = (
    "Путешествия, музеи, история, военная техника, архитектура и культура."
)
BLOGSPOT_PAGE = "https://roadsoftimes.blogspot.com/p/"
CANONICAL_HOST = "https://www.roadsoftimes.com"
MISSPELLED_HOST = "roadsofttimes.com"
LAYOUT_HTML = (
    "blogger-roads.html",
    "blogger-times.html",
    "blogger-places.html",
    "blogger-museums.html",
    "blogger-catalog.html",
)
ABSOLUTE_HREF = re.compile(r"""href\s*=\s*["'](https?://[^"']+)["']""", re.I)


def _slice(xml: str, start: str, end: str) -> str:
    begin = xml.index(start)
    finish = xml.index(end, begin)
    return xml[begin:finish]


class Web05NavThemeTest(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.xml = XML.read_text(encoding="utf-8")
        cls.root = ET.fromstring(XML.read_bytes())
        cls.nav = _slice(cls.xml, "<nav class='rot-nav'>", "</nav>")
        cls.path_cards = _slice(cls.xml, "<div class='rot-path-grid'>", "</div>\n</div>")
        cls.footer = _slice(cls.xml, "<div class='rot-footer-top'>", "<div id='footer'>")
        cls.subscribe = _slice(cls.xml, "<b:widget id='HTML4'", "<b:widget id='HTML6'")

    def test_canonical_nav_footer_and_path_cards_have_no_blogspot_page_links(self):
        for region_name, region in (
            ("nav", self.nav),
            ("path cards", self.path_cards),
            ("footer", self.footer),
        ):
            self.assertNotIn(BLOGSPOT_PAGE, region, region_name)
        self.assertIn("https://www.roadsoftimes.com/p/roads.html", self.nav)
        self.assertIn("https://www.roadsoftimes.com/p/times.html", self.nav)
        self.assertIn("https://www.roadsoftimes.com/p/places.html", self.nav)
        self.assertIn("https://www.roadsoftimes.com/p/museums.html", self.nav)
        self.assertIn("https://www.roadsoftimes.com/p/catalog.html", self.nav)
        self.assertIn("https://www.roadsoftimes.com/p/blog-page.html", self.footer)
        self.assertIn("https://www.roadsoftimes.com/p/blog-page_11.html", self.footer)
        self.assertIn("https://www.roadsoftimes.com/p/museums.html", self.path_cards)
        self.assertIn("https://www.roadsoftimes.com/p/museums.html", self.footer)
        self.assertNotIn("search/label/%D0%9C%D1%83%D0%B7%D0%B5%D0%B8", self.path_cards)
        self.assertNotIn("search/label/%D0%9C%D1%83%D0%B7%D0%B5%D0%B8", self.footer)
        self.assertIn("search/label/%D0%AD%D0%BA%D1%81%D0%BF%D0%BE%D0%BD%D0%B0%D1%82%D1%8B", self.footer)

    def test_footer_and_subscribe_have_no_hash_placeholders(self):
        self.assertNotRegex(self.footer, r"""href=['"]#['"]""")
        self.assertNotRegex(self.subscribe, r"""href=['"]#['"]""")
        self.assertIn("https://vk.com/roadsoftimes", self.subscribe)
        self.assertIn("https://t.me/roadsoftimes", self.subscribe)
        self.assertIn("https://www.roadsoftimes.com/feeds/posts/default", self.subscribe)
        self.assertIn("следите в VK, Telegram и RSS", self.subscribe)
        self.assertNotIn("прямо на почту", self.subscribe)
        self.assertIn("<b:widget-setting name='content'/>", self.subscribe)
        self.assertNotIn("data:content", self.subscribe)

    def test_no_yt_placeholder(self):
        self.assertNotIn(">YT<", self.subscribe)
        self.assertNotIn(">YT<", self.footer)
        self.assertNotIn(">YouTube</a>", self.footer)
        self.assertNotRegex(self.xml, r"rot-social-btn' href='#'>YT")
        self.assertIn("youtube.com/user/bizbur08", self.xml)
        self.assertIn("<!-- YouTube", self.xml)

    def test_toolbar_blogger_icon_points_at_canonical_site(self):
        self.assertIn('href="https://www.roadsoftimes.com" target="_blank" title="Roads of Times"', self.xml)
        self.assertIn('alt="Roads of Times"', self.xml)
        self.assertNotIn('alt="Nebulacast"', self.xml)
        toolbar = (REPO / "widgets" / "header-toolbar.html").read_text(encoding="utf-8")
        self.assertIn('href="https://www.roadsoftimes.com"', toolbar)
        self.assertIn('alt="Roads of Times"', toolbar)
        self.assertNotIn("roadsoftimes.blogspot.com", toolbar)

    def test_consent_v1_and_web04b_head_behaviour_remain(self):
        self.assertEqual("ru", self.root.get("lang"))
        self.assertIn("lang='ru'", self.xml.split("<head>", 1)[0])
        self.assertNotIn("property='og:title'", self.xml)
        self.assertNotIn("property='og:url'", self.xml)
        self.assertNotIn("property='og:description'", self.xml)
        self.assertIn("<b:if cond='data:blog.metaDescription'>", self.xml)
        self.assertIn(
            f"<meta content='{SITE_FALLBACK_DESCRIPTION}' name='twitter:description'/>",
            self.xml,
        )
        self.assertIn(
            f"<meta content='{SITE_FALLBACK_DESCRIPTION}' name='description'/>",
            self.xml,
        )
        self.assertIn("id='il-consent-manifest'", self.xml)
        self.assertIn('"siteId": "roadsoftimes"', self.xml)
        self.assertIn("il-consent-v1", self.xml)
        self.assertIn("G-QDXYG1SE7B", self.xml)
        self.assertIn("<h1>Уведомление о конфиденциальности</h1>", self.xml)

    def test_pre_web05_backup_matches_web04b_canonical(self):
        digest = hashlib.sha256(BACKUP.read_bytes()).hexdigest()
        self.assertEqual(BACKUP_SHA256, digest)
        self.assertNotEqual(digest, hashlib.sha256(XML.read_bytes()).hexdigest())
        backup = BACKUP.read_text(encoding="utf-8")
        self.assertIn(BLOGSPOT_PAGE + "roads.html", backup)
        self.assertIn("href='#'>YT", backup)

    def test_layout_sources_use_canonical_internal_links_and_russian_no_photo(self):
        hud = (REPO / "template" / "blogger-hud-strip.html").read_text(encoding="utf-8")
        catalog = (REPO / "template" / "blogger-catalog.html").read_text(encoding="utf-8")
        self.assertIn("https://www.roadsoftimes.com/p/catalog.html", hud)
        self.assertNotIn(BLOGSPOT_PAGE, hud)
        self.assertIn("https://www.roadsoftimes.com/p/exhibit.html", catalog)
        self.assertNotIn(BLOGSPOT_PAGE, catalog)
        self.assertIn("rot-cat-intro", catalog)
        for name in (
            "blogger-roads.html",
            "blogger-times.html",
            "blogger-places.html",
            "blogger-museums.html",
        ):
            html = (REPO / "template" / name).read_text(encoding="utf-8")
            self.assertNotIn("NO PHOTO", html, name)
            self.assertIn("Нет фото", html, name)
            self.assertRegex(html, r'href="https://www.roadsoftimes.com/20\d\d/')
            self.assertNotRegex(html, r"восемь записей|одна запись|два периода|два места")
            self.assertNotIn("Фото к", html)
            self.assertNotIn("есть фотографии", html)

    def test_layout_html_hrefs_use_canonical_host_only(self):
        for name in LAYOUT_HTML:
            html = (REPO / "template" / name).read_text(encoding="utf-8")
            self.assertNotIn(MISSPELLED_HOST, html, name)
            hrefs = ABSOLUTE_HREF.findall(html)
            self.assertTrue(hrefs, name)
            for href in hrefs:
                self.assertTrue(
                    href.startswith(CANONICAL_HOST),
                    f"{name}: {href}",
                )
                self.assertNotIn(MISSPELLED_HOST, href, name)

    def test_times_quedlinburg_link_uses_canonical_host(self):
        html = (REPO / "template" / "blogger-times.html").read_text(encoding="utf-8")
        self.assertIn(
            'href="https://www.roadsoftimes.com/2026/06/blog-post_10.html"',
            html,
        )
        self.assertNotIn("https://www.roadsofttimes.com/2026/06/blog-post_10.html", html)

    def test_roads_intro_omits_nysa_and_zorndorf_links(self):
        html = (REPO / "template" / "blogger-roads.html").read_text(encoding="utf-8")
        intro = html.split('<div class="rr-intro">', 1)[1].split("</div>", 1)[0]
        for url in (
            "https://www.roadsoftimes.com/2026/07/nysa.html",
            "https://www.roadsoftimes.com/2026/07/2026.html",
            "https://www.roadsoftimes.com/2026/06/2026_0481525690.html",
        ):
            self.assertNotIn(url, intro)
        for url in (
            "https://www.roadsoftimes.com/2026/06/bolkow.html",
            "https://www.roadsoftimes.com/2026/06/blog-post_756.html",
            "https://www.roadsoftimes.com/2026/07/blog-post_14.html",
            "https://www.roadsoftimes.com/2026/08/blog-post_04.html",
        ):
            self.assertIn(url, intro)


if __name__ == "__main__":
    unittest.main()
