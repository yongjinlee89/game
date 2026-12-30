# 위성 합성 사진(ESA WorldCover Sentinel-2 RGBNIR 2021)의 작은 판 → 게임 땅의 바탕색 그림
# python -I sky/tools/map/photo.py [s2 조각 폴더] [dem.f32] [내보낼 폴더]
import sys, os, zlib, math, numpy as np
from PIL import Image
SRC, DEM, OUT = sys.argv[1:4]
W, H, TX, TY, N = 2752, 2672, 433*256, 196*256, 512*256
S = 4096; SH = round(S*H/W)
LA0, LA1, LO0, LO1, T = 32, 39, 124, 131, 750
mos = np.zeros(((LA1 - LA0)*T, (LO1 - LO0)*T, 3), np.uint16)
for f in sorted(os.listdir(SRC)):
    la, lo = map(int, f[:-2].split('_'))
    a = np.frombuffer(zlib.decompress(open(os.path.join(SRC, f), 'rb').read()), '<u2').reshape(1024, 1024, 4)
    a = np.cumsum(a, axis=1, dtype=np.uint16)[:T, :T, :3]   # 옆 점과의 차이로 적힌 값을 푼다
    mos[(LA1 - 1 - la)*T:(LA1 - la)*T, (lo - LO0)*T:(lo - LO0 + 1)*T] = a
print('범위', [np.percentile(mos[..., i][mos[..., i] > 0], [1, 25, 50, 75, 99]).astype(int).tolist() for i in range(3)])
ys = (np.arange(SH) + .5)/SH*H; xs = (np.arange(S) + .5)/S*W
lat = np.degrees(np.arctan(np.sinh(math.pi*(1 - 2*(ys + TY)/N)))); lon = (xs + TX)/N*360 - 180
v = (LA1 - lat)*T - .5; u = (lon - LO0)*T - .5
def samp(M, v, u):
    v = np.clip(v, 0, M.shape[0] - 1.001); u = np.clip(u, 0, M.shape[1] - 1.001); y = v.astype(int); x = u.astype(int); fy = (v - y)[:, None, None]; fx = (u - x)[None, :, None]
    M = M.astype(np.float32); A = M[y][:, x]*(1 - fx) + M[y][:, x + 1]*fx; B = M[y + 1][:, x]*(1 - fx) + M[y + 1][:, x + 1]*fx; return A*(1 - fy) + B*fy
C = samp(mos, v, u)/10000.
ok = C.min(axis=2) > .0005
# 사진에 이미 들어 있는 산 그늘을 덜어 낸다: 게임의 해가 따로 비추기 때문
d = np.fromfile(DEM, '<f4').reshape(-1, 2816)[:H, :W]
d = np.maximum(d, 0); gx = np.gradient(d, axis=1)/247; gy = np.gradient(d, axis=0)/247
az, el = math.radians(155), math.radians(48); sx, sy, sz = math.sin(az)*math.cos(el), -math.cos(az)*math.cos(el), math.sin(el)
sh = (-gx*sx - gy*sy + sz)/np.sqrt(1 + gx*gx + gy*gy)/sz
sh = np.asarray(Image.fromarray(sh.astype(np.float32)).resize((S, SH), Image.BICUBIC))
L = C.mean(axis=2); m = ok & (np.abs(sh - 1) > .06) & (L < .07) & (L > .012)
k = np.polyfit(sh[m], L[m], 1); print('그늘 기울기', k, m.sum())
r = np.clip((k[0] + k[1])/(k[0]*sh + k[1]), .7, 1.6); C = C*(1 + (r - 1)*.8)[..., None]
ok[lat < 32.0] = False; ok[:, lon > 130.995] = False
C[~ok] = 0
np.save(os.path.join(OUT, 's2.npy'), C.astype(np.float16))
o = np.clip(C*3.2, 0, 1); o = np.where(o <= .0031308, o*12.92, 1.055*np.power(np.maximum(o, 1e-6), 1/2.4) - .055)
I = Image.fromarray((o*255 + .5).astype(np.uint8)); I.save(os.path.join(OUT, 'photo.png'))
for q in (70, 80, 88): I.save(os.path.join(OUT, f'photo{q}.jpg'), quality=q, optimize=True, progressive=True); print(q, os.path.getsize(os.path.join(OUT, f'photo{q}.jpg'))/1e6)
I.resize((1024, round(1024*SH/S)), Image.LANCZOS).save(os.path.join(OUT, 'view.png'))
def cut(la, lo, n): x = (( lo + 180)/360*N - TX)/W*S; a = math.radians(la); y = ((1 - math.log(math.tan(a) + 1/math.cos(a))/math.pi)/2*N - TY)/H*SH; I.crop((int(x - 128), int(y - 96), int(x + 128), int(y + 96))).resize((768, 576), Image.LANCZOS).save(os.path.join(OUT, n))
for a in ((37.53, 127.0, 'c_seoul.png'), (35.8, 126.85, 'c_field.png'), (35.16, 129.05, 'c_busan.png'), (37.7, 128.6, 'c_mount.png')): cut(*a)
