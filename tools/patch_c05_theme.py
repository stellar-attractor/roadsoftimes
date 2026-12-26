#!/usr/bin/env python3
"""Apply the C05 Consent V1 patch to the canonical Roads Blogger XML."""
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
XML = ROOT / "template" / "roadsoftimes.xml"
SIDEBAR = (ROOT / "widgets" / "sidebar-tabs.html").read_text(encoding="utf-8")
CORE = (ROOT / "consent" / "vendor" / "consent-core.js").read_text(encoding="utf-8")
STORE = (ROOT / "consent" / "vendor" / "preferences-store.js").read_text(encoding="utf-8")
UI = (ROOT / "consent" / "vendor" / "consent-ui.js").read_text(encoding="utf-8")
CSS = (ROOT / "consent" / "vendor" / "consent-ui.css").read_text(encoding="utf-8")
MANIFEST = (ROOT / "consent" / "vendor" / "roadsoftimes.json").read_text(encoding="utf-8")
ADAPTER = (ROOT / "consent" / "roads-consent.js").read_text(encoding="utf-8")
GA4 = (ROOT / "consent" / "ga4-loader.js").read_text(encoding="utf-8")
NOTICE = (ROOT / "docs" / "consent" / "privacy-notice-draft.html").read_text(encoding="utf-8")

PLUSONE = """<script src='http://apis.google.com/js/plusone.js' type='text/javascript'>
{lang: &#39;en-US&#39;}
</script>
"""

STARS = """    <b:if cond='data:top.showStars'>
      <script src='//www.google.com/jsapi' type='text/javascript'/>
      <script type='text/javascript'>
        google.load(&quot;annotations&quot;, &quot;1&quot;, {&quot;locale&quot;: &quot;<data:top.languageCode/>&quot;});
        function initialize() {
          google.annotations.setApplicationId(<data:top.blogspotReviews/>);
          google.annotations.createAll();
          google.annotations.fetch();
        }
        google.setOnLoadCallback(initialize);
      </script>
    </b:if>
"""

OLD_VIEW = """<script>
function rotSetView(v){
  var grid = document.querySelector(&#39;.rot-posts-grid&#39;);
  var btnCards = document.getElementById(&#39;btn-cards&#39;);
  var btnFeed  = document.getElementById(&#39;btn-feed&#39;);
  if(!grid) return;
  if(v === &#39;feed&#39;){
    grid.classList.add(&#39;view-feed&#39;);
    if(btnCards) btnCards.classList.remove(&#39;active&#39;);
    if(btnFeed)  btnFeed.classList.add(&#39;active&#39;);
  } else {
    grid.classList.remove(&#39;view-feed&#39;);
    if(btnCards) btnCards.classList.add(&#39;active&#39;);
    if(btnFeed)  btnFeed.classList.remove(&#39;active&#39;);
  }
  try{ localStorage.setItem(&#39;rot-view&#39;, v); } catch(e){}
}
(function(){
  var saved;
  try{ saved = localStorage.getItem(&#39;rot-view&#39;); } catch(e){}
  if(saved) rotSetView(saved);
})();
</script>
"""

NEW_VIEW = """<script>
function rotApplyView(v){
  var grid = document.querySelector(&#39;.rot-posts-grid&#39;);
  var btnCards = document.getElementById(&#39;btn-cards&#39;);
  var btnFeed  = document.getElementById(&#39;btn-feed&#39;);
  if(!grid) return;
  if(v === &#39;feed&#39;){
    grid.classList.add(&#39;view-feed&#39;);
    if(btnCards) btnCards.classList.remove(&#39;active&#39;);
    if(btnFeed)  btnFeed.classList.add(&#39;active&#39;);
  } else {
    grid.classList.remove(&#39;view-feed&#39;);
    if(btnCards) btnCards.classList.add(&#39;active&#39;);
    if(btnFeed)  btnFeed.classList.remove(&#39;active&#39;);
  }
}
function rotSetView(v){
  rotApplyView(v);
  if(window.RoadsConsent){ window.RoadsConsent.setView(v); }
}
(function(){
  var saved = &#39;cards&#39;;
  if(window.RoadsConsent){ saved = window.RoadsConsent.restoreView() || &#39;cards&#39;; }
  rotApplyView(saved);
})();
</script>
"""

