# Tao du an CapCut MOI tu ban mau dong bang (clip Shin 03 chu shop da sua va duyet 17/12/2026):
# giu chu, woosh, hieu ung, do dai tung canh, toc do 1.0; chi doi video goc, moc giay va chu.
#
# Dung:   python dung_clip.py <ten du an moi> "<ten mau>" <file@giay> x7 [--thay "chu cu=chu moi"]... [--co "chu=co chu"]... [--y "chu=vi tri doc"]...
#         Ten mau 2 dong (combo) viet "Shin 02\n+ Shin 03"; --co / --y tim dong chu theo 1 doan chu SAU khi da thay.
# Vi du:  python dung_clip.py hh-shin-04 "Shin 04" IMG_7709.MOV@9.33 IMG_7710.MOV@18.6 ... (du 7 canh, moi canh 1 file tuy y)
# Dong bang mau moi: python dung_clip.py --tao-mau <ten du an trong CapCut> [ten ban mau=mac-dinh]
import json, os, re, shutil, subprocess, sys, time, uuid
from chung import DU_AN, GOC, MAU, cong_cu

CANH = ['toan than, quan gio thang thay ca 2 ong', 'gap quan', 'keo cap chun', 'tay trong tui', 'can chat long', 'gap quan', 'lat 2 mat']
doc = lambda p: json.load(open(p, encoding='utf-8'))


def ghi(p, o):
    with open(p, 'w', encoding='utf-8') as f:
        f.write(o if isinstance(o, str) else json.dumps(o, ensure_ascii=False, separators=(',', ':')))


def tao_mau(ten, ten_mau):
    dst = f'{MAU}/{ten_mau}'
    if os.path.exists(dst):
        sys.exit(f'Ban mau da co: {dst}. Dat ten khac, khong ghi de.')
    shutil.copytree(f'{DU_AN}/{ten}', dst, ignore=shutil.ignore_patterns('*.MOV', '*.mov', 'patch', 'draft.extra', '*.bak', '.locked', 'draft_cover.jpg'))
    for a in doc(dst + '/draft_content.json')['materials']['audios']:      # woosh: giu 1 ban trong thu muc mau
        if os.path.exists(a['path']):
            shutil.copy(a['path'], f'{dst}/audio/' + os.path.basename(a['path']))
    print('OK ban mau', dst)


def kich_thuoc(src):
    r = subprocess.check_output([cong_cu('ffprobe'), '-v', 'error', '-select_streams', 'v:0', '-show_entries',
                                 'stream=width,height,duration', '-of', 'csv=p=0', src], text=True).strip().split(',')
    return {int(r[0]), int(r[1])}, int(float(r[2]) * 1e6)


def doi_chu(d, cu, moi):
    n = 0
    for t in d['materials']['texts']:
        c = json.loads(t['content'])
        if cu in c['text']:
            dai = len(c['text']); c['text'] = c['text'].replace(cu, moi)
            for st in c['styles']:
                if st['range'][1] == dai:
                    st['range'][1] = len(c['text'])
            t['content'] = json.dumps(c, ensure_ascii=False, separators=(',', ':')); n += 1
    if n != 1:
        sys.exit(f'Chu "{cu}" xuat hien {n} lan trong mau, can dung 1')


def chinh_chu(d, chu, co=None, y=None):
    # Doi co chu / vi tri doc cua 1 dong chu (tim theo 1 doan chu sau khi da thay). Dung khi ten dai hoac 2 dong (combo):
    # chu rong qua 82% khung thi CapCut tu xuong dong, 2 dong ma giu y cu thi de len dong chu nho phia tren.
    ds = [t for t in d['materials']['texts'] if chu in json.loads(t['content'])['text']]
    if len(ds) != 1:
        sys.exit(f'Chu "{chu}" khop {len(ds)} dong chu, can dung 1')
    t = ds[0]
    if co is not None:
        c = json.loads(t['content'])
        for st in c['styles']:
            st['size'] = co
        t['content'] = json.dumps(c, ensure_ascii=False, separators=(',', ':')); t['font_size'] = float(co)
    if y is not None:
        for tr in d['tracks']:
            for s in tr['segments']:
                if s['material_id'] == t['id']:
                    s['clip']['transform']['y'] = y


