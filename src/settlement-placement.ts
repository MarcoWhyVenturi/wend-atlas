import settlementGlyphs from './settlement-glyphs.json'

// Author-coordinate model preference, separate from the printed 2D record.
export const sourceRegisteredModels=new Set<string>(['psd-142','psd-148','psd-152','psd-156','psd-166','psd-174','psd-159','psd-140','psd-153','psd-135','psd-163','psd-150','psd-143','psd-133','psd-134','psd-160','psd-170','psd-154','psd-144','psd-182','psd-139','psd-164','psd-180','psd-179','psd-165','psd-176','psd-177','psd-141','psd-181','psd-173','psd-131','psd-132','psd-145','psd-146','psd-147'])
export const sourceGlyphRect=(id:string)=>(settlementGlyphs as Record<string,number[]>)[id]
export function preferredModelAnchor(id:string):[number,number]|undefined{const g=sourceGlyphRect(id);if(!g||!sourceRegisteredModels.has(id))return;return [g[0]+g[2]/2,g[1]+g[3]/2]}
