"""Unicode graphical collection definitions. Loaded by generate-symbol-packs.py.

Names/properties come from Python's Unicode database, not scraped web content.
Ranges select assigned printable characters; category selectors cover related blocks.
"""
from unicodedata import category, name
import re

def block(*ranges):
    return {n for a,b in ranges for n in range(a,b+1)}

def named(pool, *terms):
    pattern = re.compile(r'\b(?:' + '|'.join(re.escape(term) for term in terms) + r')\b')
    return {n for n in pool if pattern.search(name(chr(n),''))}

BMP=block((0x20,0x2FFF),(0xA700,0xABFF),(0xFE10,0xFFEF))
PICTURES=block((0x1F000,0x1FAFF))
SYMBOLS=BMP|PICTURES
ALL=range(0x110000)
# Han here supplements kana and compatibility symbols with useful map vocabulary.
MAP_HAN='林森山水田家木火土金日月川海湖池沼泉河江島岩石砂雪雨雲風空天星光影森林原野草花竹葉根枝果米麦畑園庭丘谷峰崖洞穴道道路街町村市都京国県郡里城砦塔門橋港駅寺社宮堂屋店宿館室壁床階窓井戸墓塚森海岸浜洲湾岬瀬滝沢渓溝堤堀沼湿乾荒高低東西南北中上下面内外左右前後辺境界区域地図土地氷炎雷電霧嵐晴曇朝昼夕夜春夏秋冬獣鳥魚虫鹿熊狼狐犬猫馬牛羊豚兎龍竜蛇亀鶴鷹鷲虎象猿船舟車道線鉄銅銀鉱炭油塩毒薬森聖魔神仏祠祝祭王帝兵軍武剣刀弓槍盾旗印標札符点丸角円十百千万大小長短広狭深浅強弱明暗赤青黄緑白黒茶紫桃人女男子民族客旅商工農漁狩猟採集村集落部族領属主公私危険安禁止注意入口出口通行休息食飲酒湯温冷熱清汚森'
CATEGORIES=[
 ('arrows','Arrows',block((0x2190,0x21FF),(0x27F0,0x27FF),(0x2900,0x297F))),
 ('math','Math',block((0x2200,0x22FF),(0x27C0,0x27EF),(0x2980,0x2AFF),(0x1D400,0x1D7FF),(0x1EE00,0x1EEFF))|{n for n in BMP if category(chr(n))=='Sm'}),
 ('numbers','Numbers',{n for n in ALL if category(chr(n)).startswith('N')}),
 ('currency','Currency',{n for n in ALL if category(chr(n))=='Sc'}),
 ('stars','Stars & Sparkles',named(SYMBOLS,'STAR','ASTERISK','SPARKLE','COMET')),
 ('check','Checks & Crosses',named(SYMBOLS,'CHECK MARK','BALLOT','CROSS MARK','MULTIPLICATION','SALTIRE','CROSS POMMEE','CROSS PATONCE','CROSS MALTESE','CROSS OF','LATIN CROSS','GREEK CROSS')),
 ('punctuation','Punctuation',{n for n in BMP if category(chr(n)).startswith('P')}),
 ('shapes','Shapes',block((0x25A0,0x25FF),(0x1F780,0x1F7FF))|named(SYMBOLS,'SQUARE','CIRCLE','DIAMOND','TRIANGLE','HEXAGON','OCTAGON','PENTAGON','LOZENGE','ELLIPSE','RECTANGLE','PARALLELOGRAM')),
 ('technical','Technical & UI',block((0x2300,0x23FF),(0x2440,0x245F),(0x1FB00,0x1FBFF))|named(PICTURES,'BUTTON','SYMBOL FOR','CONTROL KNOBS','ANTENNA','COMPUTER','BATTERY','ELECTRIC PLUG','SPEAKER')),
 ('greek','Greek Letters',{n for n in block((0x370,0x3FF),(0x1F00,0x1FFF)) if category(chr(n)).startswith('L')}),
 ('music','Music',block((0x1D100,0x1D1FF),(0x1D200,0x1D24F))|named(SYMBOLS,'MUSIC','MUSICAL','GUITAR','VIOLIN','PIANO','TRUMPET','SAXOPHONE','DRUM','BANJO','ACCORDION')),
 ('zodiac','Zodiac & Astronomy',block((0x2609,0x260B),(0x263D,0x2653),(0x1F700,0x1F70C))|named(SYMBOLS,'ZODIAC','SUN','MOON','PLANET','COMET','EARTH','GLOBE','MILKY WAY','SHOOTING STAR','SATURN','NEPTUNE','URANUS','PLUTO')),
 ('brackets','Brackets',{n for n in BMP if category(chr(n)) in ['Ps','Pe']}|named(BMP,'BRACKET','PARENTHESIS','BRACE')),
 ('misc','Misc & Symbols',block((0x2600,0x26FF),(0x2B00,0x2BFF))),
 ('weather','Weather & Nature',named(SYMBOLS,'SUN','MOON','CLOUD','RAIN','SNOW','WIND','WEATHER','THUNDER','LIGHTNING','UMBRELLA','DROPLET','WATER','WAVE','OCEAN','MOUNTAIN','VOLCANO','TREE','LEAF','LEAVES','FLOWER','BLOSSOM','PLANT','GRASS','SEEDLING','CACTUS','MUSHROOM','EARTH','GLOBE','TORNADO','FOG','RAINBOW','FIRE','COMET')),
 ('hands','Hands & Pointers',named(SYMBOLS,'HAND','FINGER','FIST','THUMBS','PALM','INDEX','CLAP','PINCH')),
 ('letters','Circled & Boxed Letters',block((0x24B6,0x24E9),(0x1F100,0x1F1AD))),
 ('signs','Signs & Warnings',block((0x26A0,0x26C3))|named(SYMBOLS,'WARNING','HAZARD','DANGER','PROHIBITED','NO ENTRY','NO ONE','RADIOACTIVE','BIOHAZARD','POISON','RECYCLING','TRAFFIC','SIGN','SYMBOL FOR','WHEELCHAIR','ACCESSIBILITY')),
 ('boxdrawing','Box Drawing & Blocks',block((0x2500,0x259F),(0x1FB00,0x1FBFF))),
 ('games','Games & Dice',block((0x2654,0x2667),(0x2680,0x2689),(0x1F000,0x1F0FF),(0x1FA00,0x1FA6F))|named(PICTURES,'GAME','DICE','CHESS','MAHJONG','DOMINO','PLAYING CARD','DART','BOWLING','BILLIARD','PUZZLE','JOYSTICK','JOKER')),
 ('arrows-more','Arrows: Heavy & Decorative',block((0x2794,0x27BF),(0x1F800,0x1F8FF))|named(block((0x2B00,0x2BFF)),'ARROW')),
 ('hearts','Hearts & Love',named(SYMBOLS,'HEART','LOVE','KISS','CUPID','COUPLE','WEDDING','BOUQUET')),
 ('faces','Faces & Emoticons',block((0x1F600,0x1F64F),(0x1F910,0x1F92F),(0x1F970,0x1F97F),(0x1FAE0,0x1FAE8))|named(SYMBOLS,'FACE','EMOTICON')),
 ('time','Time & Clocks',named(SYMBOLS,'CLOCK','WATCH','HOURGLASS','TIMER','STOPWATCH','CALENDAR','ALARM')),
 ('keyboard','Keyboard Keys',block((0x2324,0x232B),(0x21E4,0x21EA),(0x21B5,0x21B5),(0x21B9,0x21B9),(0x2318,0x2318),(0x2380,0x238B),(0x2396,0x239A),(0x23CE,0x23CF))|named(BMP,'KEYBOARD','KEY','OPTION','COMMAND','CONTROL','SHIFT','RETURN','ENTER','BACKSPACE','DELETE','ESCAPE','EJECT','PRINT SCREEN','SCROLL','CAPS LOCK','NUM LOCK','INSERT','HOME','END')),
 ('units','Units & Measurements',block((0x2100,0x214F),(0x3300,0x33FF))|named(BMP,'DEGREE','CELSIUS','FAHRENHEIT','OHM','ANGSTROM','PER MILLE','PER TEN THOUSAND','PRIME','INCREMENT','DIAMETER','PERCENT','MICRO SIGN')),
 ('superscripts','Superscript & Subscript',block((0x2070,0x209F))|named(BMP,'SUPERSCRIPT','SUBSCRIPT','MODIFIER LETTER SMALL')),
 ('spaces','Invisible & Spacing',{n for n in ALL if category(chr(n))=='Zs'}|block((0x2400,0x243F))),
 ('religion','Religion & Belief',named(SYMBOLS,'CROSS','STAR OF DAVID','STAR AND CRESCENT','YIN YANG','DHARMA','KHANDA','OM SYMBOL','PEACE','MENORAH','PRAYER','PLACE OF WORSHIP','TEMPLE','CHURCH','MOSQUE','SYNAGOGUE','SHRINE','KAABA','ROSARY','FLEUR-DE-LIS','PENTAGRAM','HEXAGRAM','TRIGRAM','HEXAGRAM')|block((0x2630,0x2637),(0x4DC0,0x4DFF))),
 ('alchemy','Alchemy & Esoteric',block((0x1F700,0x1F77F),(0x1D300,0x1D35F))|named(BMP,'PENTAGRAM','HEXAGRAM','TRIGRAM','MONOGRAM','DIGRAM','ASTROLOGICAL','CADUCEUS','HERMES')),
 ('ornaments','Ornaments & Dingbats',block((0x2700,0x27BF),(0x1F650,0x1F67F))|named(BMP,'FLEURON','ORNAMENT','DINGBAT','FLEUR-DE-LIS','BULLET','ROSETTE')),
 ('objects','Office & Objects',block((0x1F4BB,0x1F4FF),(0x1F5A5,0x1F5DC))|named(SYMBOLS,'SCISSORS','PENCIL','PEN','PAPER','ENVELOPE','TELEPHONE','BOOK','FOLDER','FILE','CLIPBOARD','LOCK','KEY','HAMMER','WRENCH','TOOL','BELL','LAMP','CANDLE','CHAIR','BED','DESK','MAGNIFYING')),
 ('cjk','Japanese & CJK Symbols',block((0x3000,0x303F),(0x3040,0x30FF),(0x3100,0x312F),(0x3190,0x31FF),(0x3200,0x33FF),(0xFF01,0xFFEF),(0x1B000,0x1B16F),(0x1F200,0x1F2FF))|{ord(c) for c in MAP_HAN}),
 ('latin','Latin Letters & Accents',{n for n in block((0x41,0x7A),(0xA0,0x24F),(0x1D00,0x1D7F),(0x1E00,0x1EFF),(0x2C60,0x2C7F),(0xA720,0xA7FF),(0xAB30,0xAB6F),(0x10780,0x107BF),(0x1DF00,0x1DFFF)) if category(chr(n)).startswith('L')}),
 # Printable ASCII is already a stable core pack with id ascii.
]
