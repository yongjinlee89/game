# 사진 질감(Poly Haven, ambientCG: 모두 CC0) → 게임용 그림 묶음
# python -I sky/tools/map/tex.py [Poly Haven 폴더] [외벽 폴더] [바탕색 photo.png] [내보낼 폴더]
# 끝에 ground, leaf, photo 가운데 하나를 적으면 그것만 만든다
#   ground.webp  색 7x4 칸, detail.webp  칸마다 셋(가로 기울기, 세로 기울기, 유리나 밝기), leaf.webp  나뭇잎 송이 둘(투명)
import sys, os, json, math, numpy as np
from PIL import Image, ImageFilter, ImageDraw
PH, FA, PHOTO, OUT = sys.argv[1:5]; DO = (sys.argv[5:] or ['ground,leaf,photo'])[0].split(','); Z = 512; COLS = 7
lin = lambda a: np.where(a <= .04045, a/12.92, ((a + .055)/1.055)**2.4)
def srgb(a): a = np.clip(a, 0, 1); return np.where(a <= .0031308, a*12.92, 1.055*np.maximum(a, 1e-7)**(1/2.4) - .055)
def load(p, m='RGB'): return np.asarray(Image.open(p).convert(m).resize((Z, Z), Image.LANCZOS)).astype(np.float32)/255
def wblur(a, r):  # 둘레가 이어지는 흐림
    f = np.fft.fftfreq(Z)[:, None]**2 + np.fft.fftfreq(Z)[None, :]**2; k = np.exp(-2*(math.pi*r)**2*f)
    if a.ndim == 2: return np.real(np.fft.ifft2(np.fft.fft2(a)*k))
    return np.stack([wblur(a[..., i], r) for i in range(a.shape[2])], 2)
