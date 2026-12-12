"""Layout validation shared by prompt previews and image generation."""
import math

SEATING = {
    'Theatre': 'Theatre seating: individual chairs in the mapped rows facing the stage/focal direction. NO round tables, dining tables, tablecloths or table centerpieces in the seating area. Service tables may appear ONLY in mapped service zones.',
    'Round Table': 'Round banquet seating: preserve each mapped round table and its exact chair count; do not replace with theatre rows.',
    'Dining': 'Dining seating: preserve mapped rectangular dining tables and their chair counts; do not substitute round banquet tables.',
    'U-Shape': 'U-shaped seating: preserve the mapped U arrangement, open center and individual table footprints; do not fill the center.',
    'Cocktail': 'Cocktail layout: preserve mapped high-top tables and their seat counts, including standing tables with zero seats; do not invent banquet seating.'
}


def finite(value, positive=False):
    if isinstance(value, bool):
        raise ValueError('Measurements must be numbers.')
    n = float(value)
    if not math.isfinite(n) or (positive and n <= 0):
        raise ValueError('Measurements must be finite and dimensions positive.')
    return n


def normalize_layout(data):
    length, width = finite(data.get('length'), True), finite(data.get('width'), True)
    seating = data.get('seating', 'Theatre')
    seating = 'Theatre' if seating == 'Theater' else seating
    if seating not in SEATING:
        raise ValueError('Choose a supported seating style.')
    blocks = data.get('blocks')
    if not isinstance(blocks, list) or not 1 <= len(blocks) <= 1500:
        raise ValueError('Provide a 2D layout containing 1–1500 objects.')
    objects = []
    for i, block in enumerate(blocks):
        if not isinstance(block, dict):
            raise ValueError('Invalid layout object.')
        obj = {k: str(block.get(k, ''))[:80] for k in ('name', 'type')}
        if obj['type'] not in ('stage', 'zone', 'furniture', 'obstacle', 'aisle'):
            raise ValueError('Invalid object type in the 2D layout.')
        obj.update({k: finite(block.get(k)) for k in ('x', 'y')})
        obj.update({k: finite(block.get(k), True) for k in ('w', 'h')})
        obj['rotation'] = finite(block.get('rotation', 0))
        obj['seats'] = finite(block.get('seats', 0))
        if obj['seats'] < 0 or not obj['seats'].is_integer():
            raise ValueError('Seat counts must be nonnegative integers.')
        obj['object'] = i + 1
        objects.append(obj)
    issues = []
    for i, a in enumerate(objects):
        label = f'{a["name"] or a["type"]} (object {i+1})'
        if a['x'] < -.05 or a['y'] < -.05 or a['x']+a['w'] > width+.05 or a['y']+a['h'] > length+.05:
            issues.append(f'{label} is outside the venue.')
        if seating == 'Theatre' and a['type'] == 'furniture' and ('table' in a['name'].lower() or a['seats'] != 1):
            issues.append(f'{label} conflicts with Theatre seating; use individual one-seat chairs or change seating style.')
        for b in objects[i+1:]:
            # Two circulation regions may meet; physical objects may not block either region.
            def circulation(o):
                return o['type'] == 'aisle' or o['name'].lower() in ('entrance', 'exit')
            if circulation(a) and circulation(b):
                continue
            overlap = (min(a['x']+a['w'], b['x']+b['w']) - max(a['x'], b['x']) > .05 and
                       min(a['y']+a['h'], b['y']+b['h']) - max(a['y'], b['y']) > .05)
            if overlap:
                issues.append(f'{label} overlaps {b["name"] or b["type"]} (object {b["object"]}).')
    warnings = []
    if not any(o['name'].lower() in ('entrance', 'exit') for o in objects):
        warnings.append('No entrance or exit is mapped. Confirm access in the 2D plan.')
    furniture = [o for o in objects if o['type'] == 'furniture']
    seats = int(sum(o['seats'] for o in furniture))
    guests = finite(data.get('guests', 0))
    if guests < 0 or not guests.is_integer():
        raise ValueError('Guest count must be a nonnegative integer.')
    if guests > seats:
        warnings.append(f'{int(guests)} guests requested; only {seats} seats are mapped.')
    return dict(length=length, width=width, seating=seating, objects=objects,
                issues=issues[:60], warnings=warnings, seats=seats,
                zones=[o for o in objects if o['type'] in ('stage', 'zone', 'aisle', 'obstacle')])
