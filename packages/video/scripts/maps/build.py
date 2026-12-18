#!/usr/bin/env python3
"""Build the video-core India + US state maps -> src/video-core/maps/data/{india,us}.ts.

Source: Natural Earth 1:10m, v5.1.2 (public domain), from the official GitHub mirror:
  ne_10m_admin_1_states_provinces   state / UT polygons (India, US)
  ne_10m_admin_0_countries_ind      India's point of view: India's official external boundary
                                    (all of J&K and Ladakh incl. areas under Pakistani/Chinese control)
India's states come from admin-1, which follows the de facto line. Whatever lies inside India's
official outline but outside every admin-1 state is assigned the way Survey of India's 2019 political map does:
Pakistan-administered "Azad Kashmir" -> Jammu and Kashmir; Gilgit-Baltistan, Shaksgam and Aksai Chin -> Ladakh.
So the India map's outline equals Natural Earth's India-POV country polygon. See docs/video-showcase.md (Numbers and maps).

Needs: python 3.11+, shapely 2.x (pip install -r requirements.txt), node (npx mapshaper, topology-aware simplify).
Run:   python3 scripts/maps/build.py [--cache /tmp/ne]      (from packages/video)
"""
import argparse, json, math, os, subprocess, sys, tempfile, urllib.request
from shapely.geometry import shape, mapping, box, Polygon, MultiPolygon
from shapely.ops import unary_union

NE_TAG = 'v5.1.2'
NE = f'https://raw.githubusercontent.com/nvkelso/natural-earth-vector/{NE_TAG}/geojson/'
FILES = ['ne_10m_admin_1_states_provinces.geojson', 'ne_10m_admin_0_countries_ind.geojson']
HERE = os.path.dirname(os.path.abspath(__file__))
PKG = os.path.dirname(os.path.dirname(HERE))
OUT = os.path.join(PKG, 'src/video-core/maps/data')
MAPSHAPER = 'mapshaper@0.8.21'
W = 1000  # viewBox width; height follows the map's aspect

def fetch(cache):
    os.makedirs(cache, exist_ok=True)
    out = {}
    for f in FILES:
        p = os.path.join(cache, f)
        if not os.path.exists(p):
            print('download', NE + f); urllib.request.urlretrieve(NE + f, p)
        out[f] = json.load(open(p))
    return out

# ---- projections (same maths as src/video-core/maps/projection.ts; test/bit-maps.test.ts checks they agree) ----
R = math.radians
def conic_raw(p0, p1):
    sy0 = math.sin(R(p0)); n = (sy0 + math.sin(R(p1))) / 2; c = 1 + sy0 * (2 * n - sy0); r0 = math.sqrt(c) / n
    def f(lam, phi):
        r = math.sqrt(max(0.0, c - 2 * n * math.sin(phi))) / n
        return r * math.sin(lam * n), r0 - r * math.cos(lam * n)
    return f
def wrap(d): return (d + 180) % 360 - 180
def conic(lon0, p0, p1, clat, clon=0.0):
    raw = conic_raw(p0, p1); cx, cy = raw(R(clon), R(clat))
    return lambda lon, lat: (lambda r: (r[0] - cx, -(r[1] - cy)))(raw(R(wrap(lon - lon0)), R(lat)))
# d3.geoAlbersUsa's three parts at unit scale: (projection, scale factor, offset x, offset y)
US_PARTS = {
    'lower48': (conic(-96, 29.5, 45.5, 38.7, -0.6), 1.0, 0.0, 0.0),
    'alaska': (conic(-154, 55, 65, 58.5, -2), 0.35, -0.307, 0.201),
    'hawaii': (conic(-157, 8, 18, 19.9, -3), 1.0, -0.205, 0.212),
}
def us_part(lon, lat):
    if lon < -130 and lat > 50: return 'alaska'
    if lon < -150 and lat < 25: return 'hawaii'
    if lon > 170 and lat > 50: return 'alaska'  # Aleutians west of 180
    return 'lower48'
def us_unit(lon, lat, part=None):
    f, s, ox, oy = US_PARTS[part or us_part(lon, lat)]; x, y = f(lon, lat); return s * x + ox, s * y + oy

# ---- geometry helpers ----
def polys(g): return list(g.geoms) if isinstance(g, MultiPolygon) else [g] if isinstance(g, Polygon) and not g.is_empty else [p for p in getattr(g, 'geoms', []) if isinstance(p, Polygon)]
def clean(g): return MultiPolygon([p for p in polys(g.buffer(0)) if p.area > 0])

