import re,glob,os
R=lambda f:open('src/'+f).read()
css=R('style.css')
pre=[R(f) for f in ['stimulus.js','data.js','data_real.js','data_sb.js']]
mods=sorted(f for f in os.listdir('src') if re.match(r'\d\d_.*\.js$',f))
js="\n".join(pre+[R(f) for f in mods])
head='<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><meta name="color-scheme" content="light dark"><meta name="robots" content="noindex,nofollow">'
redir='<script>if(location.protocol==="file:"){location.replace("photobook_offline.html")}</script>'
std=f'<!doctype html><html lang="en"><head>{head}{redir}<title>Digital Justice and NCAII Remediation</title><style>{css}</style></head><body><div id="root"></div><script>{js}</script></body></html>'
open('index.html','w').write(std)
art=f'<title>Photobook study preview</title><style>{css}</style><div id="root"></div><script>window.SEGMAP={{"selfie_segmentation.tflite":"selfie_segmentation.tflite.wasm","selfie_segmentation.binarypb":"selfie_segmentation.binarypb.wasm"}};</script><script>{js}</script>'
open('page.html','w').write(art)
open('/tmp/bundle.js','w').write(js)
print(len(std))
# Offline build: one file with photos, manifests and the cutout model embedded, so it works from a double-click (file://).
import base64,json
def b64(p,mt):return 'data:%s;base64,%s'%(mt,base64.b64encode(open(p,'rb').read()).decode())
emb={}
feed=json.load(open('photos/feed.json'));scn=json.load(open('photos/scenes.json'))
for it in feed.get('feed',[]):
    if it.get('file') and os.path.exists('photos/'+it['file']):emb[it['file']]=b64('photos/'+it['file'],'image/jpeg')
if feed.get('standin') and os.path.exists('photos/'+feed['standin']):emb[feed['standin']]=b64('photos/'+feed['standin'],'image/jpeg')
for v in ('A2','A3'):
    for f in scn.get(v,[]):
        if os.path.exists('photos/scenes/'+f):emb['scenes/'+f]=b64('photos/scenes/'+f,'image/jpeg')
V='vendor/selfie/'
for f,mt in [('selfie_segmentation.js','text/javascript'),('selfie_segmentation_solution_simd_wasm_bin.js','text/javascript'),('selfie_segmentation_solution_simd_wasm_bin.wasm','application/wasm'),('selfie_segmentation.tflite','application/octet-stream'),('selfie_segmentation.binarypb','application/octet-stream')]:
    if os.path.exists(V+f):emb[V+f]=b64(V+f,mt)
pre_js='window.PB_EMBED=%s;window.PB_MANIFEST=%s;'%(json.dumps(emb,separators=(',',':')),json.dumps({'feed':feed,'scenes':scn},separators=(',',':')))
off=std.replace(redir,'').replace('<script>'+js,'<script>'+pre_js+js)
open('photobook_offline.html','w').write(off)
print('offline',len(off),'embedded',len(emb))
