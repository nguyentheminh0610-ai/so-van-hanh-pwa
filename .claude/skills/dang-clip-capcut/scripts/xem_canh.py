# Ghep cac khung hinh cua video goc thanh 1 anh co ghi giay, de chon canh.
# Dung: python xem_canh.py <anh ra .jpg> <file trong Cloud files> [cach nhau may giay=2] [tu giay] [den giay]
import math, subprocess, sys
from chung import GOC, cong_cu, thoi_luong
ra, f = sys.argv[1:3]
buoc = float(sys.argv[3]) if len(sys.argv) > 3 else 2.0
src = f if '/' in f or '\\' in f else f'{GOC}/{f}'
dai = thoi_luong(src)
tu = float(sys.argv[4]) if len(sys.argv) > 4 else 0.0
den = min(float(sys.argv[5]) if len(sys.argv) > 5 else dai, dai)
n = max(1, math.ceil((den - tu) / buoc)); cot = min(8, n); hang = math.ceil(n / cot)
chu = ("drawtext=fontfile='C\\:/Windows/Fonts/arialbd.ttf':text='%{pts\\:flt\\:" + str(tu) + "}':"
       "x=6:y=6:fontsize=26:fontcolor=yellow:box=1:boxcolor=black@0.7")
subprocess.check_call([cong_cu('ffmpeg'), '-nostdin', '-v', 'error', '-y', '-ss', str(tu), '-t', str(den - tu), '-i', src,
                       '-vf', f'fps=1/{buoc}:start_time=0:round=down,scale=240:-2,{chu},tile={cot}x{hang}', '-frames:v', '1', '-q:v', '3', ra])
print(f'OK {ra} | {f} dai {dai:.1f}s | {n} khung, cach {buoc}s')
