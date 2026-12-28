"""Native regional civic limestone architecture based on the existing Asaliy painting.
Built with original WEND mesh primitives and surface maps; no external geometry."""
from pathlib import Path
import sys, os
sys.path.insert(0,str(Path(__file__).resolve().parent))
from build_honar_modules import *

def arcade(m,w,y,z,n,h=.31):
    pitch=w/n
    for i in range(n+1):
        x=-w*.5+i*pitch; m.box('stone',(x,y,z+h*.48),(.059,.075,h*.96))
        m.box('trim',(x,y,z+.024),(.085,.092,.036))
        m.box('trim',(x,y,z+h-.035),(.084,.09,.036))
    for i in range(n):m.arch('trim',-w*.5+(i+.5)*pitch,y-.026,z+.032,pitch*.66,h*.87,.032)
    m.box('stone',(0,y,z+h+.055),(w+.08,.16,.085))
    m.box('trim',(0,y,z+h+.108),(w+.11,.19,.027))

def cornices(m,w,d,z):
    m.box('trim',(0,0,z),(w+.06,d+.06,.032))
    for x in (-1,1):
        for y in (-1,1):
            m.box('trim',(x*w*.47,y*d*.47,z-.15),(.066,.066,.31))

def civic_house():
    m=Model('Asaliy civic townhouse');w=.81;d=.69;m.base(w,d)
    m.box('stone',(0,0,.39),(w,d,.58))
    m.box('stone',(0,0,.80),(w,d,.24))
    cornices(m,w,d,.63);cornices(m,w,d,.93)
    m.door(0,-d*.51,.11,.20,.33)
    for x in [-.25,.25]:m.window(x,-d*.51,.20,.115,.235)
    for x in [-.25,0,.25]:m.window(x,-d*.51,.70,.11,.18)
    for side in [-1,1]:
        m.side_window(side*w*.51,.05,.27,.15,.23,side)
        m.side_window(side*w*.51,-.02,.70,.12,.18,side)
    # The tall limestone frontage has its own stepped parapet and three
    # distinct lancets, rather than a northern half-timbered gable.
    m.gable(w,d,.955,.27,'roof')
    for i in range(5):
        z=.96+(2-abs(2-i))*.058
        m.box('trim',((i-2)*.16,-d*.53,z),(.164,.085,.14))
        m.box('stone',((i-2)*.16,-d*.55,z+.075),(.179,.092,.026))
    m.window(0,-d*.58,.955,.12,.13,False)
    m.chimney(.27,.17,1.00)
    return m

def guild_arcade():
    m=Model('Asaliy artisan arcade');w=.92;d=.72;m.base(w,d)
    m.box('stone',(0,.05,.35),(w,d-.10,.50))
    cornices(m,w,d-.10,.60)
    m.door(-.20,-d*.37,.12,.22,.32)
    m.window(.20,-d*.37,.20,.14,.23)
    for side in [-1,1]:m.side_window(side*w*.51,.08,.22,.17,.25,side)
    m.gable(w,d-.10,.63,.22,'roof',0,.05)
    arcade(m,.75,-d*.66,.10,3,.32)
    m.box('paving',(0,-d*.57,.06),(.88,.35,.07))
    # Open arched market portico, roof and work surface behind the pillars.
    m.box('roof',(0,-d*.63,.55),(.88,.28,.038))
    for x in [-.27,.27]:
        m.box('wood',(x,-d*.47,.17),(.18,.13,.06))
        m.box('cloth blue',(x,-d*.47,.206),(.16,.12,.012))
    m.chimney(-.29,.19,.67)
    return m

if __name__=='__main__':
    build_and_render([civic_house(),guild_arcade()],'WEND-asaliy-district-modules','Asaliy limestone sunlight')