if 'ground' in DO:
    L = []; name = []; mean = []
    def add(n, c, nx, ny, b): name.append(n); mean.append([round(float(x), 4) for x in c.reshape(-1, 3).mean(0)]); L.append((c, nx, ny, b))
    # 땅과 벽: 큰 얼룩은 눌러서 되풀이가 눈에 띄지 않게 한다
    for n, k in [('aerial_beach_01', .6), ('aerial_beach_02', .5), ('coast_land_rocks_01', .5), ('aerial_grass_rock', .6), ('rocky_terrain_02', .6), ('leafy_grass', .6), ('forrest_ground_01', .6), ('dirt_aerial_02', .6), ('aerial_rocks_02', .3), ('marble_cliff_05', .4), ('snow_field_aerial', .6), ('aerial_asphalt_01', .6), ('concrete_pavement_02', .7), ('damaged_concrete_floor', .6), ('concrete_wall_008', .5), ('brick_wall_006', .5), ('granite_tile_04', .6), ('corrugated_iron_02', .6), ('clay_roof_tiles_02', .4), ('bitumen', .4)]:
        c = lin(load(f'{PH}/{n}_d.jpg')); m = c.reshape(-1, 3).mean(0); lo = np.maximum(wblur(c, 40), .004); c = c*(1 + (m/lo - 1)*k); g = load(f'{PH}/{n}_n.jpg'); lum = c.mean(2)
        add(n, np.clip(c, 0, 1), g[..., 0], g[..., 1], np.clip(.5 + (lum/lum.mean() - 1)*.5, 0, 1))
    for n, inv in [('Facade006', 0), ('Facade018A', 0), ('Facade019A', 0), ('Facade021A', 1), ('Facade023A', 1)]:
        c = lin(load(f'{FA}/{n}_1K-JPG_Color.jpg')); g = load(f'{FA}/{n}_1K-JPG_NormalGL.jpg'); m = load(f'{FA}/{n}_1K-JPG_Metalness.jpg', 'L')
        try: c = c*(.35 + .65*load(f'{FA}/{n}_1K-JPG_AmbientOcclusion.jpg', 'L'))[..., None]
        except FileNotFoundError: pass
        add(n, c, g[..., 0], g[..., 1], 1 - m if inv else m)
    # 위에서 내려다본 숲: 둥근 나무 머리를 빽빽이 심고 잎 사진의 잔결을 입힌다
    R = np.random.default_rng(7); pts = []; tries = 0
    while tries < 26000:
        tries += 1; x, y = R.random(2)*Z; r = 9 + 13*R.random()**1.5; ok = True
        for (a, b, s, *_) in pts:
            dx = abs(a - x); dy = abs(b - y); dx = min(dx, Z - dx); dy = min(dy, Z - dy)
            if dx*dx + dy*dy < ((r + s)*.62)**2: ok = False; break
        if ok: pts.append((x, y, r, R.random(), R.random(), R.random()*6.28, R.random()*6.28))
    yy, xx = np.mgrid[0:Z, 0:Z].astype(np.float32); leaf = lin(load(f'{PH}/leafy_grass_d.jpg')).mean(2); leaf = leaf/np.maximum(wblur(leaf, 9), .01); lump = wblur(R.standard_normal((Z, Z)), 2.6); lump /= lump.std(); fine = wblur(R.standard_normal((Z, Z)), 1.1); fine /= fine.std()
    Hh = np.full((Z, Z), -6., np.float32); C = np.zeros((Z, Z, 3), np.float32) + [.02, .026, .012]
    for (x, y, r, q, w, p1, p2) in pts:
        dx = (xx - x + Z/2) % Z - Z/2; dy = (yy - y + Z/2) % Z - Z/2; d = np.hypot(dx, dy); an = np.arctan2(dy, dx); rr = r*(1 + .13*np.sin(an*3 + p1) + .1*np.sin(an*5 + p2)); t = np.clip(1 - (d/rr)**2, 0, 1); h = np.sqrt(t)*r*.95 + q*5 + lump*1.5*np.sqrt(t) + fine*.7
        m = (t > 0) & (h > Hh); Hh[m] = h[m]; col = np.array([.052 + .03*w, .082 + .026*q, .026 + .012*w])*(.72 + .56*q); C[m] = col
    ao = np.clip(1 + (Hh - wblur(Hh, 7))*.075, .16, 1.5)*np.clip(1 + (Hh - wblur(Hh, 2.2))*.09, .5, 1.4); C = C*(ao*np.clip(leaf, .5, 1.7))[..., None]
    gx = (np.roll(Hh, -1, 1) - np.roll(Hh, 1, 1))*.5; gy = (np.roll(Hh, -1, 0) - np.roll(Hh, 1, 0))*.5; nz = 1/np.sqrt(1 + (gx*gx + gy*gy)*.5); add('canopy', np.clip(C, 0, 1), .5 - gx*.707*nz*.5, .5 + gy*.707*nz*.5, np.clip((Hh + 4)/26, 0, 1))
    # 기와와 잔디 사이: 논에 선 벼. 줄지어 심은 잎
    rows = .5 + .5*np.cos(xx/Z*2*math.pi*32); jit = wblur(R.standard_normal((Z, Z)), 1.6); jit /= jit.std(); h = np.clip(rows + jit*.28, 0, 1.4); C = np.array([.07, .115, .03])[None, None]*(.25 + .95*h)[..., None]*np.clip(leaf, .55, 1.6)[..., None]; gx = (np.roll(h, -1, 1) - np.roll(h, 1, 1))*1.6; gy = (np.roll(h, -1, 0) - np.roll(h, 1, 0))*1.6; nz = 1/np.sqrt(1 + gx*gx + gy*gy); add('crop', C, .5 - gx*nz*.5, .5 + gy*nz*.5, h/1.4)
    n = len(L); rows_ = (n + COLS - 1)//COLS; print(n, '칸', rows_, '줄'); A = np.zeros((rows_*Z, COLS*Z, 3), np.uint8); B = np.full((rows_*Z, COLS*Z*3), 128, np.uint8)
    for i, (c, nx, ny, b) in enumerate(L):
        x, y = i % COLS*Z, i//COLS*Z; A[y:y + Z, x:x + Z] = srgb(c)*255 + .5
        for j, q in enumerate((nx, ny, b)): B[y:y + Z, x*3 + j*Z:x*3 + j*Z + Z] = np.clip(q, 0, 1)*255 + .5
    Image.fromarray(A).save(f'{OUT}/ground.webp', quality=80, method=4); Image.fromarray(B[:, :]).save(f'{OUT}/detail.webp', quality=62, method=4)
    json.dump({'n':n, 'cols':COLS, 'z':Z, 'name':name, 'mean':mean}, open(f'{OUT}/ground.json', 'w')); Image.fromarray(A).resize((COLS*220, rows_*220), Image.LANCZOS).save(f'{OUT}/_ground.png')
