"""Carte du Village : où est l'eau. Les contours des bassins, des chutes et de la rivière sont tracés à la main sur le fond d'été (les falaises d'à côté sont du même bleu que l'eau :
   la couleur seule ne suffit pas) ; à l'intérieur, la couleur écarte les rochers, l'herbe, la neige et ce qu'un bâtiment recouvre."""
import cv2, numpy as np
W, H = 1080, 1920
POLYS = {
    'chute1': [(541, 741), (585, 741), (588, 757), (591, 775), (595, 795), (599, 815), (603, 838), (551, 838), (551, 815), (548, 795), (545, 775), (543, 757)],
    'amont1': [(498, 720), (522, 720), (548, 730), (566, 737), (585, 741), (541, 746), (522, 743), (498, 738)],
    'bassin1': [(536, 838), (604, 836), (642, 840), (645, 852), (634, 864), (612, 870), (585, 874), (560, 870), (540, 860), (534, 848)],
    'chute2': [(593, 948), (600, 936), (612, 927), (624, 922), (628, 924), (621, 933), (627, 942), (641, 950), (646, 956), (649, 970), (650, 984), (632, 985), (611, 979), (607, 966), (602, 957), (592, 952)],
    'chute3': [(482, 1284), (470, 1288), (458, 1293), (450, 1299), (447, 1306), (439, 1312), (429, 1318), (426, 1326), (428, 1336), (423, 1345), (426, 1351), (437, 1355), (441, 1365), (453, 1376), (461, 1374),
               (481, 1359), (477, 1351), (469, 1344), (467, 1334), (469, 1325), (475, 1316), (478, 1304), (477, 1296), (483, 1290)],
    'riviere': [(562, 1444), (582.5, 1450), (602.5, 1458.5), (622.5, 1466), (645, 1472), (662.5, 1482), (670, 1486), (685, 1488), (702.5, 1487.5), (737.5, 1487.5), (752.5, 1490.5), (765, 1496), (780, 1502.5),
                (790, 1504.5), (805, 1504), (820, 1502.3), (835, 1504), (850, 1504.5), (865, 1502.3), (882.5, 1502.3), (900, 1499.5), (915, 1494.5), (925, 1489.5), (940, 1488.5), (960, 1486), (980, 1484.5),
                (1000, 1484), (1030, 1488), (1030, 1515), (997, 1512), (965, 1522), (920, 1528), (882, 1532), (820, 1529), (770, 1541), (700, 1538), (652, 1529), (620, 1513), (601, 1505), (590, 1492),
                (580, 1477), (570, 1462), (560, 1448)],
}
CHUTES = [(538, 741, 606, 840), (590, 946, 652, 986), (422, 1316, 482, 1352)]         # là où l'eau tombe (x0, y0, x1, y1)
def contours(noms=None):
    m = np.zeros((H * 4, W * 4), np.uint8)
    for n, p in POLYS.items():
        if noms is None or n in noms: cv2.fillPoly(m, [(np.array(p, np.float32) * 4).round().astype(np.int32)], 255)
    return cv2.resize(m, (W, H), interpolation=cv2.INTER_AREA).astype(np.float32) / 255
def gros(m, aire):
    n, lbl, st, _ = cv2.connectedComponentsWithStats(m.astype(np.uint8), 8); ok = np.zeros(n, bool); ok[1:] = st[1:, cv2.CC_STAT_AREA] >= aire; return ok[lbl]
def couleur(im, hiver=False):
    """Vrai là où la couleur peut être de l'eau ou de l'écume. L'été : tout sauf le vert et le beige. L'hiver, la neige est du même blanc que l'écume : on ne garde que le bleu franc,
       et le blanc seulement dans les chutes (où il n'y a pas de neige)."""
    lab = cv2.cvtColor(im, cv2.COLOR_BGR2LAB).astype(np.float32); L = cv2.GaussianBlur(lab[..., 0], (0, 0), 1.0); a = cv2.GaussianBlur(lab[..., 1], (0, 0), 1.0); b = cv2.GaussianBlur(lab[..., 2], (0, 0), 1.0)
    if not hiver: return (b < 133) & (a < 130)
    ch = np.zeros(im.shape[:2], bool)
    for (x0, y0, x1, y1) in CHUTES: ch[y0:y1, x0:x1] = True
    return ((b < 123) & (a < 128)) | (ch & (b < 130) & (a < 130))
def eau(im, hiver=False):
    """Poids de 0 à 1 : l'eau visible dans cette image."""
    m = gros((contours() > 0.5) & couleur(im, hiver), 40); return cv2.GaussianBlur(m.astype(np.float32), (0, 0), 1.2)
def chutes():
    ch = np.zeros((H, W), np.float32)
    for (x0, y0, x1, y1) in CHUTES: ch[y0:y1, x0:x1] = 1
    return cv2.GaussianBlur(ch, (0, 0), 3)
