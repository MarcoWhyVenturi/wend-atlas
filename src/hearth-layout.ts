/** Cold Hearth is on the north side of its original road. The settlement
 * graphic is exact; the small cluster is clear of the carriageway. */
export const hearthScale=.82*1.06
export const hearthShiftZ=-.22/hearthScale
export const hearthPad={id:'winter-hamlet',x:0,z:hearthShiftZ,w:.66/hearthScale,d:.62/hearthScale}
export const hearthApproach={id:hearthPad.id,points:[[0,.09],[0,.247]] as [number,number][],half:.045}