if 'leaf' in DO:
    # 나뭇잎 송이: 잎 사진을 오려 겹겹이 붙인다. 안쪽과 아래쪽은 어둡게
    def cut(im, al, cx, cy, a, b, rot): s = 1024/800; a *= s; b *= s; r = int(a*1.15); I = Image.new('L', im.size, 0); D = ImageDraw.Draw(I); P = [((cx*s + math.cos(t)*a*math.cos(rot) - math.sin(t)*b*math.sin(rot)), (cy*s + math.cos(t)*a*math.sin(rot) + math.sin(t)*b*math.cos(rot))) for t in np.linspace(0, 6.283, 40)]; D.polygon(P, fill=255); q = im.copy(); q.putalpha(Image.fromarray(np.minimum(np.asarray(I), np.asarray(al)))); return q.crop((int(cx*s - r), int(cy*s - r), int(cx*s + r), int(cy*s + r))).rotate(math.degrees(rot), Image.BICUBIC)
    im = Image.open(f'{PH}/tree_small_02_diff.jpg').convert('RGB'); al = Image.open(f'{PH}/tree_small_02_alpha.jpg').convert('L')
    lv = [cut(im, al, *q) for q in [(110, 290, 58, 34, -.22), (262, 366, 62, 33, .06), (272, 463, 60, 36, -.1), (490, 156, 52, 28, .45), (500, 262, 48, 28, .35), (628, 183, 58, 34, -.75), (625, 315, 60, 30, -.12), (620, 417, 48, 26, -.12), (500, 376, 50, 30, .02), (110, 510, 72, 32, -.3)]]
    def tidy(I): a = np.asarray(I).copy(); w = np.asarray(Image.fromarray(a[..., 3]).filter(ImageFilter.GaussianBlur(7))); a[..., 3] = np.where(w > 22, a[..., 3], 0); return Image.fromarray(a)
    fi = Image.open(f'{PH}/fir_tree_01_diff.jpg').convert('RGB'); fa = Image.open(f'{PH}/fir_tree_01_alpha.jpg').convert('L'); fq = fi.copy(); fq.putalpha(fa); s = 1024/800; tw = [tidy(fq.crop(tuple(int(v*s) for v in b))) for b in [(162, 32, 345, 251), (520, 32, 755, 298), (245, 318, 515, 622), (505, 360, 765, 666)]]
    def shade(I, k, t): a = np.asarray(I).astype(np.float32); a[..., :3] = np.clip(a[..., :3]*k*np.array(t), 0, 255); return Image.fromarray(a.astype(np.uint8))
    rr = np.random.default_rng(3)
    def clump(n, big):
        M = Image.new('RGBA', (Z, Z), (0, 0, 0, 0)); lob = [(Z*.5 + math.cos(a)*Z*.33*q, Z*.52 + math.sin(a)*Z*.33*q, Z*(.1 + .09*rr.random())) for a, q in [(i*2.4, .1 + .9*math.sqrt(i/13)) for i in range(14)]]
        for i in range(n):
            d = i/n; cx, cy, cr = lob[rr.integers(len(lob))]; a = rr.random()*6.283; q = math.sqrt(rr.random())*(1.06 - .3*d); x = cx + math.cos(a)*cr*q; y = cy + math.sin(a)*cr*q - d*10; z = big*(.75 + .5*rr.random()); l = lv[rr.integers(len(lv))]; k = z/l.width; sq = .45 + .55*rr.random(); l = l.resize((max(3, int(l.width*k)), max(3, int(l.height*k*sq))), Image.LANCZOS).rotate(rr.random()*360, Image.BICUBIC, expand=True)
            up = 1 - y/Z; l = shade(l, (.84 + .3*d)*(.8 + .38*up)*(.78 + .44*rr.random()), (1 + .18*(rr.random() - .4), 1, .9)); M.alpha_composite(l, (int(np.clip(x - l.width/2, 0, Z - l.width)), int(np.clip(y - l.height/2, 0, Z - l.height))))
        return M
    def bough():  # 옆으로 뻗은 침엽수 가지 한 켜
        M = Image.new('RGBA', (Z, Z), (0, 0, 0, 0))
        for i in range(46):
            d = i/46; a = (rr.random() - .5)*2.5; t = tw[2 if d > .3 and rr.random() < .6 else rr.integers(len(tw))]; k = Z*(.36 + .2*rr.random())/t.height; t = t.resize((int(t.width*k), int(t.height*k)), Image.LANCZOS); r = Z*(.08 + .5*rr.random()**.8); x = Z*.5 + math.sin(a)*r*.98; y = Z*.2 + math.cos(a)*r*1.05; t = shade(t.rotate(180 + math.degrees(a)*.85 + (rr.random() - .5)*30, Image.BICUBIC, expand=True), (.68 + .65*d)*(.8 + .4*rr.random()), (.92, 1.08, .9)); M.alpha_composite(t, (int(np.clip(x - t.width/2, 0, Z - t.width)), int(np.clip(y - t.height/2, 0, Z - t.height))))
        return M
    G = Image.new('RGBA', (Z*2, Z), (0, 0, 0, 0)); G.paste(clump(5600, 19), (0, 0)); G.paste(bough(), (Z, 0))
    a = np.asarray(G).astype(np.float32); al = a[..., 3:]/255; f = Image.fromarray((np.concatenate([a[..., :3]*al, a[..., 3:]], 2)).astype(np.uint8)).filter(ImageFilter.GaussianBlur(9)); q = np.asarray(f).astype(np.float32); av = [(a[:, o:o + Z, :3]*al[:, o:o + Z]).sum((0, 1))/al[:, o:o + Z].sum() for o in (0, Z)]; bg = np.where(q[..., 3:] > 6, q[..., :3]/np.maximum(q[..., 3:]/255, .02), np.concatenate([np.broadcast_to(av[0], (Z, Z, 3)), np.broadcast_to(av[1], (Z, Z, 3))], 1)); a[..., :3] = a[..., :3]*al + bg*(1 - al)   # 투명한 곳에도 잎 색을 깔아 가장자리가 검게 번지지 않게
    Image.fromarray(np.clip(a, 0, 255).astype(np.uint8)).save(f'{OUT}/leaf.webp', quality=82, method=4, exact=True); v = Image.new('RGB', (Z*2, Z), (150, 175, 200)); v.paste(G, (0, 0), G); v.save(f'{OUT}/_leaf.png'); print('잎 평균', [[round(float(x)) for x in q] for q in av])
