"""WEB-09-B checks for the Munster museum collection Page draft."""
import unittest
from pathlib import Path

REPO = Path(__file__).resolve().parents[1]
PAGE = REPO / "docs" / "pages" / "web-09-b" / "blogger-panzermuseum-munster-collection.html"
PREVIEW = REPO / "docs" / "pages" / "web-09-b" / "preview.html"
ARTICLE_URLS = (
    "https://www.roadsoftimes.com/2026/06/panzermuseum.html",
    "https://www.roadsoftimes.com/2026/07/blog-post.html",
    "https://www.roadsoftimes.com/2026/07/lkii.html",
    "https://www.roadsoftimes.com/2026/06/panzer-i.html",
)
CATALOG_URL = (
    "https://www.roadsoftimes.com/p/catalog.html?museum=Deutsches%20Panzermuseum"
)
EXCLUDED_URLS = (
    "https://www.roadsoftimes.com/2026/06/panzer-ii.html",
    "https://www.roadsoftimes.com/2026/06/2026.html",
    "https://www.roadsoftimes.com/p/panzer-i.html",
    "museum=Deutsches%20Panzermuseum%20Munster",
)


class Web09BCollectionPageTest(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.page = PAGE.read_text(encoding="utf-8")
        cls.preview = PREVIEW.read_text(encoding="utf-8")

    def test_page_links_four_articles_and_verified_catalog(self):
        for url in ARTICLE_URLS:
            self.assertIn(f'href="{url}"', self.page)
        self.assertIn(f'href="{CATALOG_URL}"', self.page)
        self.assertGreaterEqual(self.page.count(ARTICLE_URLS[0]), 2)

    def test_page_excludes_other_museum_and_non_article_urls(self):
        for url in EXCLUDED_URLS:
            self.assertNotIn(url, self.page)
            self.assertNotIn(url, self.preview)

    def test_page_uses_owner_spellings_and_stays_crawlable(self):
        self.assertIn("Мюнстер", self.page)
        self.assertIn("Deutsches Panzermuseum Munster", self.page)
        self.assertNotIn("Münster", self.page)
        self.assertNotIn("<img", self.page)
        self.assertIn('lang="ru"', self.page)
        self.assertIn(":focus", self.page)
        self.assertNotIn("javascript:", self.page.lower())

    def test_preview_repeats_the_same_collection_links(self):
        for url in ARTICLE_URLS + (CATALOG_URL,):
            self.assertIn(url, self.preview)
        self.assertIn("Коллекция: Panzermuseum Мюнстер", self.preview)


if __name__ == "__main__":
    unittest.main()
