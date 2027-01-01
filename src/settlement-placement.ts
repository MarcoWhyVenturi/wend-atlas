import settlementGlyphs from './settlement-glyphs.json'

// Author-coordinate model preference, separate from the printed 2D record.
export const sourceRegisteredModels=new Set<string>(['psd-142','psd-148','psd-152','psd-156','psd-166','psd-174','psd-159','psd-140','psd-153','psd-135','psd-163','psd-150','psd-143','psd-133','psd-134','psd-160','psd-170','psd-154','psd-144','psd-182','psd-139','psd-164','psd-180','psd-179','psd-165','psd-176','psd-177','psd-141','psd-181','psd-173','psd-131','psd-132','psd-145','psd-146','psd-147','psd-138','psd-151','psd-178','psd-137','psd-161','psd-162','psd-171','psd-175','psd-155','psd-157','psd-158','psd-168'])
export const sourceGlyphRect=(id:string)=>(settlementGlyphs as Record<string,number[]>)[id]
// The Zerut Emarit glyph overlaps actual seawater; this surveyed dry point lies inside the same source symbol. No coast pixels are changed.
export const surveyedDryGlyphAnchors:Record<string,[number,number]>={'psd-175':[0.5227568333333333,0.24866144981335547]}
export function preferredModelAnchor(id:string):[number,number]|undefined{const g=sourceGlyphRect(id);if(!g||!sourceRegisteredModels.has(id))return;return surveyedDryGlyphAnchors[id]??[g[0]+g[2]/2,g[1]+g[3]/2]}