def india_regions(src):
    a1 = src['ne_10m_admin_1_states_provinces.geojson']['features']
    states = {f['properties']['iso_3166_2']: clean(shape(f['geometry'])) for f in a1 if f['properties']['adm0_a3'] == 'IND'}
    pov = [f for f in src['ne_10m_admin_0_countries_ind.geojson']['features'] if f['properties']['ADM0_A3'] == 'IND'][0]
    outline = clean(shape(pov['geometry']))
    ajk = clean(shape([f for f in a1 if f['properties']['iso_3166_2'] == 'PK-JK'][0]['geometry']))
    rest = outline.difference(unary_union(list(states.values())))
    notes = []
    for piece in polys(rest):
        if piece.area < 1e-6: continue
        if piece.area > 0.5:  # Pakistan-administered Kashmir or Aksai Chin
            to_jk = piece.intersection(ajk); to_la = piece.difference(ajk)
            if to_jk.area > 0: states['IN-JK'] = clean(states['IN-JK'].union(to_jk)); notes.append(f'J&K +{to_jk.area:.2f} deg2 (PK-JK)')
            states['IN-LA'] = clean(states['IN-LA'].union(to_la)); notes.append(f'Ladakh +{to_la.area:.2f} deg2 {tuple(round(v, 1) for v in piece.bounds)}')
        else:  # sliver between two Natural Earth layers: give it to the state it touches most
            best = max(states, key=lambda k: states[k].buffer(0.02).intersection(piece).area)
            if states[best].buffer(0.02).intersects(piece): states[best] = clean(states[best].union(piece))
    # Trim admin-1 coastline overshoot so the outline is exactly India's POV polygon.
    states = {k: clean(v.intersection(outline.buffer(0.001))) for k, v in states.items()}
    frame = box(44, -2, 118, 44)  # wide enough that a 16:9 full view never shows the clip edge
    ctx = []
    for f in src['ne_10m_admin_0_countries_ind.geojson']['features']:
        p = f['properties']
        if p['ADM0_A3'] == 'IND': continue
        g = clean(shape(f['geometry'])).intersection(frame)
        if not g.is_empty and g.area > 0.05: ctx.append((p['ADM0_A3'], clean(g)))
    return states, outline, ctx, notes

def us_regions(src):
    a1 = src['ne_10m_admin_1_states_provinces.geojson']['features']
    st = {f['properties']['iso_3166_2']: clean(shape(f['geometry'])) for f in a1 if f['properties']['adm0_a3'] == 'USA'}
    # Alaska: drop the far western Aleutians across 180° (d3's AlbersUsa does the same visually: they fall off the inset).
    st['US-AK'] = clean(st['US-AK'].intersection(box(-180, 50, -129, 72)))
    # Hawaii: the eight main islands only (the Northwestern Hawaiian Islands would sit outside the inset).
    st['US-HI'] = clean(st['US-HI'].intersection(box(-161, 18, -154, 23)))
    return st
US_REGION_PART = {'US-AK': 'alaska', 'US-HI': 'hawaii'}

def simplify(layers, pct):
    """Topology-aware simplification (shared borders stay shared) with mapshaper."""
    with tempfile.TemporaryDirectory() as d:
        fi = os.path.join(d, 'in.json'); fo = os.path.join(d, 'out.json')
        feats = [{'type': 'Feature', 'properties': {'id': k}, 'geometry': mapping(g)} for k, g in layers]
        json.dump({'type': 'FeatureCollection', 'features': feats}, open(fi, 'w'))
        subprocess.run(['npx', '-y', MAPSHAPER, fi, '-simplify', f'{pct}%', 'keep-shapes', 'visvalingam', 'weighted', '-o', fo, 'format=geojson', 'precision=0.0001'], check=True, stdout=subprocess.DEVNULL)
        return [(f['properties']['id'], shape(f['geometry'])) for f in json.load(open(fo))['features'] if f['geometry']]

def ring_area(pts): return abs(sum(x1 * y2 - x2 * y1 for (x1, y1), (x2, y2) in zip(pts, pts[1:] + pts[:1]))) / 2
def to_path(geom, proj, min_area):
    rings = []
    for p in polys(geom):
        for i, ring in enumerate([p.exterior, *p.interiors]):
            pts = [proj(x, y) for x, y in ring.coords[:-1]]
            pts = [q for j, q in enumerate(pts) if j == 0 or (round(q[0], 1), round(q[1], 1)) != (round(pts[j - 1][0], 1), round(pts[j - 1][1], 1))]
            if len(pts) >= 3: rings.append((i == 0, ring_area(pts), pts))
    keep = [r for r in rings if r[1] >= min_area] or sorted(rings, key=lambda r: -r[1])[:1]
    return ''.join('M' + 'L'.join(f'{x:.1f},{y:.1f}' for x, y in pts) + 'Z' for _, _, pts in keep), [pts for outer, _, pts in keep if outer]

def label_point(outers):
    big = max(outers, key=ring_area)
    p = Polygon(big)
    try:
        from shapely.ops import polylabel; c = polylabel(p.buffer(0), tolerance=0.5)
    except Exception: c = p.representative_point()
    return [round(c.x, 1), round(c.y, 1)]

def bbox(outers):
    xs = [x for r in outers for x, _ in r]; ys = [y for r in outers for _, y in r]
    return [round(min(xs), 1), round(min(ys), 1), round(max(xs) - min(xs), 1), round(max(ys) - min(ys), 1)]

