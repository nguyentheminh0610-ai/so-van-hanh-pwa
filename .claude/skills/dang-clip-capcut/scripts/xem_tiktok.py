# Doc du lieu cong khai cua 1 video TikTok: ten bai nhac (de tim trong Yeu thich) va kiem bai shop vua dang.
# Dung: python xem_tiktok.py <link video TikTok>
import re, subprocess, sys
import chung  # noqa: F401  (dat UTF-8 cho man hinh)
h = subprocess.run(['curl', '-sL', '-A', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/143.0 Safari/537.36', sys.argv[1]],
                   capture_output=True).stdout.decode('utf-8', 'ignore')
i = h.find('"music":{"id"')
if i < 0:
    sys.exit('Khong doc duoc (link sai, video bi xoa/rieng tu, hoac TikTok chan) - thu lai 1 lan roi mo bang Chrome')


def lay(k, s):
    m = re.search(f'"{k}":("[^"]*"|\\[[^\\]]*\\]|[^,}}]*)', s)
    return m.group(1).strip('"') if m else '?'


s = h[i:i + 8000]
print('Nhac :', lay('title', s), '| tac gia', lay('authorName', s), '| dai', lay('duration', s), 's | ID', lay('id', s), '| isCopyrighted', lay('isCopyrighted', s))
print('Bai  :', lay('desc', h)[:100])
print('Cong khai:', 'co' if lay('privateItem', h) == 'false' else 'KHONG/khong ro', '| Co gan san pham:', 'co' if lay('isECVideo', h) == '1' and '33' in lay('AnchorTypes', h) else 'KHONG THAY')
