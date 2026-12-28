# WEND — real fixture lighting and adaptive natural detail (0.48)
The wide strategic map retains warm town illumination. At close zoom this abstract glow is softened, and up to two bounded local three-dimensional point lights are attached to the actual glazed lantern or window geometry of the nearest visible settlement. In Seismit and Vigerval the lantern fixtures are explicitly identified before batching. A warm point source illuminates actual meshes, not a painted central spotlight. Day, economy graphics and 2D disable the local lights. Windows retain their existing emissive surfaces and animated banners remain independent.
 
Near-region source-derived tree detail now has two levels. Medium distance uses the 9,500-triangle broadleaf model (2,550 spatially balanced leaf cards) and 12,510-triangle combined three-variant pine kit; deep zoom retains all original high-detail source meshes. Source CC0 rights and exact model hashes are separately documented. A 25× real woodland scene fell from 4,199,791 to 2,731,931 render triangles, approximately 35%, with no change to the underlying tree locations or 2D map. These are renderer geometry counts, not a claim about a particular GPU's frame rate.
 
The dedicated actual browser regression verifies two Seismit fixtures, day/night and 2D behavior, both medium levels, geometry budgets and absence of shader errors.

![Real local night lighting](v48-seismit-night.webp)
![Real medium LOD woodland](v48-woodland-medium.webp)