def fit(unit_pts, pad):
    xs = [p[0] for p in unit_pts]; ys = [p[1] for p in unit_pts]
    k = (W - 2 * pad) / (max(xs) - min(xs)); h = round((max(ys) - min(ys)) * k + 2 * pad)
    return k, pad - min(xs) * k, pad - min(ys) * k, h

CITIES = {  # projection self-check points (also handy markers)
    'india': [('Hyderabad', 78.4867, 17.385, 'IN-TG'), ('Delhi', 77.209, 28.6139, 'IN-DL'), ('Mumbai', 72.8777, 19.076, 'IN-MH'), ('Kolkata', 88.3639, 22.5726, 'IN-WB'), ('Leh', 77.5771, 34.1526, 'IN-LA'), ('Port Blair', 92.7265, 11.6234, 'IN-AN')],
    'us': [('New York', -74.006, 40.7128, 'US-NY'), ('San Francisco', -122.4194, 37.7749, 'US-CA'), ('Austin', -97.7431, 30.2672, 'US-TX'), ('Seattle', -122.3321, 47.6062, 'US-WA'), ('Anchorage', -149.9003, 61.2181, 'US-AK'), ('Honolulu', -157.8583, 21.3069, 'US-HI')],
}

def build(name, regions, names, unit_of, proj_meta, outline=None, ctx=(), pct=6, notes=()):
    layers = list(regions.items()) + ([('_outline', outline)] if outline is not None else []) + [(f'_ctx_{k}', g) for k, g in ctx]
    simp = dict(simplify(layers, pct))
    allpts = [unit_of(rid)(x, y) for rid, g in simp.items() if not rid.startswith('_ctx') for p in polys(g) for x, y in p.exterior.coords]
    k, tx, ty, H = fit(allpts, 24)
    # A region is projected with one projection (a point-by-point choice would tear Alaska's panhandle).
    PR = lambda rid: (lambda lon, lat: (lambda u: (tx + k * u[0], ty + k * u[1]))(unit_of(rid)(lon, lat)))
    P = PR(None)
    out = {'id': name, 'viewBox': [0, 0, W, H], 'projection': {**proj_meta, 'k': round(k, 6), 'tx': round(tx, 6), 'ty': round(ty, 6)},
           'source': f'Natural Earth 1:10m {NE_TAG} (public domain), naturalearthdata.com' + ("; outline = India's point of view (ne_10m_admin_0_countries_ind)" if name == 'india' else ''),
           'regions': [], 'notes': list(notes)}
    for rid in sorted(regions):
        d, outers = to_path(simp[rid], PR(rid), 0.6)
        n = names[rid]
        out['regions'].append({'id': rid, 'abbr': n['abbr'], 'kind': n['kind'], 'name': {l: n[l] for l in ('en', 'hi', 'te')}, 'bbox': bbox(outers), 'label': label_point(outers), 'd': d})
    if outline is not None: out['outline'] = to_path(simp['_outline'], P, 0.6)[0]
    out['context'] = [{'id': c, 'd': to_path(simp[f'_ctx_{c}'], P, 2)[0]} for c, _ in ctx]
    out['checks'] = [{'name': c, 'lon': lon, 'lat': lat, 'region': r, 'x': round(P(lon, lat)[0], 3), 'y': round(P(lon, lat)[1], 3)} for c, lon, lat, r in CITIES[name]]
    return out

def main():
    ap = argparse.ArgumentParser(); ap.add_argument('--cache', default=os.path.join(tempfile.gettempdir(), 'natural-earth')); a = ap.parse_args()
    src = fetch(a.cache); names = json.load(open(os.path.join(HERE, 'names.json')))
    os.makedirs(OUT, exist_ok=True)
    st, outline, ctx, notes = india_regions(src)
    ind_unit = conic(80, 12, 28, 22)
    india = build('india', st, names, lambda rid: ind_unit, {'type': 'conicEqualArea', 'lon0': 80, 'parallels': [12, 28], 'center': [0, 22]}, outline, ctx, pct=5, notes=notes)
    us = build('us', us_regions(src), names, lambda rid: (lambda lon, lat: us_unit(lon, lat, US_REGION_PART.get(rid))), {'type': 'albersUsa'}, pct=5)
    for m in (india, us):
        p = os.path.join(OUT, f"{m['id']}.ts")
        with open(p, 'w') as f:  # .ts (not .json) so Node tests and the Remotion bundle import it the same way
            f.write('// GENERATED by scripts/maps/build.py from Natural Earth (public domain). Do not edit.\n')
            f.write("import type { MapData } from '../types.ts';\n")
            f.write('const map: MapData = ' + json.dumps(m, ensure_ascii=False, separators=(',', ':')) + ';\nexport default map;\n')
        print(f"{p}: {len(m['regions'])} regions, {os.path.getsize(p) // 1024} KB, viewBox {m['viewBox']}")
    print('\n'.join(notes))

if __name__ == '__main__':
    sys.exit(main())
