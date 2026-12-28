const paths:Record<string,string>={
  day:'<circle cx="12" cy="12" r="4"/><path d="M12 2v3m0 14v3M2 12h3m14 0h3M5 5l2 2m10 10 2 2M5 19l2-2M17 7l2-2"/>',
  dusk:'<path d="M2 16h20M4 20h16M6 13a6 6 0 0 1 12 0M12 2v3M3 7l2 2m14 0 2-2"/>',
  night:'<path d="M20.4 15.2A8.9 8.9 0 0 1 8.8 3.6a9 9 0 1 0 11.6 11.6Z"/><path d="M18 2v6m-3-3h6"/>',
  lock:'<rect x="5" y="10" width="14" height="11" rx="1.5"/><path d="M8 10V7a4 4 0 0 1 8 0v3M12 14v3"/>',
  orbit:'<circle cx="12" cy="12" r="4"/><path d="M3 12c0-5 4-9 9-9s9 4 9 9m-5-4 5 4 2-5M21 14c-2 4-5 7-9 7S4 18 3 14m5 3-5-3-1 5"/>',
  compass:'<circle cx="12" cy="12" r="8"/><path d="m12 1 2.2 8.8L23 12l-8.8 2.2L12 23l-2.2-8.8L1 12l8.8-2.2L12 1Z"/><circle cx="12" cy="12" r="1.5"/>',
  map:'<path d="M3 5.5 9 3l6 2.5L21 3v15.5l-6 2.5L9 18.5 3 21zM9 3v15.5M15 5.5V21"/>',
  book:'<path d="M12 5c-2.8-2-5.5-2-9-1v16c3.5-1 6.2-1 9 .5 2.8-1.5 5.5-1.5 9-.5V4c-3.5-1-6.2-1-9 1Zm0 0v15.5M6 8.5l3.2.5M15 9l3-1M6 12l3.2.5M15 12.5l3-1"/>',
  index:'<path d="M4 5h16M4 10h16M4 15h16M4 20h16M2 5h.1M2 10h.1M2 15h.1M2 20h.1"/>',
  search:'<circle cx="10" cy="10" r="6"/><path d="m14.5 14.5 6 6"/>',
  layers:'<path d="m12 3 10 5.5L12 14 2 8.5 12 3Zm10 9.5L12 18 2 12.5m20 4L12 22 2 16.5"/>',
  shape:'<path d="M12 2 22 7.5v9L12 22 2 16.5v-9L12 2Zm0 0v11m10-5.5L12 13 2 7.5m10 5.5v9"/>',
  audio:'<path d="M3 9v6h4l5 4V5L7 9H3Zm13-1c2 2 2 6 0 8m3-11c3 3 3 11 0 14"/>',
  muted:'<path d="M3 9v6h4l5 4V5L7 9H3Zm13 0 5 6m0-6-5 6"/>',
  plus:'<path d="M12 5v14M5 12h14"/>',minus:'<path d="M5 12h14"/>',
  camera:'<path d="M3 6h4l2-3h6l2 3h4v15H3z"/><circle cx="12" cy="13" r="4"/>',
  link:'<path d="M10 13a4 4 0 0 0 6 0l4-4a4 4 0 0 0-6-6l-2 2M14 11a4 4 0 0 0-6 0l-4 4a4 4 0 0 0 6 6l2-2"/>',
  download:'<path d="M12 3v12m-5-5 5 5 5-5M4 16v5h16v-5"/>',
  maximize:'<path d="M8 3H3v5m13-5h5v5M3 16v5h5m13-5v5h-5"/>',
  home:'<circle cx="12" cy="12" r="7"/><path d="M12 1v4m0 14v4M1 12h4m14 0h4"/><circle cx="12" cy="12" r="2"/>',
  castle:'<path d="M3 21V8h2V4h3v4h3V4h2v4h3V4h3v4h2v13H3Zm7 0v-6h4v6M6 11v2m12-2v2"/>',
  flag:'<path d="M5 21V3h15l-4 5 4 5H5"/>',
  cross:'<path d="m5 5 14 14M5 19 19 5"/>',
  chevr:'<path d="m9 18 6-6-6-6"/>',
  arrow:'<path d="M3 12h17m-5-5 5 5-5 5"/>',
  location:'<path d="M12 22S3.5 14 3.5 10a8.5 8.5 0 1 1 17 0C20.5 14 12 22 12 22Z"/><circle cx="12" cy="10" r="3"/>',
  battle:'<path d="m3 3 8 4 8 12-3 2-8-12L3 3Zm18 0-8 4-2 3M8 14l-3 5 3 2 2-3"/>',
  mountain:'<path d="M2 20 9 6l5 7 3-5 5 12H2Zm5-10 2 3 2-3m5 1 1 2 2-1"/>',
  wave:'<path d="M2 7c3-4 5-4 8 0s5 4 8 0 4-3 4-3M2 13c3-4 5-4 8 0s5 4 8 0 4-3 4-3M2 19c3-4 5-4 8 0s5 4 8 0 4-3 4-3"/>',
  help:'<circle cx="12" cy="12" r="9"/><path d="M9 9a3 3 0 1 1 5 2.2c-1.5 1-2 1.8-2 3M12 17h.1"/>',
  shield:'<path d="m12 2 8 3v8c0 4-4 7-8 9-4-2-8-5-8-9V5l8-3Z"/><path d="m12 6 2 4 4 2-4 2-2 4-2-4-4-2 4-2Z"/>',
  route:'<circle cx="5" cy="18.5" r="2.5"/><circle cx="19" cy="5.5" r="2.5"/><path d="M7.5 18.5H14a3.5 3.5 0 0 0 0-7h-4a3 3 0 0 1 0-6h6.5"/>',
  play:'<path d="M8 4.5 20 12 8 19.5V4.5Z" fill="currentColor" stroke="none"/>',
  pause:'<path d="M8 5v14M16 5v14" stroke-width="3"/>',
  previous:'<path d="m15.5 6-6 6 6 6"/><path d="M5 5v14"/>',
  next:'<path d="m8.5 6 6 6-6 6"/><path d="M19 5v14"/>',
  replay:'<path d="M3 10a9 9 0 1 1 2 8M3 4v6h6"/>',
  stop:'<path d="M6 6h12v12H6z" fill="currentColor" stroke="none"/>',
  scroll:'<path d="M6 3H19a2 2 0 0 1 2 2v12H8a3 3 0 0 0-3 3V5a2 2 0 0 1 2-2Zm2 14h13v2a2 2 0 0 1-2 2H8a2 2 0 1 1 0-4ZM9 7h8M9 10h8M9 13h5"/>',
  feather:'<path d="M3 21 17 7m-7 7-1-6C12 2 18 2 22 2c0 4-1 10-6 13l-6-1Z"/>'
};
export function icon(id:string,cls='') {return `<svg class="icon ${cls}" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.55" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths[id]??paths.location}</svg>`}

