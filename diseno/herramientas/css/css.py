import re
from pathlib import Path
def F(m):
    a,b=[float(x)/16 for x in m.group(1).split(',')]
    s=(b-a)/1560*1600; base=a-s*.225
    return f'clamp({a:g}rem, {base:.4f}rem + {s:.4f}vw, {b:g}rem)'
src=Path(__file__).with_name('src.css').read_text()
vars_=re.findall(r'(--[\w-]+): F\(([^)]*)\)',src)
src=re.sub(r'F\(([^)]*)\)',F,src)
src=src.replace('/*MAXIMOS*/','\n    '.join(f'{n}: {float(v.split(",")[1])/16:g}rem;' for n,v in vars_))
# Navegadores anteriores a 2022: svh y lvh pasan por una variable que vale vh si no existen, y mask-image lleva prefijo
src=re.sub(r'(?<![\w.])(-?\.?\d+\.?\d*)([sl])vh\b',lambda m:f'var(--{m[2]}vh)' if m[1]=='1' else f'calc({m[1]} * var(--{m[2]}vh))',src)
src=src.replace('/*ALTOS*/','--svh: 1vh; --lvh: 1vh;\n}\n@supports (height: 1svh) {\n  :root { --svh: 1svh; --lvh: 1lvh; }')
src=re.sub(r'(?<![\w-])(mask-image:[^;{}]+;)',r'-webkit-\1 \1',src)
Path('sitio/css/sitio.css').write_text(src)
