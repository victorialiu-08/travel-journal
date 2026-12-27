# Run after any change: python3 dev/build.py  (writes sw.js with the file list and a fresh version)
import glob,hashlib,json,os
os.chdir(os.path.join(os.path.dirname(os.path.abspath(__file__)),'..'))
fs=sorted(['index.html','style.css','data.js','store.js','app.js','manifest.webmanifest']+glob.glob('art/**/*.*',recursive=True)+glob.glob('fonts/*.woff2'))
v=hashlib.sha256(b''.join(open(f,'rb').read() for f in fs)+open('dev/sw.template.js','rb').read()).hexdigest()[:10]
open('sw.js','w').write(open('dev/sw.template.js').read().replace('__V__',v).replace('__FILES__',json.dumps(['./']+[f for f in fs if f!='index.html'])))
print(v,len(fs))