/** Sculpted brass variants for the atlas' principal controls, not for inline
 * utility glyphs. Geometry is authored SVG so it remains crisp at any DPI. */
const relief:Record<string,[string,string]> = {
 compass:['<circle cx="12" cy="12" r="9.1"/><path d="M12 1.6 14.2 9.8 22.4 12 14.2 14.2 12 22.4 9.8 14.2 1.6 12 9.8 9.8Z"/>','<circle cx="12" cy="12" r="6.8"/><path d="M12 4v4m0 8v4M4 12h4m8 0h4M12 4l1 7-1 1-1-1Z"/><circle cx="12" cy="12" r="1.5"/>'],
 map:['<path d="M2.2 5.2 9 2.9l6.1 2.4 6.7-2.1v15.5l-6.7 2.3L9 18.9l-6.8 2.2Z"/>','<path d="M9 4v13.9m6.1-11.8v13.2M4.7 13l2-3 2.4 2.3 2.3-2.5 3.7 3.4 4.1-4.4M5.6 16.1l2.4-.7m8.8 1.5 3-1"/>'],
 book:['<path d="M1.7 4.5Q6.8 2.4 12 5.2 17.2 2.4 22.3 4.5v15.2q-5.5-1.8-10.3 1Q7.2 17.9 1.7 19.7Z"/>','<path d="M12 5.3v14m-7.7-11.4 5.2 1.3m-5.2 2.2 5.2 1.4m-5.2 2 5.2 1.3m5-7 5.3-1.3m-5.3 4.9 5.3-1.4m-5.3 4.8 5.3-1.3"/>'],
 index:['<path d="M4 2.6h13.5v18.8H4Z"/><path d="M17.5 5.4H21v3.2h-3.5m0 3.2H21v3.3h-3.5m0 3H21v3h-3.5"/>','<path d="M7 6.2h7.4M7 9.8h7.4M7 13.5h7.4M7 17h4.7m-3.9 4.1V3"/>'],
 route:['<path d="M3.1 3h15.6a2.8 2.8 0 0 1 2.7 2.8v14.5H6.6A3.2 3.2 0 0 1 3.1 17Z"/>','<path d="M6.4 8.2c5.1-3 3.1 4.7 8.1 3.1s5.3 4.2.2 5.5"/><circle cx="6.2" cy="8.3" r="1.1"/><circle cx="14.7" cy="16.8" r="1.2"/><path d="m16.2 6 2.9 2.7m0-2.8-2.9 2.8"/>'],
 mountain:['<path d="M1.7 20.6 9.2 5l5.2 8.2 3.1-6.2 4.8 13.6Z"/>','<path d="m5.8 11.7 3.4-6.6 3.2 5.1-2.5 1.6-.8-2.3-1.3 2.5ZM15.7 10.5l1.8-3.5 1.7 4.3-1.8-.9M6 20.3l3.3-8.1m5.3 8.2 1.8-7"/>'],
 layers:['<path d="m12 2.4 10 5.4L12 13.1 2 7.8Z"/><path d="m2.2 11.8 9.8 5.4 9.8-5.4v3L12 20l-9.8-5.2Z"/>','<path d="m5.6 7.9 6.4-3.4 6.1 3.3-6.1 3.3ZM4 16.9l8 4.2 8-4.2"/>'],
 lock:['<path d="M5.8 10V7.5a6.2 6.2 0 0 1 12.4 0V10h2v11.2H3.8V10Zm3 0h6.4V7.5a3.2 3.2 0 0 0-6.4 0Z"/>','<path d="M5.6 12.4h12.8v6.7H5.6Z"/><circle cx="12" cy="14.3" r="1.5"/><path d="M12 15.8v2.1"/>'],
 orbit:['<circle cx="12" cy="12" r="4.8"/><path d="M2.5 11.7A9.6 9.6 0 0 1 19.8 6.3l1.7-2v6.3l-6.2-.4 2-1.7A6.5 6.5 0 0 0 5.6 12ZM21.5 12.4A9.6 9.6 0 0 1 4.2 17.8l-1.7 2.1v-6.4l6.2.4-2 1.7A6.5 6.5 0 0 0 18.4 12Z"/>','<ellipse cx="12" cy="12" rx="2.2" ry="4.1"/><path d="M8 12h8"/>'],
 day:['<circle cx="12" cy="12" r="5.6"/><path d="M12 1.4 13.3 4.5 10.7 4.5ZM12 22.6 10.7 19.5 13.3 19.5ZM1.4 12l3.1-1.3v2.6ZM22.6 12l-3.1 1.3v-2.6ZM4.5 4.5l3.2 1.3-1.9 1.9ZM19.5 19.5l-3.2-1.3 1.9-1.9ZM19.5 4.5l-1.3 3.2-1.9-1.9ZM4.5 19.5l1.3-3.2 1.9 1.9Z"/>','<circle cx="12" cy="12" r="3.8"/>'],
 dusk:['<path d="M4.5 14a7.5 7.5 0 0 1 15 0H4.5ZM2 16h20v2.3H2Zm3 4h14v1.5H5Z"/><path d="M12 1.5 13.2 4.4h-2.4ZM3 6l3 1.3-1.7 1.8ZM21 6l-1.3 3.1L18 7.3Z"/>','<path d="M6.4 13.8a5.6 5.6 0 0 1 11.2 0"/>'],
 night:['<path d="M20.7 16.5A9.8 9.8 0 0 1 7.5 3.3 9.8 9.8 0 1 0 20.7 16.5Z"/><path d="m17.7 2 1.2 3 2.9 1.1-2.9 1.2-1.2 3-1.1-3-3-1.2 3-1.1Z"/>','<path d="M6.9 7.8c-1.2 4.7 2.1 9.2 6.8 10.4"/>'],
 audio:['<path d="M2.5 9.3h4.2L14 4.6v14.8l-7.3-4.7H2.5Z"/>','<path d="M17 7.3c2 1.8 2 7.6 0 9.4m3.1-12.2c3.2 3.1 3.2 12 0 15M7 10v4"/>'],
 muted:['<path d="M2.5 9.3h4.2L14 4.6v14.8l-7.3-4.7H2.5Z"/>','<path d="M17 8.5 22 15.5m0-7-5 7M7 10v4"/>'],
 camera:['<path d="M2.2 6.7h5.1L9.5 4h5L17 6.7h4.8v13.6H2.2Z"/><circle cx="12" cy="13.6" r="5.2"/>','<circle cx="12" cy="13.6" r="3.6"/><path d="M4.3 9.2h2m10 0h3.1M12 10.5l-2.6 3.1 2.6 3.1 2.6-3.1Z"/>'],
 home:['<circle cx="12" cy="12" r="8.3"/><path d="M12 1.8 14 9.8 22.2 12 14 14.2 12 22.2 10 14.2 1.8 12 10 9.8Z"/>','<circle cx="12" cy="12" r="4.4"/><circle cx="12" cy="12" r="1.4"/>'],
 plus:['<path d="M9.8 3.2h4.4v6.6h6.6v4.4h-6.6v6.6H9.8v-6.6H3.2V9.8h6.6Z"/>','<path d="M11.7 5.1v6.6H5.1m6.6 0h7.2m-7.2 0v7.2"/>'],
 minus:['<path d="M3.2 9.4h17.6v5.2H3.2Z"/>','<path d="M5.1 11.5h13.8"/>'],
 maximize:['<path d="M2.7 3h7v3H5.7v4h-3ZM21.3 3v7h-3V6h-4V3ZM2.7 21v-7h3v4h4v3ZM21.3 21h-7v-3h4v-4h3Z"/>','<path d="M5.7 6 9 9m9.3-3L15 9M5.7 18 9 15m9.3 3L15 15"/>'],
 shield:['<path d="M12 1.8 21 5v8.5c0 3.6-4.9 7.1-9 9-4.1-1.9-9-5.4-9-9V5Z"/>','<path d="M12 4.4 18.7 6.8v6.5c0 2.7-3.3 5.4-6.7 7-3.4-1.6-6.7-4.3-6.7-7V6.8ZM12 6.7 13.3 10.5 17 12l-3.7 1.5-1.3 3.8-1.3-3.8L7 12l3.7-1.5Z"/>'],
 shape:['<path d="M12 1.9 22 7.4v9.2L12 22.1 2 16.6V7.4Z"/>','<path d="M12 2.5v10.3m10-5.4-10 5.4L2 7.4m10 5.4v8.7M7.1 5l9.8 5.5"/>']
}
let glyphUid=0
export function metalIcon(id:string,cls=''){
 const geometry=relief[id];if(!geometry)return icon(id,cls);
 const uid='metalGlyph'+(++glyphUid);
 return `<svg class="icon metal-icon ${cls}" width="24" height="24" viewBox="0 0 24 24" aria-hidden="true"><defs><linearGradient id="${uid}" x1="0" y1="0" x2=".6" y2="1"><stop offset="0%" stop-color="#f9e6ab"/><stop offset="40%" stop-color="#c9a56a"/><stop offset="72%" stop-color="#98713f"/><stop offset="100%" stop-color="#e9cb87"/></linearGradient></defs><g fill="url(#${uid})" stroke="#25170d" stroke-width=".66" stroke-linejoin="round">${geometry[0]}</g><g fill="none" stroke="#704c28" stroke-width=".83" stroke-linecap="round" stroke-linejoin="round">${geometry[1]}</g></svg>`
}
