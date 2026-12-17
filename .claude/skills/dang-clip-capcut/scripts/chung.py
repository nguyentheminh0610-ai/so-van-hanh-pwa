# Dung chung cho cac script clip: duong dan CapCut tren PC va ffmpeg
import glob, os, sys
for _s in (sys.stdout, sys.stderr):
    _s.reconfigure(encoding='utf-8')
CAPCUT = os.path.join(os.environ['LOCALAPPDATA'], 'CapCut').replace('\\', '/')
DU_AN = CAPCUT + '/User Data/Projects/com.lveditor.draft'
GOC = CAPCUT + '/User Data/Cloud files'      # video goc a tai tu dam may CapCut ve
XUAT = CAPCUT + '/Videos'                    # noi CapCut xuat clip
MAU = 'C:/sokho/clip-mau'                    # ban mau dong bang, KHONG nam trong git (co ma thiet bi)


def cong_cu(ten):
    ds = sorted(glob.glob(f'{CAPCUT}/Apps/*/{ten}.exe'), key=os.path.getmtime)
    if not ds:
        sys.exit(f'Khong thay {ten}.exe trong {CAPCUT}/Apps')
    return ds[-1].replace('\\', '/')


def thoi_luong(path):
    import subprocess
    return float(subprocess.check_output([cong_cu('ffprobe'), '-v', 'error', '-show_entries', 'format=duration',
                                          '-of', 'csv=p=0', path], text=True).strip())
