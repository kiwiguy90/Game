# Builds the single-file game: python3 src/assemble.py blackthorn-manor.html
# Inlines vendor/three-r128.min.js and every src/*.js (in name order) into shell.html.
import glob, os, sys
S = os.path.dirname(os.path.abspath(__file__))
shell = open(os.path.join(S, 'shell.html')).read()
three_path = os.path.join(S, '..', 'vendor', 'three-r128.min.js')
if not os.path.exists(three_path): three_path = os.path.join(S, '..', 'package', 'build', 'three.min.js')
three = open(three_path).read().replace('</script', '<\\/script')
parts = []
# the photographed surfaces (assets/tex): packed in as data, so the game stays one file that runs offline
import base64, json
A = os.path.join(S, '..', 'assets', 'tex')
if os.path.exists(os.path.join(A, 'manifest.json')):
    tex = {}
    for kind, info in sorted(json.load(open(os.path.join(A, 'manifest.json'))).items()):
        e = {k: info[k] for k in ('size', 'res', 'grey', 'mean', 'meanS', 'grain', 'ao', 'rough', 'metal')}
        for key, suffix, mime in (('a', '_a.webp', 'image/webp'), ('n', '_n.jpg', 'image/jpeg'), ('r', '_r.jpg', 'image/jpeg')):
            fp = os.path.join(A, kind + suffix)
            if os.path.exists(fp): e[key] = 'data:%s;base64,%s' % (mime, base64.b64encode(open(fp, 'rb').read()).decode())
        tex[kind] = e
    # real objects (assets/models): each one's thinned shape and its own maps
    models = {}
    MD = os.path.join(S, '..', 'assets', 'models')
    if os.path.exists(os.path.join(MD, 'manifest.json')):
        for mid, info in sorted(json.load(open(os.path.join(MD, 'manifest.json'))).items()):
            e = {k: info[k] for k in ('nv', 'ni', 'bb', 'uv', 'res', 'mean', 'alpha', 'ao', 'rough', 'metal', 'top', 'cover')}
            e['g'] = base64.b64encode(open(os.path.join(MD, mid + '.bin'), 'rb').read()).decode()
            for key, suffix, mime in (('a', '_a.webp', 'image/webp'), ('n', '_n.jpg', 'image/jpeg'), ('r', '_r.jpg', 'image/jpeg')):
                fp = os.path.join(MD, mid + suffix)
                if os.path.exists(fp): e[key] = 'data:%s;base64,%s' % (mime, base64.b64encode(open(fp, 'rb').read()).decode())
            models[mid] = e
    # real plants (assets/plants): each one's wood and leaves, with the sheet its boughs are cut from
    plants = {}
    PD = os.path.join(S, '..', 'assets', 'plants')
    if os.path.exists(os.path.join(PD, 'manifest.json')):
        for pid, info in sorted(json.load(open(os.path.join(PD, 'manifest.json'))).items()):
            e = dict(info)
            e['g'] = base64.b64encode(open(os.path.join(PD, pid + '.bin'), 'rb').read()).decode()
            for key, suffix, mime in (('a', '_a.webp', 'image/webp'), ('n', '_n.jpg', 'image/jpeg'), ('r', '_r.jpg', 'image/jpeg')):
                fp = os.path.join(PD, pid + suffix)
                if os.path.exists(fp): e[key] = 'data:%s;base64,%s' % (mime, base64.b64encode(open(fp, 'rb').read()).decode())
            plants[pid] = e
    parts.append('<script id="bm-assets">\nwindow.BM_ASSETS = %s;\n</script>' % json.dumps({'tex': tex, 'models': models, 'plants': plants}, separators=(',', ':')))
for f in sorted(glob.glob(os.path.join(S, '*.js'))):
    name = os.path.basename(f)[:-3]
    parts.append('<script id="bm-%s">\n%s</script>' % (name, open(f).read()))
out = shell.replace('/*THREE*/', three).replace('<!--GAME-->', '\n'.join(parts))
open(sys.argv[1], 'w').write(out)
print('wrote', sys.argv[1], len(out))