def dung(ten, ten_mau, canh, thay, mau, co=(), vi_tri=()):
    src, dst = f'{MAU}/{mau}', f'{DU_AN}/{ten}'
    if not os.path.isdir(src):
        sys.exit(f'Chua co ban mau {src}. Tao bang: python dung_clip.py --tao-mau hh-shin-03')
    if os.path.exists(dst):
        sys.exit(f'Da co du an {ten}, dung lai (khong ghi de ban chu shop dang sua). Dat ten khac.')
    d = doc(src + '/draft_content.json')
    doan = next(t for t in d['tracks'] if t['type'] == 'video')['segments']
    if len(canh) != len(doan):
        sys.exit(f'Can {len(doan)} canh: ' + '; '.join(f'{i+1} {c}' for i, c in enumerate(CANH)))
    vat = {v['id']: v for v in d['materials']['videos']}; dai = {}
    for i, (s, c) in enumerate(zip(doan, canh)):           # kiem het truoc khi ghi bat cu gi
        f, giay = c.rsplit('@', 1); p = f'{GOC}/{f}'
        if not os.path.exists(p):
            sys.exit(f'Khong thay {p}')
        if f not in dai:
            kt, dai[f] = kich_thuoc(p)
            if kt != {2160, 3840}:
                sys.exit(f'{f} co kich thuoc {kt}, mau can 2160x3840')
        st = s['source_timerange']; st['start'] = round(float(giay) * 1e6)
        if st['start'] + st['duration'] > dai[f]:
            sys.exit(f'Canh {i+1}: {c} dai {st["duration"]/1e6:.2f}s, vuot qua cuoi file ({dai[f]/1e6:.1f}s)')
        vat[s['material_id']].update(path=p.replace('/', '\\'), material_name=f, duration=dai[f], unique_id='', has_audio=True)
    cu = next(t for t in (json.loads(x['content'])['text'] for x in d['materials']['texts']) if re.fullmatch(r'Shin \d+', t))
    doi_chu(d, cu, ten_mau.replace('\\n', '\n'))
    for x in thay:
        doi_chu(d, *[y.replace('\\n', '\n') for y in x.split('=', 1)])
    for x in co:
        k, v = x.rsplit('=', 1); chinh_chu(d, k.replace('\\n', '\n'), co=float(v))
    for x in vi_tri:
        k, v = x.rsplit('=', 1); chinh_chu(d, k.replace('\\n', '\n'), y=float(v))
    old, new, us = d['id'], str(uuid.uuid4()).upper(), int(time.time() * 1e6)
    d.update(id=new, create_time=us, update_time=us, cover=None)
    for a in d['materials']['audios']:
        a['path'] = f'{dst}/audio/' + os.path.basename(a['path'])
    shutil.copytree(src, dst)
    for a in d['materials']['audios']:
        assert os.path.exists(a['path']), a['path']
    os.rename(f'{dst}/Timelines/{old}', f'{dst}/Timelines/{new}')
    for b in (dst, f'{dst}/Timelines/{new}'):
        for f in ('draft_content.json', 'template-2.tmp'):
            ghi(f'{b}/{f}', d)
    p = doc(dst + '/Timelines/project.json')
    p.update(id=str(uuid.uuid4()).upper(), main_timeline_id=new, create_time=us, update_time=us)
    for t in p['timelines']:
        t.update(id=new, create_time=us, update_time=us)
    ghi(dst + '/Timelines/project.json', p)
    if os.path.exists(dst + '/timeline_layout.json'):
        ghi(dst + '/timeline_layout.json', open(dst + '/timeline_layout.json', encoding='utf-8').read().replace(old, new))
    m = doc(dst + '/draft_meta_info.json')
    m.update(draft_id=str(uuid.uuid4()).upper(), draft_name=ten, draft_fold_path=dst, tm_draft_create=us, tm_draft_modified=us)
    mau_v = next(x for g in m['draft_materials'] for x in g['value'] if x['metetype'] == 'video')
    for g in m['draft_materials']:
        g['value'] = [dict(mau_v, id=str(uuid.uuid4()).upper(), extra_info=f, file_Path=f'{GOC}/{f}', duration=t)
                      for f, t in dai.items()] if g['type'] == 0 else []
    ghi(dst + '/draft_meta_info.json', m)
    print(f'OK {dst}\n   dai {d["duration"]/1e6:.1f}s, file goc: {", ".join(dai)}')


a = sys.argv[1:]
if a[:1] == ['--tao-mau']:
    tao_mau(a[1], a[2] if len(a) > 2 else 'mac-dinh')
else:
    thay, co, vi_tri, mau = [], [], [], 'mac-dinh'
    while len(a) > 1 and a[-2] in ('--thay', '--mau', '--co', '--y'):
        v, k = a.pop(), a.pop()
        if k == '--thay': thay.insert(0, v)
        elif k == '--co': co.insert(0, v)
        elif k == '--y': vi_tri.insert(0, v)
        else: mau = v
    if len(a) < 3:
        sys.exit('Thieu tham so, xem cach dung o dau file')
    dung(a[0], a[1], a[2:], thay, mau, co, vi_tri)
