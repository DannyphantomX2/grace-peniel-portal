#!/usr/bin/env python3
"""Adds a "Sign in" button to the school website's navigation (desktop and phone menu).
Usage: python3 add-signin.py https://your-portal-address.vercel.app ~/grace-peniel-college-website/index.html"""
import pathlib, re, sys

if len(sys.argv) != 3 or not sys.argv[1].startswith('https://'):
    sys.exit('Usage: python3 add-signin.py https://your-portal-address ~/path/to/index.html')
url, path = sys.argv[1].rstrip('/'), pathlib.Path(sys.argv[2]).expanduser()
html = path.read_text(encoding='utf8')
if 'data-portal="signin"' in html:
    sys.exit('The Sign in button is already on this page. Nothing changed.')

desktop = re.search(r'<a href="#admissions"\s+class="btn-shiny text-xs[^"]*">\s*APPLY', html)
phone = re.search(r'<a href="#admissions"\s+class="btn-shiny text-center text-lg[^"]*">\s*Apply Now', html)
if not desktop or not phone:
    sys.exit('Could not find the APPLY NOW buttons, so nothing was changed. Send me the nav section of index.html.')

d_btn = (f'<a href="{url}" data-portal="signin" class="text-xs font-bold text-white px-5 py-2.5 rounded-full '
         f'tracking-wide border border-white/25 hover:bg-white/10 transition-colors">SIGN IN</a>\n                    ')
p_btn = (f'<a href="{url}" data-portal="signin" class="mobile-link text-3xl font-display font-semibold '
         f'text-sky-400 hover:text-white transition-colors">Sign in</a>\n            ')
# insert the later one first so the earlier position does not move
for m, btn in sorted([(desktop, d_btn), (phone, p_btn)], key=lambda x: -x[0].start()):
    html = html[:m.start()] + btn + html[m.start():]
path.with_suffix('.html.bak').write_text(path.read_text(encoding='utf8'), encoding='utf8')  # backup of the original
path.write_text(html, encoding='utf8')
print('Done. Added Sign in to the top menu and the phone menu. A backup was saved as index.html.bak')