if 'photo' in DO:
    # 바탕색: 자료가 없는 곳은 둘레 색으로 메운다
    P = np.asarray(Image.open(PHOTO).convert('RGB')).astype(np.float32); ok = (P.max(2) > 3).astype(np.float32)[..., None]; ok[:, int(P.shape[1]*.862):] = 0; lv_ = [(P*ok, ok)]
    while min(lv_[-1][0].shape[:2]) > 3:
        c, w = lv_[-1]; h_, w_ = c.shape[0]//2*2, c.shape[1]//2*2; g = lambda t: (t[0:h_:2, 0:w_:2] + t[1:h_:2, 0:w_:2] + t[0:h_:2, 1:w_:2] + t[1:h_:2, 1:w_:2])/4; c2, w2 = g(c), g(w); k = np.where(w2 > 0, 1/np.maximum(w2, 1e-6), 0); lv_.append((c2*k*(w2 > 0), (w2 > 0).astype(np.float32)))
    f = lv_[-1][0]; f = np.where(lv_[-1][1] > 0, f, f.max((0, 1)))
    for c, w in lv_[-2::-1]:
        u = np.stack([np.asarray(Image.fromarray(f[..., i]).resize((c.shape[1], c.shape[0]), Image.BILINEAR)) for i in range(3)], 2); f = np.where(w > 0, c, u)
    I = Image.fromarray(np.clip(f, 0, 255).astype(np.uint8)); I.save(f'{OUT}/photo.webp', quality=80, method=4)
for q in ('ground.webp', 'detail.webp', 'leaf.webp', 'photo.webp'): os.path.exists(f'{OUT}/{q}') and print(q, Image.open(f'{OUT}/{q}').size, round(os.path.getsize(f'{OUT}/{q}')/1e6, 2), 'MB')
