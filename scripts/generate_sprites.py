#!/usr/bin/env python3
"""Quizzler sprite generator.

Generates ALL pixel art for the app into assets/images/:
- mascot_<expr>.png        5 bust expressions (28x30 grid)
- anim_<name>_<0|1>.png    5 two-frame full-body animations (32x46 grid)
- hourglass_<0..7>.png     8-frame pixel sand timer
- scanlines.png            CRT overlay tile
- icon.png                 app icon

Mascot is modeled on Harjas: maroon dastar with white fifty band,
near-black full beard, black imperial moustache with curled tips,
buff build, white tee. Run: python3 scripts/generate_sprites.py
"""
import os
from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, '..', 'assets', 'images')
os.makedirs(OUT, exist_ok=True)
SCALE = 16

PAL = {
    'R': (123, 17, 36),    # turban maroon
    'r': (88, 8, 24),      # turban fold shade
    'q': (165, 48, 66),    # turban highlight
    'F': (240, 236, 226),  # fifty (underturban band) white
    'S': (224, 172, 138),  # skin (sampled light-warm)
    'H': (193, 138, 104),  # skin shade
    'E': (255, 255, 255),  # eye white
    'P': (45, 30, 22),     # pupil dark brown
    'W': (24, 18, 14),     # eyebrow
    'M': (10, 8, 7),       # moustache near-black
    'B': (34, 26, 21),     # beard near-black
    'b': (58, 44, 34),     # beard highlight
    'U': (130, 62, 52),    # mouth
    'X': (255, 255, 255),  # teeth
    'K': (238, 238, 238),  # tee white
    'k': (200, 200, 205),  # tee shade
    'C': (30, 30, 46),     # pants navy
    'G': (255, 215, 0),    # gold
    'O': (255, 153, 51),   # saffron accent (shoes)
    '*': (255, 235, 100),  # sparkle
    'Q': (135, 206, 250),  # sweat drop
    'D': (139, 90, 43),    # hourglass wood
    'd': (101, 62, 28),    # hourglass wood shade
    'g': (170, 215, 235),  # glass
    's': (244, 196, 48),   # sand
    '.': None,
}

# ---------------- HEAD (28 wide) ----------------
# Maroon dastar with diagonal folds converging at top, white fifty band.
TURBAN = [
    "..........RRRRRRRR..........",
    "........RRRRRRRRRRRR........",
    ".......RRqqRRRrrRRRRR.......",
    "......RRqqRRRrrRRRRRRR......",
    ".....RRqqRRRrrRRRRrrRRR.....",
    ".....RqqRRRrrRRRRRRrrRR.....",
    "....RRqRRRrrRRRRRRRRrrRR....",
    "....RRRRRrrRRRRRRRRRRrRR....",
    "....RRRRrrRRRRRRRRRRRRRR....",
    "....RRRRRRRRRRRRRRRRRRRR....",
    "....RFFFFFFFFFFFFFFFFFFR....",
    "....SSSSSSSSSSSSSSSSSSSS....",
]

def eye_rows(expr, blink=False):
    if blink:
        return [
            "....SSWWWWSSSSSSSSWWWWSS....",
            "....SSSSSSSSSSSSSSSSSSSS....",
            "....SSPPPPSSSSSSSSPPPPSS....",
            "....SSSSSSSSSHHSSSSSSSSS....",
        ]
    if expr == 'thinking':
        return [
            "....SSSWWWWSSSSSSWWWWSSS....",
            "....SSSEEEESSSSSSEEEESS.....",
            "....SSSEPPESSSSSSEEPPSS.....",
            "....SSSSSSSSSHHSSSSSSSSQ....",
        ]
    if expr == 'sad':
        return [
            "....SSWWWWSSSSSSSSWWWWSS....",
            "....SSSEEEESSSSSSEEEESSS....",
            "....SSSEPPESSSSSSEPPESSS....",
            "....SSSSSSSSSHHSSSSSSSSS....",
        ]
    if expr == 'celebrate':
        return [
            "....SSWWWWSSSSSSSSWWWWSS....",
            "....SSEEEEESSSSSSEEEEESS....",
            "....SSEPPPESSSSSSEPPPESS....",
            "....SSSSSSSSSHHSSSSSSSSS....",
        ]
    return [  # neutral / happy
        "....SSWWWWSSSSSSSSWWWWSS....",
        "....SSEEEESSSSSSSSEEEESS....",
        "....SSEPPESSSSSSSSEPPESS....",
        "....SSSSSSSSSHHSSSSSSSSS....",
    ]

