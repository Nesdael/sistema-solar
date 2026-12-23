"""Pasa a OBJ las formas de Didymos y Dimorphos (núcleos DSK de la misión DART, NAIF/NASA).
pip install spiceypy ·  python scripts/dsk-to-obj.py [carpeta]   (por defecto, .assets-raw)"""
import os, sys, urllib.request
import spiceypy as spice

RAW = sys.argv[1] if len(sys.argv) > 1 else '.assets-raw'
URL = 'https://naif.jpl.nasa.gov/pub/naif/pds/pds4/dart/dart_spice/spice_kernels/dsk/'
os.makedirs(RAW, exist_ok=True)
for body, name in {'didymos': 'didymos_g_04657mm_spc_0000n00000_v003.bds', 'dimorphos': 'dimorphos_g_00972mm_spc_0000n00000_v004.bds'}.items():
    bds = os.path.join(RAW, body + '.bds')
    if not os.path.exists(bds):
        urllib.request.urlretrieve(URL + name, bds)
    h = spice.dasopr(bds)
    d = spice.dlabfs(h)
    nv, nf = spice.dskz02(h, d)
    with open(os.path.join(RAW, body + '.obj'), 'w') as f:
        f.writelines('v %.7f %.7f %.7f\n' % tuple(v) for v in spice.dskv02(h, d, 1, nv))
        f.writelines('f %d %d %d\n' % tuple(p) for p in spice.dskp02(h, d, 1, nf))
    spice.dascls(h)
    print(body, nv, nf)
