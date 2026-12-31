# Saves the painted coats that tools/dogs.mjs left in /tmp as pictures.
import sys,numpy as np
from PIL import Image
for n in sys.argv[1:] or ['monty','toka','moomoo','toby','totcho']: Image.fromarray(np.fromfile(f'/tmp/{n}.rgb',np.uint8).reshape(1024,1024,3)).save(f'{__file__.rsplit("/",2)[0]}/public/cats/{n}.webp',quality=84,method=6)
