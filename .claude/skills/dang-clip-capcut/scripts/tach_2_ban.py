# Sau khi CapCut xuat clip (chi co woosh): tao ban TikTok (nguyen ban) + ban Shopee (ghep nhac),
# kem 2 ban nen duoi 10MB de tai len web (cong cu file_upload cua Chrome gioi han 10MB).
# Dung: python tach_2_ban.py <ten du an> "<ten mau>" "<thu muc dich>" "<thu muc tam cho ban tai len>" [file nhac cho Shopee]
import glob, os, re, shutil, subprocess, sys
from chung import DU_AN, XUAT, cong_cu, thoi_luong
ten, mau, dich, tam = sys.argv[1:5]
nhac = sys.argv[5] if len(sys.argv) > 5 else f'{DU_AN}/{ten}/audio/nhac-nen.m4a'
ds = [p for p in glob.glob(XUAT + '/*.mp4') if re.fullmatch(re.escape(ten) + r'(\(\d+\))?\.mp4', os.path.basename(p))]
if not ds:
    sys.exit(f'Chua thay clip {ten}.mp4 trong {XUAT}: CapCut da xuat chua?')
x = max(ds, key=os.path.getmtime)          # xuat lai lan 2 thi CapCut them (1), (2)
if os.path.getmtime(x) < os.path.getmtime(f'{DU_AN}/{ten}/draft_content.json') - 120:
    print('CANH BAO: du an duoc sua SAU khi xuat, co the can xuat lai')
goc = f'{dich}/{mau.replace(" ", "")}'; n = 1; ra = goc
while os.path.exists(ra + '-TikTok.mp4'):
    n += 1; ra = f'{goc}-v{n}'
os.makedirs(dich, exist_ok=True); os.makedirs(tam, exist_ok=True)
ff = [cong_cu('ffmpeg'), '-nostdin', '-v', 'error', '-y']
shutil.copy(x, ra + '-TikTok.mp4')
subprocess.check_call(ff + ['-i', x, '-i', nhac, '-filter_complex',
                            '[0:a][1:a]amix=inputs=2:duration=first:normalize=0,alimiter=limit=0.95[a]', '-map', '0:v', '-map', '[a]',
                            '-c:v', 'copy', '-c:a', 'aac', '-b:a', '192k', ra + '-Shopee.mp4'])
dai = thoi_luong(x)
for k in ('TikTok', 'Shopee'):
    up = f'{tam}/up-{os.path.basename(ra)}-{k}.mp4'; kb = min(5600, int(8.6 * 8000 / dai) - 192)
    while True:
        subprocess.check_call(ff + ['-i', f'{ra}-{k}.mp4', '-c:v', 'h264_nvenc', '-preset', 'p7', '-rc', 'vbr', '-b:v', f'{kb}k',
                                    '-maxrate', f'{int(kb * 1.4)}k', '-bufsize', f'{kb * 2}k', '-pix_fmt', 'yuv420p', '-c:a', 'copy',
                                    '-movflags', '+faststart', up])
        mb = os.path.getsize(up) / 1e6
        if mb < 9.5: break
        kb = int(kb * 0.85)
    print(f'{k}: {ra}-{k}.mp4 | ban tai len {up} ({mb:.1f} MB)')
print(f'Nguon {x}, dai {dai:.1f}s')
