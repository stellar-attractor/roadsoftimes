#!/usr/bin/env python3
"""Refresh the already-patched Roads theme with the WEB-7 GA4 adapter."""
from pathlib import Path
import subprocess

ROOT = Path(__file__).resolve().parents[1]
XML = ROOT / "template" / "roadsoftimes.xml"
NOTICE = (ROOT / "docs" / "consent" / "privacy-notice-draft.html").read_text(encoding="utf-8")
NOTICE_BODY = NOTICE.split("<article>", 1)[1].split("</article>", 1)[0]


def git_show(path: str) -> str:
    return subprocess.check_output(["git", "show", f"HEAD:{path}"], cwd=ROOT, text=True)


def cdata(source: str) -> str:
    if "]]>" in source:
        raise ValueError("CDATA terminator in source")
    return "<script type='text/javascript'>\n//<![CDATA[\n" + source + "\n//]]>\n</script>\n"


def replace_once(xml: str, old: str, new: str, label: str) -> str:
    if old not in xml:
        raise ValueError(label + " not found")
    return xml.replace(old, new, 1)


def current_notice_body(xml: str) -> str:
    start = xml.find("<div id='rot-privacy-notice' hidden='hidden'>")
    end = xml.find("<p><button type='button' data-notice-close='privacy'", start)
    if start < 0 or end < 0:
        raise ValueError("notice block not found")
    return xml[start + len("<div id='rot-privacy-notice' hidden='hidden'>") : end]


def main() -> None:
    xml = XML.read_text(encoding="utf-8")
    xml = replace_once(xml, git_show("consent/vendor/consent-core.js"), (ROOT / "consent/vendor/consent-core.js").read_text(encoding="utf-8"), "consent-core")
    xml = replace_once(xml, git_show("consent/vendor/roadsoftimes.json"), (ROOT / "consent/vendor/roadsoftimes.json").read_text(encoding="utf-8"), "manifest")
    xml = replace_once(xml, current_notice_body(xml), NOTICE_BODY, "notice")
    old_adapter = git_show("consent/roads-consent.js")
    new_adapter = (ROOT / "consent/roads-consent.js").read_text(encoding="utf-8")
    xml = replace_once(xml, old_adapter, new_adapter, "adapter")
    ga4 = (ROOT / "consent/ga4-loader.js").read_text(encoding="utf-8")
    old_ga4 = git_show("consent/ga4-loader.js")
    if old_ga4 in xml and old_ga4 != ga4:
        xml = replace_once(xml, old_ga4, ga4, "ga4")
    elif ga4 not in xml:
        xml = replace_once(xml, cdata(new_adapter), cdata(ga4) + cdata(new_adapter), "ga4 insert")
    XML.write_text(xml, encoding="utf-8")
    print(f"Synced {XML}")


if __name__ == "__main__":
    main()
