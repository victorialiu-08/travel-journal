import sys,os;sys.path.insert(0,'.')
from art3 import D
os.makedirs('svg',exist_ok=True)
F='<filter id="w" filterUnits="userSpaceOnUse" x="-10" y="-10" width="260" height="240"><feTurbulence type="fractalNoise" baseFrequency=".018" numOctaves="2" seed="4"/><feDisplacementMap in="SourceGraphic" scale="3" xChannelSelector="R" yChannelSelector="G"/></filter>'
for k,b in D.items():open(f'svg/{k}.svg','w').write(f'<svg xmlns="http://www.w3.org/2000/svg" width="240" height="220" viewBox="-6 -6 252 232"><defs>{F}</defs><g filter="url(#w)" stroke-linecap="round" stroke-linejoin="round">{b}</g></svg>')
print(len(D))
