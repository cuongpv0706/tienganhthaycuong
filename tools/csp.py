#!/usr/bin/env python3
"""Sinh file _headers: header bảo mật + Content-Security-Policy riêng cho từng trang.
CSP dùng băm SHA-256 của từng đoạn <script> nội tuyến, nên script lạ chèn vào trang (XSS) sẽ KHÔNG chạy.
Chạy sau khi sinh trang:  python3 tools/csp.py   (chạy từ thư mục dự án)"""
import re, glob, base64, hashlib, os

OUT = os.environ.get('OUT') or os.getcwd()
os.chdir(OUT)

def hashes(html):
    hs = []
    for m in re.finditer(r'<script(\s[^>]*)?>(.*?)</script>', html, re.S | re.I):
        attrs, body = m.group(1) or '', m.group(2)
        if re.search(r'\ssrc\s*=', attrs): continue
        if not body.strip(): continue
        if re.search(r'type\s*=\s*["\']?(application/(ld\+)?json|importmap)', attrs, re.I): pass
        hs.append("'sha256-" + base64.b64encode(hashlib.sha256(body.encode('utf8')).digest()).decode() + "'")
    return sorted(set(hs))

BASE_SCRIPT = ["'self'", "'wasm-unsafe-eval'", 'https://www.gstatic.com', 'https://apis.google.com']
OCR = ['https://cdn.jsdelivr.net/npm/tesseract.js@5/', 'https://cdn.jsdelivr.net/npm/tesseract.js-core@5/']
FIRE_FRAMES = ['https://*.firebaseapp.com', 'https://accounts.google.com', 'https://content.googleapis.com', 'https://apis.google.com']
MEDIA_FRAMES = ['https://www.youtube-nocookie.com', 'https://drive.google.com']

# Trang duy nhất được khung của CHÍNH web này nhúng (xem trước đề trong trang Soạn đề). Trang web khác vẫn không nhúng được.
SELF_FRAMED = {'lam-bai.html'}

def policy(page, hs):
    ocr = page in ('tao-de.html', 'quan-tri.html', 'tron-de.html')
    script = BASE_SCRIPT + hs + (OCR if ocr else [])
    connect = ["'self'", 'https://*.googleapis.com', 'https://www.gstatic.com', 'https://*.firebaseapp.com', 'https://api.dictionaryapi.dev']
    if ocr: connect += ['https://cdn.jsdelivr.net', 'https://tessdata.projectnaptha.com']
    d = [
        ("default-src", ["'self'"]),
        ("script-src", script),
        ("style-src", ["'self'", "'unsafe-inline'", 'https://fonts.googleapis.com']),
        ("font-src", ["'self'", 'https://fonts.gstatic.com', 'data:']),
        ("img-src", ["'self'", 'data:', 'blob:', 'https:']),
        ("media-src", ["'self'", 'blob:', 'https:']),
        ("connect-src", connect),
        ("frame-src", ["'self'"] + FIRE_FRAMES + MEDIA_FRAMES),
        ("worker-src", ["'self'", 'blob:']),
        ("object-src", ["'none'"]),
        ("base-uri", ["'self'"]),
        ("form-action", ["'self'"]),
        ("frame-ancestors", ["'self'"] if page in SELF_FRAMED else ["'none'"]),
        ("upgrade-insecure-requests", []),
    ]
    return '; '.join(k + (' ' + ' '.join(v) if v else '') for k, v in d)

COMMON = """  X-Content-Type-Options: nosniff
  X-Frame-Options: {XFO}
  Referrer-Policy: strict-origin-when-cross-origin
  Permissions-Policy: camera=(), microphone=(self), geolocation=(), payment=(), usb=(), interest-cohort=()
  Strict-Transport-Security: max-age=31536000
  Cross-Origin-Opener-Policy: same-origin-allow-popups
  X-Permitted-Cross-Domain-Policies: none
  Cache-Control: public, max-age=0, must-revalidate
"""
lines = ['# Tạo tự động bởi tools/csp.py: đừng sửa tay (chạy lại csp.py sau khi đổi trang).', '# Mỗi trang có CSP riêng, chỉ cho chạy script có chữ ký (băm SHA-256) và script cùng tên miền.', '']
pages = sorted(glob.glob('*.html'))
for f in pages:
    html = open(f, encoding='utf8').read()
    csp = policy(f, hashes(html))
    slug = f[:-5]
    paths = ['/' + f, '/' + slug] + (['/'] if f == 'index.html' else [])
    for p in paths:
        lines.append(p); lines.append(COMMON.rstrip('\n').replace('{XFO}', 'SAMEORIGIN' if f in SELF_FRAMED else 'DENY')); lines.append('  Content-Security-Policy: ' + csp); lines.append('')
lines += ['/assets/*', '  Cache-Control: public, max-age=0, must-revalidate', '  X-Content-Type-Options: nosniff', '  Cross-Origin-Resource-Policy: same-origin', '']
open('_headers', 'w', encoding='utf8').write('\n'.join(lines))
print('đã sinh _headers cho', len(pages), 'trang;', max(len(l) for l in lines), 'ký tự (dòng dài nhất, giới hạn 2000)')
