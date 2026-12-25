"""打包成可上傳 GitHub 的 ZIP：python tools/pack.py"""
import os,zipfile
R=os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)),'..'));N='human-dwellings-3d';os.makedirs(R+'/dist',exist_ok=True)
skip={'node_modules','.dev','dist','.claude','.git'};n=0
with zipfile.ZipFile(f'{R}/dist/{N}.zip','w',zipfile.ZIP_DEFLATED,compresslevel=9) as z:
    for d,ds,fs in os.walk(R):
        ds[:]=sorted(x for x in ds if x not in skip)
        for f in sorted(fs):
            p=os.path.join(d,f);z.write(p,N+'/'+os.path.relpath(p,R).replace(os.sep,'/'));n+=1
print(n,'個檔案',round(os.path.getsize(f'{R}/dist/{N}.zip')/1e6,2),'MB')