def mouth_rows(expr):
    """Imperial moustache with 2px curled tips over a full near-black beard."""
    smile = [
        "...SMMSSSSSSSSSSSSSSSSMMS...",
        "....SMMMMMMMMMMMMMMMMMMS....",
        "....BSMMMMMMMMMMMMMMMMSB....",
        "...BBBBBBUXXXXXXXXUBBBBBB...",
        "...BBBBBBBUUUUUUUUBBBBBBB...",
        "....BBBBBBBBBBBBBBBBBBBB....",
        "....BbBBBBBBBBBBBBBBBbBB....",
        ".....BBBBBBBBBBBBBBBBBB.....",
    ]
    if expr in ('happy', 'neutral'):
        return smile
    if expr == 'celebrate':
        return [
            "...SMMSSSSSSSSSSSSSSSSMMS...",
            "....SMMMMMMMMMMMMMMMMMMS....",
            "....BSMMMMMMMMMMMMMMMMSB....",
            "...BBBBBBUXXXXXXXXUBBBBBB...",
            "...BBBBBBUUUUUUUUUUBBBBBB...",
            "....BBBBBBUUUUUUUUBBBBBB....",
            "....BbBBBBBBBBBBBBBBBbBB....",
            ".....BBBBBBBBBBBBBBBBBB.....",
        ]
    if expr == 'sad':
        return [
            "....SSSSSSSSSSSSSSSSSSSS....",
            "....SMMMMMMMMMMMMMMMMMMS....",
            "....SMMSMMMMMMMMMMMMSMMS....",
            "...BBBBBBBUUUUUUUUBBBBBBB...",
            "...BBBBBBUBBBBBBBBUBBBBBB...",
            "....BBBBBBBBBBBBBBBBBBBB....",
            "....BbBBBBBBBBBBBBBBBbBB....",
            ".....BBBBBBBBBBBBBBBBBB.....",
        ]
    # thinking: flat mouth
    return [
        "....SSSSSSSSSSSSSSSSSSSS....",
        "....SMMMMMMMMMMMMMMMMMMS....",
        "....BSMMMMMMMMMMMMMMMMSB....",
        "...BBBBBBBUUUUUUUBBBBBBBB...",
        "...BBBBBBBBBBBBBBBBBBBBBB...",
        "....BBBBBBBBBBBBBBBBBBBB....",
        "....BbBBBBBBBBBBBBBBBbBB....",
        ".....BBBBBBBBBBBBBBBBBB.....",
    ]

def head_rows(expr, blink=False):
    return TURBAN + eye_rows(expr, blink) + mouth_rows(expr)  # 24 rows, 28 wide

# ---------------- BUST (28x30): head + buff white-tee shoulders ----------------
BUST_BODY = [
    "......BBBBBBBBBBBBBBBB......",
    "..KKKKKBBBBBBBBBBBBBBKKKKK..",
    ".KKKKKKKKKKKKKKKKKKKKKKKKKK.",
    ".KKKKkKKKKKKKKKKKKKKKKkKKKK.",
    "SKKKKkKKKKKKKKKKKKKKKKkKKKKS",
    "SKKKKKKKKKKKKKKKKKKKKKKKKKKS",
]

def grid_to_img(rows, extra=None):
    w, h = len(rows[0]), len(rows)
    img = Image.new('RGBA', (w, h), (0, 0, 0, 0))
    px = img.load()
    for y, row in enumerate(rows):
        assert len(row) == w, f"row {y}: len {len(row)} != {w}: {row!r}"
        for x, ch in enumerate(row):
            c = PAL[ch]
            if c:
                px[x, y] = c + (255,)
    for (x, y, ch) in (extra or []):
        px[x, y] = PAL[ch] + (255,)
    return img

