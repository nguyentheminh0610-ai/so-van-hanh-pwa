# Sau khi CapCut xuat clip (chi co woosh): tao ban TikTok (nguyen ban) + ban Shopee (them nhac, GIU NGUYEN hinh).
# KHONG nen lai hinh: nen h264 xuong duoi 10MB lam long vai bi bet (su co 17/12/2026). Tai len bang tai_nhap.py.
# Dung: python tach_2_ban.py <ten du an> "<ten mau>" "<thu muc dich>" [file nhac cho Shopee]
import glob, os, re, shutil, subprocess, sys
from chung import DU_AN, XUAT, cong_cu, thoi_luong
ten, mau, dich = sys.argv[1:4]
nhac = sys.argv[4] if len(sys.argv) > 4 else f'{DU_AN}/{ten}/audio/nhac-nen.m4a'
ds = [p for p in glob.glob(XUAT + '/*.mp4') if re.fullmatch(re.escape(ten) + r'(\(\d+\))?\.mp4', os.path.basename(p))]
if not ds:
    sys.exit(f'Chua thay clip {ten}.mp4 trong {XUAT}: CapCut da xuat chua?')
x = max(ds, key=os.path.getmtime)          # xuat lai lan 2 thi CapCut them (1), (2)
if os.path.getmtime(x) < os.path.getmtime(f'{DU_AN}/{ten}/draft_content.json') - 120:
    print('CANH BAO: du an duoc sua SAU khi xuat, co the can xuat lai')
goc = f'{dich}/{mau.replace(" ", "")}'; n = 1; ra = goc
while os.path.exists(ra + '-TikTok.mp4'):  # khong ghi de ban cu
    n += 1; ra = f'{goc}-v{n}'
os.makedirs(dich, exist_ok=True)
shutil.copy(x, ra + '-TikTok.mp4')
subprocess.check_call([cong_cu('ffmpeg'), '-nostdin', '-v', 'error', '-y', '-i', x, '-i', nhac, '-filter_complex',
                       '[0:a][1:a]amix=inputs=2:duration=first:normalize=0,alimiter=limit=0.95[a]', '-map', '0:v', '-map', '[a]',
                       '-c:v', 'copy', '-tag:v', 'hvc1', '-c:a', 'aac', '-b:a', '192k', ra + '-Shopee.mp4'])
for k in ('TikTok', 'Shopee'):
    print(f'{ra}-{k}.mp4  {os.path.getsize(f"{ra}-{k}.mp4") / 1e6:.1f} MB')
print(f'Nguon {x}, dai {thoi_luong(x):.1f}s')
