"""Rebuild the optimised assets from the artwork in this directory.

From the project root: python artwork/export.py (Pillow, NumPy, CairoSVG).
"""

from io import BytesIO
from pathlib import Path
import re

import numpy as np
from cairosvg import svg2png
from PIL import Image, ImageDraw, ImageFilter, ImageEnhance

source = Path('artwork')
brand = Path('public/brand')
web = Path('public/images')
web.mkdir(exist_ok=True)
logo = (brand/'xpert.svg').read_text()


def export(name, image, quality=86):
    image.save(web/(name + '.webp'), quality=quality, method=6)


def badge(svg, width=1440, height=432):
    data = svg2png(bytestring=svg.encode(), output_width=width, output_height=height)
    return Image.open(BytesIO(data))


light = logo.replace('#fff', '#081d37').replace('#f5f9ff', '#102542').replace('#afc1d8', '#183659').replace('#b1c1d4', '#244068').replace('#17adff', '#007ce7')
mono = re.sub('fill="[^"]+"', 'fill="#05080e"', logo)
for name, markup in [('xpert',logo), ('xpert-on-light',light), ('xpert-mono',mono)]:
    if name != 'xpert':
        (brand/(name+'.svg')).write_text(markup)
    badge(markup).save(brand/(name+'.png'))

mark = badge((brand/'mark.svg').read_text(),1024,1024)
mark.save(brand/'mark.png')
avatar = Image.new('RGB', (1024,1024),'#05080e')
icon = mark.resize((810,810), Image.Resampling.LANCZOS)
avatar.paste(icon, (107,156),icon)
avatar.save(brand/'social.png')
avatar.resize((180,180),Image.Resampling.LANCZOS).save(brand/'apple-touch.png')

# Number plate position, usable width and perspective.
plates = {
    'saloon': (330,421,108,-1.4),
    'taxi': (355,429,110,-2.5),
    'suv': (413,430,88,-2.3),
    'rear': (1054,353,91,-.4),
}

# Depth varies from the nearest corner of the bonnet to the rear axle.
# Heights then ramp back up along the road into the foreground.
profiles = {
    'saloon': (546,470,[(186,495),(194,372),(232,317),(299,280),(489,253),(618,189),(693,175),(861,173),(954,203),(1019,258),(1066,314),(1074,404),(1043,472),(959,474),(785,543),(705,551),(266,522)],[(0,170),(214,195),(353,222),(596,226),(737,192),(1003,104),(1280,70)]),
    'taxi': (528,453,[(199,461),(202,361),(243,302),(344,261),(504,244),(645,162),(686,151),(708,120),(791,119),(807,149),(911,167),(1003,256),(1044,288),(1060,348),(1027,441),(959,452),(763,527),(692,529),(260,500)],[(0,172),(236,195),(370,222),(579,226),(722,189),(991,99),(1280,70)]),
    'suv': (537,480,[(287,464),(294,368),(335,297),(461,268),(545,200),(579,185),(779,181),(873,198),(931,253),(959,327),(956,413),(929,473),(879,476),(756,528),(685,533),(326,505)],[(0,150),(282,190),(458,222),(590,224),(712,189),(927,113),(1280,70)])
}


def grade_car(car, name):
    nearest, rear, outline, depths = profiles[name]
    y,x = np.ogrid[:720,:1280]
    matte = Image.new('L',car.size)
    ImageDraw.Draw(matte).polygon(outline,255)
    # Push the depth transition outside of the bodywork to protect the silhouette.
    expanded = matte.resize((320,180)).filter(ImageFilter.MaxFilter(11)).resize(car.size)
    depth_blend = np.asarray(expanded.filter(ImageFilter.GaussianBlur(23)))/255.
    floor = np.interp(y, [0,320,357,rear,nearest,720],[37,12,22,107,191,250])
    vehicle = np.interp(x, *zip(*depths))-np.interp(y,[138,195,300,379,545],[100,76,22,0,9])
    depth = floor*(1-depth_blend) + depth_blend*vehicle
    depth_image = Image.fromarray(depth.clip(0,255).astype('uint8'))
    depth_image.resize((320,180),Image.Resampling.BILINEAR).save(web/(name+'-depth.png'),optimize=True)
    result = np.array(car,dtype=float)/255.
    result = result**.95
    result *= np.array([.97,1.016,1.08])
    blend = np.asarray(matte.filter(ImageFilter.GaussianBlur(25)))/255.
    glow = np.exp(-((x-565)**2/(460**2) + (y-262)**2/(145**2)))*(1-blend)
    result += glow[:,:,None]*[.005,.064,.129]
    if name=='saloon':
        # Cool silver highlights and a narrow bloom across the headlamps.
        result += (.14*blend[:,:,None]*result)
        for cx,cy in [(201,345),(550,348),(615,345)]:
            light = np.exp(-((x-cx)**2/125**2 + (y-cy)**2/3**2))*.47
            light += np.exp(-((x-cx)**2/62**2 + (y-cy)**2/28**2))*.5
            result += light[:,:,None]*[.04,.155,.21]
    return Image.fromarray((result.clip(0,1)*255).astype('uint8'))


for name, (cx,cy,w,tilt) in plates.items():
    image = Image.open(source/(name+'.png')).convert('RGB')
    if name in profiles:
        image = grade_car(image,name)
    wordmark = badge(logo).resize((w,round(w*.255)), Image.Resampling.LANCZOS)
    wordmark = wordmark.rotate(tilt, resample=Image.Resampling.BICUBIC, expand=True)
    image.paste(wordmark, (cx-wordmark.width//2,cy-wordmark.height//2),wordmark.getchannel('A').point(lambda x:x*.94))
    export(name,image,93 if name=='saloon' else 89)
    if name == 'saloon':
        sharing = image.crop((0,24,1280,696)).resize((1200,630),Image.Resampling.LANCZOS)
        sharing = ImageEnhance.Brightness(sharing).enhance(.89)
        sign = badge(logo).resize((255,76),Image.Resampling.LANCZOS)
        sharing.paste(sign,(44,37),sign)
        sharing.save(brand/'sharing.jpg',quality=90)

for name in ['interior','road','support']:
    export(name, Image.open(source/(name+'.png')).convert('RGB'))

# Icons have consistent optical height, including the reflection.
sheet = Image.open(source/'objects.png').convert('RGB')
for name,rect in {
    'replacement': (91,65,439,352),
    'like-for-like': (462,50,808,337),
    'taxi-hire': (837,53,1185,340),
    'private-hire': (94,360,442,647),
    'claims': (466,337,814,661),
    'clipboard': (829,335,1177,653),
}.items():
    item = sheet.crop(rect)
    item = ImageEnhance.Color(item).enhance(1.32)
    pixels = np.array(item,dtype=float)
    pixels[-40:] *= np.linspace(1,0,40)[:,None,None]
    image = Image.fromarray((pixels*[.93,1.18,1.23]).clip(0,255).astype('uint8'))
    export('icon-'+name,image.resize((232,round(item.height*2/3)),Image.Resampling.LANCZOS),93)