def save(img, name):
    img.resize((img.width * SCALE, img.height * SCALE), Image.NEAREST).save(f'{OUT}/{name}.png')

# busts
for expr in ['neutral', 'happy', 'thinking', 'sad', 'celebrate']:
    sparkle = [(2, 3, '*'), (25, 2, '*'), (1, 13, '*'), (26, 14, '*')] if expr == 'celebrate' else []
    save(grid_to_img(head_rows(expr) + BUST_BODY, sparkle), f'mascot_{expr}')

# ---------------- FULL BODY (32x46) with poses ----------------
PAD = '..'  # head is 28 wide, full body canvas 32

def full_body(expr='happy', blink=False, pose='idle', sparkles=None, shift_up=0):
    head = [PAD + r + PAD for r in head_rows(expr, blink)]  # 24 rows
    body = {
        'idle': [
            "....KKKKKKKKKKKKKKKKKKKKKKKK....",
            "...KKKKKKKKKKKKKKKKKKKKKKKKKK...",
            "...KKKKkKKkKKKKKKKKKKkKKkKKKK...",
            "...KKKKkKKkKKKKKKKKKKkKKkKKKK...",
            "...KKKK..KKKKKKKKKKKKKK..KKKK...",
            "....SSS...KKKKKKKKKKKK...SSS....",
            "....SSS...KKKKKKKKKKKK...SSS....",
            "....SSS...kKKKKKKKKKKk...SSS....",
            "....SSS....KKKKKKKKKK....SSS....",
            "....SSS....CCCCCCCCCC....SSS....",
            "...........CCCC..CCCC...........",
            "...........CCCC..CCCC...........",
            "...........CCCC..CCCC...........",
            "...........CCCC..CCCC...........",
            "..........OOOOO..OOOOO..........",
        ],
        'flex': [
            "....KKKKKKKKKKKKKKKKKKKKKKKK....",
            "...KKKKKKKKKKKKKKKKKKKKKKKKKK...",
            "...KKKKkKKkKKKKKKKKKKkKKkKKKK...",
            "...KKKKkKKkKKKKKKKKKKkKKkKKKK...",
            "....KKK..KKKKKKKKKKKKKK..KKK....",
            "..........KKKKKKKKKKKK..........",
            "..........KKKKKKKKKKKK..........",
            "..........kKKKKKKKKKKk..........",
            "...........KKKKKKKKKK...........",
            "...........CCCCCCCCCC...........",
            "...........CCCC..CCCC...........",
            "...........CCCC..CCCC...........",
            "...........CCCC..CCCC...........",
            "...........CCCC..CCCC...........",
            "..........OOOOO..OOOOO..........",
        ],
        'twirl': [
            "....KKKKKKKKKKKKKKKKKKKKKKKK....",
            "...KKKKKKKKKKKKKKKKKKKKKKKKKK...",
            "...KKKKkKKkKKKKKKKKKKkKKkKKKK...",
            "...KKKKkKKkKKKKKKKKKKkKKKKKKK...",
            "...KKKK..KKKKKKKKKKKKKK..KKKK...",
            "....SSS...KKKKKKKKKKKK..........",
            "....SSS...KKKKKKKKKKKK..........",
            "....SSS...kKKKKKKKKKKk..........",
            "....SSS....KKKKKKKKKK...........",
            "....SSS....CCCCCCCCCC...........",
            "...........CCCC..CCCC...........",
            "...........CCCC..CCCC...........",
            "...........CCCC..CCCC...........",
            "...........CCCC..CCCC...........",
            "..........OOOOO..OOOOO..........",
        ],
        'bhangra_l': [
            "....KKKKKKKKKKKKKKKKKKKKKKKK....",
            "...KKKKKKKKKKKKKKKKKKKKKKKKKK...",
            "...KKKKkKKkKKKKKKKKKKkKKkKKKK...",
            "...KKKKkKKkKKKKKKKKKKkKKkKKKK...",
            "...KKK...KKKKKKKKKKKKKK..KKKK...",
            "..........KKKKKKKKKKKK...SSS....",
            "..........KKKKKKKKKKKK...SSS....",
            "..........kKKKKKKKKKKk...SSS....",
            "...........KKKKKKKKKK....SSS....",
            "...........CCCCCCCCCC....SSS....",
            "...........CCCC..CCCC...........",
            "..........CCCC....CCCC..........",
            ".........CCCC......CCCC.........",
            ".........CCCC......CCCC.........",
            "........OOOOO......OOOOO........",
        ],
        'jump_crouch': [
            "....KKKKKKKKKKKKKKKKKKKKKKKK....",
            "...KKKKKKKKKKKKKKKKKKKKKKKKKK...",
            "...KKKKkKKkKKKKKKKKKKkKKkKKKK...",
            "...KKKKkKKkKKKKKKKKKKkKKkKKKK...",
            "..KKKK...KKKKKKKKKKKKKK...KKKK..",
            "..SSS.....KKKKKKKKKKKK.....SSS..",
            "..SSS.....KKKKKKKKKKKK.....SSS..",
            "..SSS.....kKKKKKKKKKKk.....SSS..",
            "...........KKKKKKKKKK...........",
            "...........CCCCCCCCCC...........",
            "..........CCCCC..CCCCC..........",
            ".........CCCCC....CCCCC.........",
            ".........OOOOO....OOOOO.........",
            "................................",
            "................................",
        ],
        'jump_air': [
            "....KKKKKKKKKKKKKKKKKKKKKKKK....",
            "...KKKKKKKKKKKKKKKKKKKKKKKKKK...",
            "...KKKKkKKkKKKKKKKKKKkKKkKKKK...",
            "...KKKKkKKkKKKKKKKKKKkKKkKKKK...",
            "....KKK..KKKKKKKKKKKKKK..KKK....",
            "..........KKKKKKKKKKKK..........",
            "..........KKKKKKKKKKKK..........",
            "..........kKKKKKKKKKKk..........",
            "...........KKKKKKKKKK...........",
            "...........CCCCCCCCCC...........",
            "..........CCCC....CCCC..........",
            ".........CCCC......CCCC.........",
            ".........OOOO......OOOO.........",
            "................................",
            "................................",
        ],
    }[pose]
    # arm overlays drawn alongside the head (head occupies rows 0-23)
    extra = list(sparkles or [])
    def mirror(coords):
        return [(31 - x, y) for (x, y) in coords]
    if pose == 'twirl':
        # right arm raised, hand twirling the moustache tip (~ col 26, row 17)
        for (x, y) in [(27, 23), (27, 22), (27, 21), (28, 21), (28, 20), (27, 19), (26, 19), (26, 18), (26, 17)]:
            extra.append((x, y, 'S'))
    elif pose == 'flex':
        # classic double-biceps: fist, vertical forearm, diagonal bicep into shoulder
        arm = [(1, 15), (2, 15), (1, 16), (2, 16),          # fist
               (2, 17), (2, 18), (2, 19), (3, 19), (3, 20), # forearm
               (3, 21), (4, 21), (4, 22), (5, 22), (5, 23), (6, 23)]  # bicep
        for (x, y) in arm + mirror(arm):
            extra.append((x, y, 'S'))
    elif pose == 'jump_air':
        # both arms straight up
        arm = [(1, 14), (2, 14), (1, 15), (2, 15),          # hand
               (2, 16), (2, 17), (2, 18), (2, 19), (3, 20), (3, 21), (4, 22), (5, 23)]
        for (x, y) in arm + mirror(arm):
            extra.append((x, y, 'S'))
    elif pose == 'bhangra_l':
        # left arm thrown up diagonally, open hand
        arm = [(1, 16), (2, 16), (1, 17), (2, 17),          # hand
               (2, 18), (3, 19), (3, 20), (4, 21), (4, 22), (5, 23), (6, 23)]
        for (x, y) in arm:
            extra.append((x, y, 'S'))
    rows = head + body
    img = grid_to_img(rows, extra)
    if shift_up:
        shifted = Image.new('RGBA', img.size, (0, 0, 0, 0))
        shifted.paste(img, (0, -shift_up))
        img = shifted
    return img

