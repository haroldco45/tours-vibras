# Robot de fotos: baja de Wikimedia Commons las fotos de fotos.js que falten y guarda autor y licencia.
import io, json, os, re, sys, time, html, urllib.parse, urllib.request
from PIL import Image
UA = {'User-Agent': 'VibrasPositivasHM-ToursVibras/1.0 (haroldco45@users.noreply.github.com)'}
get = lambda u: urllib.request.urlopen(urllib.request.Request(u, headers=UA), timeout=60).read()
fotos = {k: n.replace("\\'", "'") for k, n in re.findall(r"^  (\w+): \['((?:[^'\\]|\\.)*)'", open('fotos.js', encoding='utf8').read(), re.M)}
try: cred = json.load(open('img/creditos.json'))
except Exception: cred = {}
fallas = 0
for k, n in fotos.items():
    d = f'img/{k}.jpg'
    if os.path.exists(d) and cred.get(k, {}).get('archivo') == n: continue
    try:
        q = urllib.parse.urlencode(dict(action='query', titles='File:' + n, prop='imageinfo', iiprop='url|extmetadata', iiurlwidth=1280, format='json', formatversion=2))
        i = json.loads(get('https://commons.wikimedia.org/w/api.php?' + q))['query']['pages'][0]['imageinfo'][0]
        im = Image.open(io.BytesIO(get(i.get('thumburl') or i['url']))).convert('RGB'); im.thumbnail((1400, 1400)); im.save(d, quality=80, optimize=True, progressive=True)
        m = i.get('extmetadata', {}); limpio = lambda x: html.unescape(re.sub('<[^>]+>', '', m.get(x, {}).get('value') or '')).strip()[:120]
        cred[k] = dict(archivo=n, autor=limpio('Artist') or 'ver enlace', licencia=limpio('LicenseShortName')); print('ok', k)
    except Exception as e: fallas += 1; print('FALLO', k, n, e, file=sys.stderr)
    time.sleep(1)
json.dump(cred, open('img/creditos.json', 'w'), ensure_ascii=False, indent=1)
print('fallas:', fallas)
