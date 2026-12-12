import json,cv2,numpy as np,subprocess
mods=json.load(open('mods.json'))
for k,m in mods.items():
  n=len(m); cell=9; q=np.full(((n+8)*cell,(n+8)*cell),255,np.uint8)
  for r,row in enumerate(m):
    for x,ch in enumerate(row):
      if ch=='1': q[(r+4)*cell:(r+5)*cell,(x+4)*cell:(x+5)*cell]=0
  W,H=1280,720
  blank=np.full((H,W,3),(70,80,95),np.uint8); cv2.putText(blank,'door camera',(40,80),cv2.FONT_HERSHEY_SIMPLEX,2,(150,160,175),3)
  scene=blank.copy(); s=q.shape[0]; s2=min(560,s); qr=cv2.resize(q,(s2,s2),interpolation=cv2.INTER_NEAREST)
  y0=(H-s2)//2; x0=(W-s2)//2; cv2.rectangle(scene,(x0-30,y0-30),(x0+s2+30,y0+s2+30),(255,255,255),-1)
  scene[y0:y0+s2,x0:x0+s2]=cv2.cvtColor(qr,cv2.COLOR_GRAY2BGR)
  cv2.imwrite(f'{k}_blank.png',blank); cv2.imwrite(f'{k}_qr.png',scene)
  # 2.5s blank then qr for 30s
  subprocess.run(f'ffmpeg -y -loglevel error -loop 1 -t 2.5 -i {k}_blank.png -loop 1 -t 40 -i {k}_qr.png -filter_complex "[0][1]concat=n=2:v=1,fps=15,format=yuv420p" -f yuv4mpegpipe {k}.y4m',shell=True,check=True)
print('ok')