ANIMS = {
    'idle': [
        full_body(pose='idle'),
        full_body(pose='idle', blink=True),
    ],
    'flex': [
        full_body(pose='idle'),
        full_body(pose='flex', expr='celebrate',
                  sparkles=[(1, 22, '*'), (30, 22, '*')]),
    ],
    'twirl': [
        full_body(pose='twirl', expr='neutral'),
        full_body(pose='twirl', expr='celebrate',
                  sparkles=[(29, 17, '*'), (27, 15, '*')]),
    ],
    'bhangra': [
        full_body(pose='bhangra_l', expr='celebrate'),
        full_body(pose='bhangra_l', expr='celebrate').transpose(Image.FLIP_LEFT_RIGHT),
    ],
    'jump': [
        full_body(pose='jump_crouch', expr='neutral'),
        full_body(pose='jump_air', expr='celebrate', shift_up=4,
                  sparkles=[(2, 30, '*'), (29, 30, '*'), (16, 37, '*')]),
    ],
}

for name, frames in ANIMS.items():
    for i, frame in enumerate(frames):
        save(frame, f'anim_{name}_{i}')

# ---------------- HOURGLASS (14x18, 8 frames) ----------------
def hourglass(frac_done):
    """frac_done 0..1 -> sand moves top to bottom."""
    W, Hh = 14, 18
    img = Image.new('RGBA', (W, Hh), (0, 0, 0, 0))
    px = img.load()
    def put(x, y, ch):
        px[x, y] = PAL[ch] + (255,)
    # wood caps
    for x in range(0, 14):
        put(x, 0, 'D'); put(x, 1, 'd'); put(x, 16, 'd'); put(x, 17, 'D')
    # glass walls: triangles meeting at waist (rows 2..15, waist at row 8/9)
    bounds = {}
    for y in range(2, 16):
        if y <= 8:
            inset = 1 + (y - 2) * 4 // 7   # widens inward toward waist
        else:
            inset = 1 + (15 - y) * 4 // 7
        lo, hi = inset, 13 - inset
        bounds[y] = (lo + 1, hi - 1)
        put(lo, y, 'g'); put(hi, y, 'g')
    # sand: top chamber rows 3..8 drain, bottom rows 15..10 fill
    top_rows = [3, 4, 5, 6, 7, 8]
    bot_rows = [15, 14, 13, 12, 11, 10]
    drained = round(frac_done * len(top_rows))
    filled = round(frac_done * len(bot_rows))
    for i, y in enumerate(top_rows):
        if i >= drained:  # drains from the top surface down
            lo, hi = bounds[y]
            for x in range(lo, hi + 1):
                put(x, y, 's')
    for i, y in enumerate(bot_rows):
        if i < filled:
            lo, hi = bounds[y]
            for x in range(lo, hi + 1):
                put(x, y, 's')
    # falling stream
    if 0 < frac_done < 1:
        for y in range(9, 15):
            put(6, y, 's')
    return img

for i in range(8):
    save(hourglass(i / 7), f'hourglass_{i}')

# ---------------- SCANLINES TILE ----------------
tile = Image.new('RGBA', (4, 4), (0, 0, 0, 0))
for x in range(4):
    tile.putpixel((x, 3), (0, 0, 0, 70))
tile.save(f'{OUT}/scanlines.png')

# ---------------- ICON ----------------
icon_src = grid_to_img(head_rows('happy') + BUST_BODY[:2])
icon = Image.new('RGBA', (32, 32), (26, 26, 46, 255))
icon.paste(icon_src, (2, 3), icon_src)
icon.resize((1024, 1024), Image.NEAREST).save(f'{OUT}/icon.png')

print('sprites done')
