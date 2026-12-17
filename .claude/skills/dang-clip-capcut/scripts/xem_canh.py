# Ghep cac khung hinh cua video goc thanh 1 anh co ghi giay, de chon canh.
# Dung: python xem_canh.py <anh ra .jpg> <file trong Cloud files, hoac duong dan> [cach nhau may giay=2] [tu giay] [den giay]
import glob, math, os, subprocess, sys, tempfile
from PIL import Image, ImageDraw, ImageFont
from chung import GOC, cong_cu, thoi_luong
ra, f = sys.argv[1:3]
buoc = float(sys.argv[3]) if len(sys.argv) > 3 else 2.0
src = f if '/' in f or '\\' in f else f'{GOC}/{f}'
dai = thoi_luong(src)
tu = float(sys.argv[4]) if len(sys.argv) > 4 else 0.0
den = min(float(sys.argv[5]) if len(sys.argv) > 5 else dai, dai)
moc = []
while tu + len(moc) * buoc < den - 0.05:
    moc.append(tu + len(moc) * buoc)
with tempfile.TemporaryDirectory() as t:
    anh = []
    for i, s in enumerate(moc):          # tua tung moc: so giay ghi tren anh dung bang so giay dua vao dung_clip.py
        p = f'{t}/{i}.jpg'
        subprocess.check_call([cong_cu('ffmpeg'), '-nostdin', '-v', 'error', '-y', '-ss', f'{s:.3f}', '-i', src, '-frames:v', '1', '-vf', 'scale=240:-2', p])
        if os.path.exists(p): anh.append((s, Image.open(p).convert('RGB')))
w, h = anh[0][1].size; cot = min(8, len(anh)); font = ImageFont.truetype('C:/Windows/Fonts/arialbd.ttf', 28)
to = Image.new('RGB', (cot * (w + 4), math.ceil(len(anh) / cot) * (h + 4)))
for i, (s, a) in enumerate(anh):
    v = ImageDraw.Draw(a); chu = f'{s:.1f}'; b = v.textbbox((6, 4), chu, font=font)
    v.rectangle((b[0] - 4, b[1] - 3, b[2] + 4, b[3] + 3), fill='black'); v.text((6, 4), chu, font=font, fill='yellow')
    to.paste(a, ((i % cot) * (w + 4), (i // cot) * (h + 4)))
to.save(ra, quality=88)
print(f'OK {ra} | {os.path.basename(src)} dai {dai:.1f}s | {len(anh)} khung, cach {buoc}s')