CONSENT_CSS = """
/* Consent V1 on the dark Roads theme. Must follow vendor CSS. */
.il-consent-banner,
.il-consent-settings,
#rot-privacy-notice{
  background:#1a1a0e;
  color:#e0dbcd;
  border:1px solid #3a3520;
  font-family:'PT Sans',Arial,sans-serif;
}
.il-consent-banner h2,
.il-consent-settings h2,
#rot-privacy-notice h1,
#rot-privacy-notice h2{
  font-family:'Oswald',sans-serif;
  font-weight:500;
  letter-spacing:1px;
  text-transform:uppercase;
  color:#fbfaf6;
}
.il-consent-banner p,
.il-consent-settings,
.il-consent-purpose,
#rot-privacy-notice p,
#rot-privacy-notice li{
  color:#e0dbcd;
}
.il-consent-settings a,
#rot-privacy-notice a{
  color:#d7bf7b;
}
.il-consent-actions button,
.il-consent-footer-button,
#rot-privacy-notice button{
  background:transparent;
  color:#e0dbcd;
  border:1px solid #7a7060;
  font-family:'Oswald',sans-serif;
  font-size:13px;
  letter-spacing:1.5px;
  text-transform:uppercase;
}
.il-consent-actions button:hover,
.il-consent-footer-button:hover,
#rot-privacy-notice button:hover{
  border-color:#8a6f2e;
  color:#d7bf7b;
}
.il-consent-actions button:focus,
.il-consent-footer-button:focus,
.il-consent-settings input:focus,
#rot-privacy-notice button:focus{
  outline:2px solid #c9a84c;
  outline-offset:2px;
}
.il-consent-settings{
  max-height:80vh;
  overflow:auto;
}
#rot-privacy-notice{
  position:fixed;
  inset:8% 1rem auto;
  z-index:60;
  max-width:42rem;
  margin:0 auto;
  padding:1rem;
  max-height:80vh;
  overflow:auto;
}
#rot-privacy-notice[hidden]{display:none!important}
#rot-privacy-notice h1{font-size:22px;margin:0 0 12px}
#rot-privacy-notice h2{font-size:16px;margin:18px 0 8px}
#rot-privacy-notice p,
#rot-privacy-notice ul{margin:0 0 10px}
#rot-privacy-notice ul{padding-left:1.2rem}
.rot-footer-links .il-consent-footer-link{
  font-size:12px;
  color:#ada598;
}
.rot-footer-links .il-consent-footer-link:hover{
  color:#d7bf7b;
}
"""

NOTICE_BODY = NOTICE.split("<article>", 1)[1].split("</article>", 1)[0]


def cdata_script(source: str) -> str:
    if "]]>" in source:
        raise ValueError("Vendor or adapter source contains CDATA terminator")
    return "<script type='text/javascript'>\n//<![CDATA[\n" + source + "\n//]]>\n</script>\n"


def patch(xml: str) -> str:
    if "il-consent-manifest" in xml:
        raise ValueError("Consent patch already applied")
    if PLUSONE not in xml:
        raise ValueError("plusone.js block not found")
    if STARS not in xml:
        raise ValueError("Google annotations block not found")
    if OLD_VIEW not in xml:
        raise ValueError("rotSetView block not found")

    start = xml.find("<b:widget-setting name='content'><![CDATA[<!-- ═")
    html10 = xml.find("ВИДЖЕТ: Метки / Архив (HTML10)")
    if html10 < 0:
        raise ValueError("HTML10 widget not found")
    cdata_start = xml.rfind("<![CDATA[", 0, html10)
    cdata_end = xml.find("]]></b:widget-setting>", html10)
    if cdata_start < 0 or cdata_end < 0:
        raise ValueError("HTML10 CDATA bounds not found")
    xml = xml[: cdata_start + len("<![CDATA[")] + SIDEBAR + xml[cdata_end:]

    xml = xml.replace(PLUSONE, "", 1)
    xml = xml.replace(STARS, "", 1)
    xml = xml.replace(OLD_VIEW, NEW_VIEW, 1)

    skin_end = xml.find("]]></b:skin>")
    if skin_end < 0:
        raise ValueError("b:skin end not found")
    xml = xml[:skin_end] + CSS + "\n" + CONSENT_CSS + xml[skin_end:]

    footer_item = "      <li><a href='https://roadsoftimes.blogspot.com/p/blog-page_11.html'>Контакты</a></li>\n"
    if footer_item not in xml:
        raise ValueError("Footer contacts link not found")
    xml = xml.replace(
        footer_item,
        footer_item
        + "      <li><a href='#rot-privacy-notice' data-notice='privacy'>Уведомление о конфиденциальности</a></li>\n"
        + "      <li><span id='rot-consent-footer'></span></li>\n",
        1,
    )

    boot = (
        "<script type='application/json' id='il-consent-manifest'>\n"
        + MANIFEST
        + "</script>\n"
        + "<div id='rot-privacy-notice' hidden='hidden'>"
        + NOTICE_BODY
        + "<p><button type='button' data-notice-close='privacy' onclick='document.getElementById(&#39;rot-privacy-notice&#39;).hidden=true'>Закрыть</button></p>"
        + "</div>\n"
        + cdata_script(CORE)
        + cdata_script(STORE)
        + cdata_script(UI)
        + cdata_script(GA4)
        + cdata_script(ADAPTER)
    )
    marker = "<script>\nfunction rotApplyView(v){"
    if marker not in xml:
        raise ValueError("Patched rotApplyView marker not found")
    xml = xml.replace(marker, boot + marker, 1)
    return xml


def main() -> None:
    original = XML.read_text(encoding="utf-8")
    XML.write_text(patch(original), encoding="utf-8")
    print(f"Patched {XML}")


if __name__ == "__main__":
    main()
