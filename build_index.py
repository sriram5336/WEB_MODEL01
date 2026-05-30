#!/usr/bin/env python3
"""Build a self-contained index.html that works from file:// by embedding
all JS modules inline and the cupboard GLB as base64. Run from repo root."""

import pathlib, re

ROOT = pathlib.Path(__file__).parent
b64 = pathlib.Path("/tmp/cupboard.b64").read_text().strip()

products_js = (ROOT / "js" / "products.js").read_text()
builders_js = (ROOT / "js" / "builders.js").read_text()
scene_js    = (ROOT / "js" / "scene.js").read_text()
app_js      = (ROOT / "js" / "app.js").read_text()

# Strip ES module imports/exports for the in-page inline module.
def strip_modules(s):
    out = []
    skip = False
    for line in s.splitlines():
        t = line.strip()
        if skip:
            out.append(line)
            if t.endswith(";") or t.endswith("}"):
                skip = False
            continue
        if t.startswith("import "):
            if not (t.endswith(";") or t.endswith("}")):
                # multi-line import
                skip = True
            continue
        out.append(line)
    s2 = "\n".join(out)
    # Strip 'export ' qualifiers (keep the declarations themselves).
    s2 = re.sub(r"^export\s+(const|function|class|let|var)\b", r"\1", s2, flags=re.MULTILINE)
    return s2

products_js = strip_modules(products_js)
builders_js = strip_modules(builders_js)
scene_js    = strip_modules(scene_js)
app_js      = strip_modules(app_js)

# Read existing index.html shell (everything up to the importmap script).
existing_html = (ROOT / "index.html").read_text()
shell_end = existing_html.rfind('<script type="importmap">')
if shell_end < 0:
    raise SystemExit("Could not find importmap marker in index.html")
shell = existing_html[:shell_end]

inline = f"""<script type="importmap">
{{
  "imports": {{
    "three":          "https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js",
    "three/addons/":  "https://cdn.jsdelivr.net/npm/three@0.160.0/examples/jsm/"
  }}
}}
</script>

<script type="module">
import * as THREE from 'three';
import {{ GLTFLoader }} from 'three/addons/loaders/GLTFLoader.js';
import {{ OrbitControls }} from 'three/addons/controls/OrbitControls.js';

// ── Embedded cupboard.glb as base64 (so the page works from file://) ────────
const CUPBOARD_GLB_B64 = "{b64}";
function b64ToBlobUrl(b) {{
  const bin = atob(b);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return URL.createObjectURL(new Blob([bytes], {{ type: 'model/gltf-binary' }}));
}}
const CUPBOARD_GLB_URL = b64ToBlobUrl(CUPBOARD_GLB_B64);

// =========================== products =====================================
{products_js}

// Redirect 'cupboard.glb' to the embedded blob URL so no fetch is needed.
for (const p of PRODUCTS) {{ if (p.glb === 'cupboard.glb') p.glb = CUPBOARD_GLB_URL; }}

// =========================== builders =====================================
{builders_js}

// =========================== scene ========================================
{scene_js}

// =========================== app ==========================================
{app_js}
</script>

</body>
</html>
"""

out_html = shell + inline
(ROOT / "index.html").write_text(out_html)
print(f"Wrote {ROOT / 'index.html'}: {len(out_html):,} bytes")
