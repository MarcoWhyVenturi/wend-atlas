"""Produce physically readable emboss masks from the user's exact crest art.
The original 13 crest textures remain byte-for-byte untouched. Authored region
colors are used to separate the actual heraldic motif from the enamel field.
Masks are interpretive sculptural height only, not altered illustrations.
"""
from pathlib import Path
import numpy as np
from PIL import Image,ImageDraw,ImageFilter
from scipy.ndimage import gaussian_filter,distance_transform_edt
ROOT=Path(__file__).resolve().parents[1];SRC=ROOT/'public/map/3d/crests';OUT=ROOT/'public/map/3d/crest-relief';OUT.mkdir(exist_ok=True,parents=True);ENAMEL=ROOT/'public/map/3d/crest-enamel';ENAMEL.mkdir(exist_ok=True,parents=True);N=256
base=[(.27,.42),(.72,.42),(.25,.55),(.75,.55),(.33,.73),(.65,.73)]
samples={
 'psd-64':[(.29,.42),(.69,.42),(.26,.53),(.74,.53)],
 'psd-65':[(.51,.37),(.25,.57),(.75,.57),(.49,.87)],
 'psd-66':[(.31,.41),(.69,.41),(.26,.58),(.74,.58),(.48,.90)],
 'psd-67':[(.29,.45),(.71,.45),(.26,.61),(.74,.62)],
 'psd-68':[(.26,.39),(.74,.39),(.25,.61),(.48,.90)],
 'psd-69':[(.29,.40),(.72,.40),(.26,.55),(.74,.55),(.39,.78),(.61,.78)],
 'psd-70':[(.28,.40),(.72,.40),(.25,.58),(.75,.58),(.45,.86)],
 'psd-71':[(.28,.40),(.72,.40),(.25,.62),(.75,.62),(.40,.78),(.60,.78)],
 'psd-72':[(.28,.42),(.72,.42),(.25,.60),(.75,.60),(.46,.83),(.56,.83)],
 'psd-73':[(.29,.43),(.71,.43),(.29,.60),(.71,.60),(.37,.75),(.62,.75)],
 'psd-74':[(.29,.41),(.71,.41),(.25,.60),(.75,.60)],
 'psd-76':[(.29,.41),(.71,.41),(.25,.58),(.75,.58),(.47,.86)],
 'supp-irvainen-shield':[(.27,.42),(.73,.42),(.25,.61),(.75,.61),(.48,.87)]}
def smooth(a,b,x):t=np.clip((x-a)/(b-a),0,1);return t*t*(3-2*t)
mask=Image.new('L',(N,N));d=ImageDraw.Draw(mask);poly=[(.171,.34),(.24,.30),(.35,.285),(.50,.272),(.65,.285),(.76,.30),(.829,.34),(.813,.55),(.73,.75),(.62,.88),(.50,.975),(.38,.88),(.27,.75),(.187,.55)];d.polygon([(int(x*N),int(y*N)) for x,y in poly],fill=255)
inside=np.asarray(mask)>0;edge=distance_transform_edt(inside);fade=smooth(3,13,edge)
for p in sorted(SRC.glob('*.png')):
 a=np.asarray(Image.open(p).convert('RGBA').resize((N,N),Image.Resampling.LANCZOS));rgb=a[:,:,:3].astype('float32')
 # Smoothed pigment values suppress brush-texture speckles while preserving outlines.
 blur=gaussian_filter(rgb,(1.5,1.5,0));bg=[]
 for x,y in samples.get(p.stem,base):
  X=round(x*(N-1));Y=round(y*(N-1));patch=blur[Y-3:Y+4,X-3:X+4,:];bg.append(np.median(patch.reshape(-1,3),axis=0))
 dist=np.min(np.stack([np.sqrt(((blur-c)**2*np.array([.31,.50,.19])).sum(2)) for c in bg]),axis=0)
 height=smooth(10,34,dist)
 if p.stem in ('supp-irvainen-shield','psd-73'):
  # Their enamel backgrounds are strongly colored; grey-pigment separation
  # prevents a stripe boundary from becoming an embossed false emblem.
  saturation=blur.max(2)-blur.min(2);lum=blur@np.array([.2126,.7152,.0722])
  grey=(1-smooth(24,58,saturation))*smooth(48,99,lum)
  if p.stem=='supp-irvainen-shield':height=np.maximum(height*.40,grey)
  else:height*=grey
 if p.stem=='psd-72':
  yy,xx=np.mgrid[0:N,0:N];height*=1-(1-smooth(2,7,abs(xx-N*.5)))*smooth(N*.72,N*.79,yy)
 height=height*fade*(a[:,:,3]>100);height=gaussian_filter(height,1.25)
 # A thin engraved lip on the original motif boundaries, no new imagery.
 height=np.clip(height*.84+np.maximum(0,height-gaussian_filter(height,2.8))*.45,0,1)
 Image.fromarray(np.round(height*255).astype('uint8'),'L').save(OUT/p.name,optimize=True)
 # Original colors and alpha, deliberately not re-generated or re-interpreted:
 # high-resolution sampling plus restrained sharpening to preserve the exact
 # insignia, suitable for the enlarged rotating 3D model.
 original=Image.open(p).convert('RGBA').resize((512,512),Image.Resampling.LANCZOS)
 rgb=original.convert('RGB').filter(ImageFilter.UnsharpMask(radius=1.1,percent=118,threshold=3))
 rgb.putalpha(original.getchannel('A'));rgb.save(ENAMEL/(p.stem+'.webp'),quality=94,method=6)
 print(p.stem,'raised fraction',round(float((height>.45).sum()/max(1,inside.sum())),3))
