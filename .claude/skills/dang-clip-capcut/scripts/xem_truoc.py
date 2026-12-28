# Ban XEM TRUOC cua 1 du an CapCut (doc thang draft_content.json): cat canh + khung hinh + chu + woosh, 720x1280.
# KHONG phai ban xuat, KHONG BAO GIO tai file nay len san: hinh da nen lai, mau chi gan dung (video goc HDR),
# chu khong co hieu ung chay vao. Dung de tu soat canh/chu va gui chu shop xem truoc khi xuat trong CapCut.
# Da so voi ban CapCut xuat that cua hh-shin-03 (29/12/2026): khung hinh, vi tri va co chu khop.
# Dung: python xem_truoc.py <ten du an> <file ra .mp4> [bo ma hoa; mac dinh thu h264_nvenc, qsv, amf, mf]
import atexit, json, os, re, shutil, subprocess, sys, tempfile
from PIL import Image, ImageDraw, ImageFilter, ImageFont
from chung import DU_AN, cong_cu
FF = cong_cu('ffmpeg')
W, H, FPS = 720, 1280, 30
EM = 6.35 / 1.5            # px cua 1 em tren khung 720 cho moi don vi co chu (do tu ban xuat Shin 03)
PITCH, ASC, DESC = 1.05, 0.728, 0.21
MAU = 'colorspace=iall=bt2020:itrc=bt2020-10:all=bt709:format=yuv420p'
ten, ra = sys.argv[1:3]
d = json.load(open(f'{DU_AN}/{ten}/draft_content.json', encoding='utf-8'))
vat = {v['id']: v for v in d['materials']['videos']}
chu = {t['id']: t for t in d['materials']['texts']}
am = {a['id']: a for a in d['materials']['audios']}
dai = d['duration'] / 1e6
for _m in d['materials']['videos'] + d['materials']['audios']:      # CapCut chep file vao du an thi ghi duong dan dang placeholder
    _m['path'] = re.sub(r'^##_draftpath_placeholder_[^#]*_##', f'{DU_AN}/{ten}', _m['path'])
t = tempfile.mkdtemp(); atexit.register(shutil.rmtree, t, True)
vao, loc, n = [], [], 0
for s in next(x for x in d['tracks'] if x['type'] == 'video')['segments']:
    sr, c = s['source_timerange'], s['clip']
    sc, tx, ty = c['scale']['x'], c['transform']['x'], c['transform']['y']
    sw, sh = round(W * sc / 2) * 2, round(H * sc / 2) * 2
    ox = min(max(0, round(sw / 2 - (W / 2 + tx * W / 2))), sw - W); oy = min(max(0, round(sh / 2 - (H / 2 - ty * H / 2))), sh - H)
    vao += ['-ss', f'{sr["start"] / 1e6:.4f}', '-t', f'{sr["duration"] / 1e6:.4f}', '-i', vat[s['material_id']]['path']]
    loc.append(f'[{n}:v]fps={FPS},scale={sw}:{sh},crop={W}:{H}:{ox}:{oy},{MAU},setsar=1,setpts=PTS-STARTPTS[v{n}]'); n += 1
nv = n
loc.append(''.join(f'[v{i}]' for i in range(nv)) + f'concat=n={nv}:v=1:a=0[nen0]')
k = 0
for tr in d['tracks']:
    if tr['type'] != 'text':
        continue
    for s in tr['segments']:
        m = chu[s['material_id']]; c = json.loads(m['content']); st = c['styles'][0]
        em = EM * st['size'] * s['clip']['scale']['x']; font = ImageFont.truetype(st['font']['path'], round(em))
        mau = tuple(round(x * 255) for x in st['fill']['content']['solid']['color'])
        dong = [x.strip() for x in c['text'].split('\n')]
        cx = W / 2 + s['clip']['transform']['x'] * W / 2; cy = H / 2 - s['clip']['transform']['y'] * H / 2
        y0 = cy - (PITCH * em * (len(dong) - 1) + (ASC + DESC) * em) / 2 + ASC * em
        a = Image.new('RGBA', (W, H), (0, 0, 0, 0))
        if st.get('strokes'):
            v = ImageDraw.Draw(a)
            for i, x in enumerate(dong):
                v.text((cx, y0 + i * PITCH * em), x, font=font, fill=mau + (255,), anchor='ms', stroke_width=max(2, round(em * 0.045)), stroke_fill=(0, 0, 0, 255))
        else:
            b = Image.new('RGBA', (W, H), (0, 0, 0, 0)); v = ImageDraw.Draw(b)
            for i, x in enumerate(dong):
                v.text((cx, y0 + i * PITCH * em), x, font=font, fill=(0, 0, 0, 230), anchor='ms', stroke_width=3, stroke_fill=(0, 0, 0, 230))
            a = b.filter(ImageFilter.GaussianBlur(5)); v = ImageDraw.Draw(a)
            for i, x in enumerate(dong):
                v.text((cx, y0 + i * PITCH * em), x, font=font, fill=mau + (255,), anchor='ms')
        p = f'{t}/chu{k}.png'; a.save(p)
        vao += ['-i', p]
        tu = s['target_timerange']['start'] / 1e6; den = tu + s['target_timerange']['duration'] / 1e6
        loc.append(f"[nen{k}][{n}:v]overlay=0:0:enable='between(t,{tu:.3f},{den:.3f})'[nen{k + 1}]"); n += 1; k += 1
ds_am = []
for tr in d['tracks']:
    if tr['type'] != 'audio':
        continue
    for s in tr['segments']:
        vao += ['-i', am[s['material_id']]['path']]
        tu = round(s['target_timerange']['start'] / 1e3)
        loc.append(f'[{n}:a]atrim=0:{s["target_timerange"]["duration"] / 1e6:.3f},adelay={tu}|{tu},apad=whole_dur={dai:.3f}[a{n}]'); ds_am.append(f'[a{n}]'); n += 1
if len(ds_am) > 1:
    loc.append(''.join(ds_am) + f'amix=inputs={len(ds_am)}:normalize=0[am]'); ra_am = '[am]'
else:
    ra_am = ds_am[0] if ds_am else None
lenh = [FF, '-nostdin', '-v', 'error', '-y', *vao, '-filter_complex', ';'.join(loc), '-map', f'[nen{k}]']
if ra_am:
    lenh += ['-map', ra_am, '-c:a', 'aac', '-b:a', '128k']
for ma in (sys.argv[3:4] or ['h264_nvenc', 'h264_qsv', 'h264_amf', 'h264_mf']):
    r = subprocess.run(lenh + ['-c:v', ma, '-b:v', '5M', '-pix_fmt', 'yuv420p', '-t', f'{dai:.3f}', '-movflags', '+faststart', ra], capture_output=True, text=True)
    if r.returncode == 0 and os.path.getsize(ra) > 100000:
        print(f'OK {ra} ({ma}, {os.path.getsize(ra) / 1e6:.1f} MB, {dai:.1f}s)'); break
    print(f'-- {ma} khong duoc: {r.stderr.strip()[-300:]}')
else:
    sys.exit('Khong ma hoa duoc')
