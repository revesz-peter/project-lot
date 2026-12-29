"""Build the 2025 street layer from local BBBike and KSH extracts.

See docs/budapest-market.md for sources, attribution and units.
Requires Python 3.13, osmium 4.4 and shapely 2.2.
"""
import argparse
import collections
import json
import statistics
import math
from pathlib import Path
import osmium
import shapely as sh
from shapely import affinity
cli = argparse.ArgumentParser(description=__doc__)
cli.add_argument('pbf', type=Path)
cli.add_argument('ksh', type=Path)
cli.add_argument('output', type=Path)
cli.add_argument('--atlas', type=Path, help='Write a road-free, city-wide SVG atlas')
args = cli.parse_args()
args.output.mkdir(exist_ok=True, parents=True)
factory = osmium.geom.WKBFactory()
areas = {}
sub = []
for record in osmium.FileProcessor(str(args.pbf)).with_areas():
    if not record.is_area():
        continue
    level = record.tags.get('admin_level')
    name = record.tags.get('name')
    if not name or (level not in ('9', '10', '11') and name != 'Vérmező'):
        continue
    if level == '9' and record.tags.get('boundary') == 'administrative':
        areas[name] = sh.from_wkb(factory.create_multipolygon(record))
    elif level in ('10', '11') or name == 'Vérmező':
        sub.append((name, sh.from_wkb(factory.create_multipolygon(record))))
assert len(areas) == 23
groups = collections.defaultdict(list)
votes = collections.defaultdict(collections.Counter)



def lines(g):
    if g.geom_type == 'LineString' and g.length > 0:
        yield g
    elif hasattr(g, 'geoms'):
        for part in g.geoms:
            yield from lines(part)



def shapes(g):
    if g.geom_type == 'Polygon' and g.area > 0:
        yield g
    elif hasattr(g, 'geoms'):
        for part in g.geoms:
            yield from shapes(part)


# Associate each KSH locality code with its district by spatial majority.
for feature in json.loads(args.ksh.read_text())['features']:
    props = feature['properties']
    if 'telaz' not in props or feature['geometry']['type'] != 'LineString':
        continue
    coords = feature['geometry']['coordinates']
    code = props['telaz']
    groups[code].append((props, sh.LineString(coords)))
    if sum(votes[code].values()) < 40:
        for district, d in areas.items():
            if d.contains(sh.Point(coords[0])):
                votes[code][district] += 1
                break
ids = {v.most_common(1)[0][0]: key for key, v in votes.items()}
assert len(ids) == 23
# A single coordinate system keeps boundaries aligned throughout zooming.
# The label point must remain visible after smaller nested areas are drawn.
def outline(name, geometry, children=()):
    g = affinity.translate(geometry, -18.9, -47.63)
    g = affinity.scale(g, 75000, -111000, origin=(0, 0))
    left, top, right, bottom = map(round, g.bounds)
    path = ''
    for part in shapes(g.simplify(9)):
        for ring in [part.exterior, *part.interiors]:
            path += 'M' + ' '.join(f'{round(x)},{round(y)}' for x, y in ring.coords[:-1]) + 'Z'
    visible = geometry.difference(sh.union_all(children)) if children else geometry
    label = sh.maximum_inscribed_circle(max(shapes(visible), key=lambda s: s.area), tolerance=0.00004)
    lon, lat = label.coords[0]
    return dict(name=name, path=path, box=[left, top, right-left, bottom-top],
                x=round((lon-18.9)*75000), y=round((47.63-lat)*111000))

atlas = []
allprices = []
total = 0

# Clip areas and street segments before projecting them into local metres.
for district, d in areas.items():
    code = ids[district]
    dl = district.split('.')[0]
    x0, _, _, y0 = d.bounds

    def point(p):
        return (round((p[0] - x0) * 75000), round((y0 - p[1]) * 111000))

    def route(coords):
        return 'M' + ' '.join((str(x) + ',' + str(y) for x, y in dict.fromkeys(map(point, coords))))

    def polygon(p):
        return ''.join((route(c.exterior.coords) + 'Z' for c in shapes(p.simplify(6e-05))))

    def box(p):
        xmin, ymin, xmax, ymax = p.bounds
        x, y = point((xmin, ymax))
        a, b = point((xmax, ymin))
        return [x - 60, y - 60, a - x + 120, b - y + 120]
    parts = [(n, g.intersection(d)) for n, g in sub if g.intersects(d) and g.intersection(d).area > 2e-06]
    parts.sort(key=lambda t: -t[1].area)
    if args.atlas:
        district_shape = outline(district, d)
        district_shape['zones'] = [outline(n, g, [child for _, child in parts[i+1:] if g.intersects(child)])
                                   for i, (n, g) in enumerate(parts)]
        atlas.append(district_shape)
    total += len(parts)
    partsBuffered = [g.buffer(2.5e-05) for n, g in parts]
    for g in partsBuffered:
        sh.prepare(g)
    zones = [dict(name=n, path=polygon(p), box=box(p)) for n, p in parts]
    roads = {}
    no = []
    grid = collections.defaultdict(dict)
    for props, l in groups[code]:
        name = props.get('kozter')
        stats = props.get('data', {}).get('total', {}).get('2025')
        for line in lines(l.intersection(d)):
            points = list(line.simplify(3.4e-05).coords)
            if len(set(map(point, points))) < 2:
                continue
            path = route(points)
            if not stats or not stats.get('ar') or (not name):
                no.append(path)
                continue
            h = roads.setdefault(name, dict(name=name, price=stats['ar'], sales=stats['db'], path='', areas=set()))
            assert h['price'] == stats['ar'] and h['sales'] == stats['db']
            h['path'] += path
            for j, g in enumerate(partsBuffered):
                if g.intersects(line) and line.intersection(g).length > 4.5e-05:
                    h['areas'].add(j)
            # Deduplicate street names per 100 m cell even on split roads.
            for a, b in zip(points, points[1:]):
                x, y = point(a)
                xx, yy = point(b)
                steps = max(1, math.ceil(math.hypot(x - xx, y - yy) / 24))
                for k in range(steps + 1):
                    grid[int((x + (xx - x) * k / steps) // 100), int((y + (yy - y) * k / steps) // 100)][name] = stats['ar']
    for n, h in roads.items():
        h['areas'] = sorted(h['areas'])
        allprices.append(h['price'])
    cells = [[x, y, round(statistics.median(v.values()))] for (x, y), v in grid.items()]
    assert all((h['areas'] for h in roads.values())), district
    assert dl.isalpha() and set(dl) <= set('XVI')
    data = dict(name=district, box=box(d), outline=polygon(d), base=''.join(no), zones=zones, streets=list(roads.values()), cells=cells)
    (args.output / (dl + '.json')).write_text(json.dumps(data, ensure_ascii=False, separators=(',', ':')) + '\n')
print(total, len(allprices), statistics.quantiles(allprices, n=7))

if args.atlas:
    bounds = outline('Budapest', sh.union_all(list(areas.values())))['box']
    args.atlas.write_text(json.dumps(dict(box=bounds, areas=atlas), ensure_ascii=False, separators=(',', ':')) + '\n')
