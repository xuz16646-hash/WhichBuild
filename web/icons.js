/* Inline UI glyphs and stylised, locally drawn project pictograms. */
globalThis.icon = (function () {
  const paths={
    star:'<path d="m12 2.6 3 6.1 6.8 1-4.9 4.8 1.15 6.7L12 18l-6.05 3.2 1.15-6.7-4.9-4.8 6.8-1Z"/>',
    compare:'<rect x="2.5" y="4" width="7" height="16" rx="2"/><rect x="14.5" y="4" width="7" height="16" rx="2"/>',
    table:'<rect x="2" y="3" width="20" height="18" rx="2"/><path d="M2 9h20M2 15h20M9 9v12"/>',
    book:'<path d="M12 6c-3-2.5-6-2.5-10-1v14c4-1.5 7-1.5 10 1 3-2.5 6-2.5 10-1V5c-4-1.5-7-1.5-10 1v14"/>',
    globe:'<circle cx="12" cy="12" r="9.5"/><ellipse cx="12" cy="12" rx="4.3" ry="9.5"/><path d="M3 12h18"/>',
    down:'<path d="m6 9 6 6 6-6"/>',
    moon:'<path d="M21 13.4A9.2 9.2 0 1 1 10.6 3 7.6 7.6 0 0 0 21 13.4Z"/>',
    sun:'<circle cx="12" cy="12" r="4"/><path d="M12 1v2m0 18v2M1 12h2m18 0h2M4 4l1.5 1.5m13 13L20 20M4 20l1.5-1.5m13-13L20 4"/>',
    close:'<path d="M6 6l12 12M18 6 6 18"/>',
    search:'<circle cx="10.5" cy="10.5" r="7.25"/><path d="m16 16 5 5" stroke-width="2.3"/>',
    grid:'<rect x="3" y="3" width="7" height="7" rx="1.4"/><rect x="14" y="14" width="7" height="7" rx="1.4"/><rect x="3" y="14" width="7" height="7" rx="1.4"/><rect x="14" y="3" width="7" height="7" rx="1.4"/>',
    github:'<path fill="currentColor" stroke="none" d="M12 .5a11.8 11.8 0 0 0-3.73 23c.59.1.8-.26.8-.57v-2.21c-3.27.72-3.96-1.4-3.96-1.4-.54-1.37-1.32-1.74-1.32-1.74-1.07-.73.08-.72.08-.72 1.19.08 1.81 1.22 1.81 1.22 1.05 1.81 2.76 1.28 3.44.98.11-.77.42-1.28.76-1.58-2.62-.3-5.38-1.31-5.38-5.84 0-1.29.46-2.35 1.22-3.18-.12-.3-.53-1.5.12-3.14 0 0 .99-.32 3.24 1.21A11.2 11.2 0 0 1 12 6.13c1.01 0 2.01.13 2.95.4 2.25-1.53 3.24-1.21 3.24-1.21.65 1.64.25 2.84.12 3.14.76.83 1.22 1.89 1.22 3.18 0 4.54-2.77 5.54-5.4 5.83.43.37.8 1.1.8 2.22v3.24c0 .31.21.68.81.56A11.8 11.8 0 0 0 12 .5Z"/>',
    download:'<path d="M12 3v12m-5-5 5 5 5-5M4 15v5h16v-5"/>',
    check:'<circle cx="12" cy="12" r="9.5"/><path d="m7.5 12 3 3 6-6"/>',
    unknown:'<rect x="2" y="3" width="20" height="14" rx="2"/><path d="M12 17v4m-4 0h8"/>',
    windows:'<path fill="#1985ef" stroke="none" d="M1 2h10.2v9.3H1zm11.8 0H23v9.3H12.8zM1 12.8h10.2V22H1zm11.8 0H23V22H12.8z"/>',
    macos:'<path fill="currentColor" stroke="none" d="M17 1c0 2.5-1.5 5-4.5 5.2-.3-2.9 2.5-5.1 4.5-5.2Zm3.7 7.6C17 11 17 15.3 21 17c-1.4 3.1-3.2 6-5 6-1.5 0-2.2-1-4-1s-2.6 1-4 1c-2.6 0-6-6.3-6-10.3C2 7.6 6.2 5 9.5 6.3l2.5.9 2.8-1c2.2-.7 4.6.3 5.9 2.4Z"/>',
    android:'<path d="m6 4 2 4m8 0 2-4" stroke="#27ae70"/><path fill="#27ae70" stroke="none" d="M1 18a11 11 0 0 1 22 0Z"/><circle cx="7" cy="13" r="1" stroke="none" fill="white"/><circle cx="17" cy="13" r="1" stroke="none" fill="white"/>',
    linux:'<g stroke="none"><path fill="#172534" d="M12 1c-5 0-4 6-6 9S1 20 5 21h14c4-2 1-8-1-11S17 1 12 1"/><path fill="#fff" d="M12 9c-6 0-7 11 0 11s6-11 0-11"/><ellipse cx="10" cy="7" rx="1.2" ry="1.7" fill="white"/><ellipse cx="14" cy="7" rx="1.2" ry="1.7" fill="white"/><path fill="#f5b116" d="m8 9 4-2 4 2-4 2zM2 21l3-4 5 4-1 2zm20 0-3-4-5 4 1 2z"/></g>',
    fire:'<g stroke="none"><path fill="#ff6935" d="M9 1h4v3h3v3h2v4h2V9h2v9h-2v2h-3v2H7v-2H4v-2H2V9h2V7h2v4h2V8h2V4H9z"/><path fill="#ffbf36" d="M11 9h2v3h2v3h2v5h-2v2H9v-2H7v-5h2v-2h2z"/><path fill="#ffeb8f" d="M11 16h2v2h2v3h-2v1h-2v-1H9v-3h2z"/></g>'
  }
  const art = [
    '<rect x="1" y="1" width="46" height="46" rx="13" fill="#00847b"/><g stroke="#fff" stroke-width="3.5" stroke-linecap="round" fill="none"><path d="M10 20a14 14 0 0 1 17-10M38 28a14 14 0 0 1-17 10M15 32l18-17m-8 0h8v8M23 32h-8v-8"/></g>',
    '<rect x="2" y="4" width="44" height="40" rx="5" fill="#25293d"/><path fill="#828ba7" d="M2 10V8a4 4 0 0 1 4-4h36q4 0 4 4v2Z"/><path fill="#56c6ff" d="M6 14h13v17H6z"/><path fill="#ffca44" d="M6 34h13v6H6zM22 14h8v9h-8z"/><path fill="#f16c48" d="M33 14h9v9h-9zM22 26h20v5H22z"/><path fill="#a285ff" d="M22 34h20v6H22z"/>',
    '<path fill="#7243db" d="m5 31 6-17L28 1l12 15 3 21-13 10-15-4Z"/><path fill="#48209e" d="m5 31 16-11 4 18 5 9-15-4Z"/><path fill="#b69bfc" d="M11 14 28 1l-7 19L5 31z"/><path fill="#9366ef" d="m28 1 12 15-12 15-7-11z"/><path fill="#6030b6" d="m40 16 3 21-13 10-2-16Z"/><path fill="#d7c8ff" d="M28 1 11 14l10-6Z"/>',
    ['#ef5145','#f7b629','#30b674','#2986f9'].map((color,n)=>'<path fill="'+color+'" transform="rotate('+n*90+' 24 24)" d="M6 21C8 2 21-4 35 7l4 4-6 6C24 5 16 10 14 22Z"/>').join('')+'<path fill="#1e85bc" d="m19 15 5 5 5-5 4 4-5 5 5 5-4 4-5-5-5 5-4-4 5-5-5-5z"/>',
    '<rect x="3" y="1" width="42" height="46" rx="10" fill="#2478dd"/><rect x="6" y="5" width="36" height="39" rx="7" fill="#1153b3"/><path fill="white" d="M21 10h15v6h-4v12c0 13-17 14-20 3l6-2c2 5 8 4 8-2V16h-5z"/><path stroke="#68b3ff" stroke-width="2" d="M6 3v42"/>',
    '<path fill="#7fb93b" d="M8 17 2 7l7 4L8 1l7 8 4-9 2 10 9-5-6 13Z"/><ellipse cx="15" cy="29" rx="13" ry="16" fill="#f3a222"/><path stroke-width="2" stroke="#c7721c" d="m4 22 18 18M3 30l12 12M10 16l14 14M3 30l14-14M5 37l18-18M10 41l15-15"/><path fill="#c7e5ef" d="M20 17h27L35 32v10l9 2v2H23v-2l9-2V32z"/><path fill="#f45544" d="M24 20h19L34 31z"/><path stroke="#609994" stroke-width="2" d="m34 23 5-17h7"/><circle fill="#ec453d" cx="26" cy="15" r="4"/>'
  ]
  return k=>typeof k==='number'?'<svg aria-hidden="true" viewBox="0 0 48 48">'+art[k]+'</svg>':'<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">'+(paths[k==='ios'?'macos':k]||paths.unknown)+'</svg>'
})()
