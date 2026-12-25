"""產生標題字型子集與圖示。需要 fonttools、brotli、Pillow。
用法：python tools/make_assets.py <LXGWMarkerGothic-Regular.ttf>"""
import sys,re,glob,subprocess,os
from PIL import Image,ImageDraw
os.chdir(os.path.join(os.path.dirname(os.path.abspath(__file__)),'..'))
os.makedirs('assets/icons',exist_ok=True)
if len(sys.argv)>1:
    s=open('index.html',encoding='utf8').read()+''.join(open(f,encoding='utf8').read() for f in ['src/app.js','src/data/eras.js','src/ui/map.js'])
    ch=''.join(sorted(set(re.findall(r'[\u3000-\u9fff\uff00-\uffef]',s))|set(map(chr,range(32,127)))))
    open('assets/fonts/_c.txt','w',encoding='utf8').write(ch)
    subprocess.run([sys.executable,'-m','fontTools.subset',sys.argv[1],'--text-file=assets/fonts/_c.txt','--flavor=woff2','--output-file=assets/fonts/title.woff2','--layout-features=*'],check=True);os.remove('assets/fonts/_c.txt');print('字數',len(ch),os.path.getsize('assets/fonts/title.woff2'))
def icon(n,pad):
    k=4;S=n*k;i=Image.new('RGB',(S,S),'#F3F5F1');d=ImageDraw.Draw(i);u=S*(1-2*pad)/100;o=S*pad
    P=lambda *a:[(o+x*u,o+y*u) for x,y in a]
    d.rectangle([0,o+80*u,S,S],fill='#1D2B2A')
    d.polygon(P((8,80),(8,44),(50,12),(92,44),(92,80),(82,80),(82,49),(50,25),(18,49),(18,80)),fill='#C8371F')
    d.rectangle([*P((18,60))[0],*P((82,64))[0]],fill='#C8371F')
    d.polygon(P((44,60),(50,46),(56,60)),fill='#E0962F')
    d.rectangle([*P((26,68))[0],*P((42,80))[0]],fill='#2F6F8F')
    return i.resize((n,n),Image.LANCZOS)
icon(192,.08).save('assets/icons/icon-192.png');icon(512,.08).save('assets/icons/icon-512.png');icon(512,.2).save('assets/icons/maskable-512.png');icon(180,.1).save('assets/icons/apple-touch-icon.png')
open('assets/icons/icon.svg','w').write('<svg xmlns="http://www.w3.org/2000/svg" viewBox="-8 -8 116 116"><path fill="#F3F5F1" d="M-8-8h116v116H-8z"/><path fill="#1D2B2A" d="M-8 80h116v28H-8z"/><path fill="#C8371F" fill-rule="evenodd" d="M8 80V44L50 12l42 32v36H82V64H18v16zM18 60h64V49L50 25 18 49z"/><path fill="#E0962F" d="M44 60l6-14 6 14z"/><path fill="#2F6F8F" d="M26 68h16v12H26z"/></svg>')
