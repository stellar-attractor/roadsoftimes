#!/usr/bin/env python3
"""Validate and package the canonical Roads of Times Blogger XML.

The live export is the editable source of truth. The legacy GameTown generator
at commit 9046820 does not preserve the later Blogger Layout state. Never
overwrite the tracked source or a dated backup when preparing a candidate.
No network access or third-party dependencies are required.
"""
import argparse
import hashlib
from html.parser import HTMLParser
import os
from pathlib import Path
import sys
import tempfile
import xml.etree.ElementTree as ET


ROOT = Path(__file__).resolve().parent
SOURCE = ROOT / "template" / "roadsoftimes.xml"
PREVIEW_DIR = ROOT / "preview"
OUTPUT = PREVIEW_DIR / "roadsoftimes.xml"
BLOGGER_NS = "http://www.google.com/2005/gml/b"
XHTML_NS = "http://www.w3.org/1999/xhtml"
REQUIRED_WIDGETS = {"Blog1", "HTML4", "HTML6", "HTML13"}
MEDIA_RUNTIME = "https://cdn.roadsoftimes.com/js/media-runtime.js"


class ScriptSources(HTMLParser):
    """Collect actual script src attributes in exported Layout HTML."""
    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.sources = []

    def handle_starttag(self, tag, attrs):
        if tag == "script":
            src = dict(attrs).get("src")
            if src:
                self.sources.append(src)


def validate_theme(data: bytes) -> None:
    """Check XML syntax and the baseline-critical live integration anchors."""
    root = ET.fromstring(data)
    if root.tag != f"{{{XHTML_NS}}}html":
        raise ValueError("Expected a Blogger XHTML root")
    widget_ids = [
        element.attrib.get("id")
        for element in root.iter(f"{{{BLOGGER_NS}}}widget")
    ]
    if any(not ident for ident in widget_ids) or len(widget_ids) != len(set(widget_ids)):
        raise ValueError("Missing or duplicate Blogger widget IDs")
    missing = REQUIRED_WIDGETS - set(widget_ids)
    if missing:
        raise ValueError("Required Blogger widgets absent: " + ", ".join(sorted(missing)))
    sources = [
        element.attrib.get("src", "")
        for element in root.iter(f"{{{XHTML_NS}}}script")
    ]
    # Blogger exports custom HTML widget bodies as CDATA/text. Inspect those
    # actual HTML script elements without serializing or rewriting the XML.
    for setting in root.iter(f"{{{BLOGGER_NS}}}widget-setting"):
        if setting.get("name") == "content" and setting.text:
            parser = ScriptSources()
            parser.feed(setting.text)
            parser.close()
            sources.extend(parser.sources)
    if not any(src.partition("?")[0] == MEDIA_RUNTIME for src in sources):
        raise ValueError("Roads media-runtime.js integration absent")


def write_preview(data: bytes) -> None:
    """Write a validated preview atomically; refuse redirected output paths."""
    if PREVIEW_DIR.is_symlink() or OUTPUT.is_symlink():
        raise ValueError("Preview path must not be a symbolic link")
    PREVIEW_DIR.mkdir(parents=True, exist_ok=True)
    if OUTPUT.resolve() == SOURCE.resolve():
        raise ValueError("Preview must not overwrite the canonical XML")
    # Write a separate temporary file then replace only the preview pathname.
    # This also avoids modifying another inode through an existing hard link.
    temporary = None
    try:
        with tempfile.NamedTemporaryFile(
            mode="wb", prefix=".roadsoftimes-", suffix=".xml",
            dir=PREVIEW_DIR, delete=False
        ) as handle:
            temporary = Path(handle.name)
            handle.write(data)
        os.replace(temporary, OUTPUT)
    finally:
        if temporary is not None and temporary.exists():
            temporary.unlink()


def main(argv=None) -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--check", action="store_true",
                        help="validate and report hash without creating a preview")
    args = parser.parse_args(argv)
    try:
        data = SOURCE.read_bytes()
        validate_theme(data)
        digest = hashlib.sha256(data).hexdigest()
        if not args.check:
            write_preview(data)
            if OUTPUT.read_bytes() != data:
                raise ValueError("Preview differs from source")
            print(f"Preview: {OUTPUT.relative_to(ROOT)}")
        print(f"XML: VALID | SHA-256: {digest} | bytes: {len(data)}")
        return 0
    except (OSError, ET.ParseError, ValueError) as error:
        print(f"Theme build failed: {error}", file=sys.stderr)
        return 1


if __name__ == "__main__":
    sys.exit(main())
