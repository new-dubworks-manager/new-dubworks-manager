// Local inline SVG, no remote asset or icon dependency.
const paths={
 home:'<path d="m3 10 9-7 9 7v10a1 1 0 0 1-1 1h-5v-7H9v7H4a1 1 0 0 1-1-1Z"/>',
 projects:'<rect x="3" y="7" width="18" height="14" rx="2"/><path d="m3 11 18-4M7 3l3 4m5-5 3 4M3 7l17-4"/>',
 members:'<circle cx="9" cy="8" r="3"/><path d="M3 21v-3a6 6 0 0 1 12 0v3M16 5a3 3 0 0 1 0 6m2 3a5 5 0 0 1 3 5v2"/>',
 commercial:'<rect x="3" y="7" width="18" height="14" rx="2"/><path d="M8 7V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2M3 13h18m-11 0v2h4v-2"/>',
 finance:'<rect x="3" y="5" width="18" height="15" rx="2"/><path d="M3 10h18m-5 5h2"/>',
 reports:'<path d="M4 3v17h17M8 16v-4m5 4V7m5 9V4"/>',
 settings:'<circle cx="12" cy="12" r="3"/><path d="m12 2 2 3 4-1 2 4-2 3 3 3-2 4-4-1-3 4-3-4-4 1-2-4 3-3-2-3 2-4 4 1Z"/>',
 more:'<circle cx="5" cy="12" r="1.5"/><circle cx="12" cy="12" r="1.5"/><circle cx="19" cy="12" r="1.5"/>',
 search:'<circle cx="10.5" cy="10.5" r="6.5"/><path d="m16 16 5 5"/>',
 bell:'<path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9M10 21h4"/>',
 selections:'<rect x="9" y="2" width="6" height="13" rx="3"/><path d="M5 10v2a7 7 0 0 0 14 0v-2M12 19v3m-4 0h8"/>',
 tests:'<path d="M3 14v-3a9 9 0 0 1 18 0v3M3 13h3a2 2 0 0 1 2 2v4H5a2 2 0 0 1-2-2Zm18 0h-3a2 2 0 0 0-2 2v4h3a2 2 0 0 0 2-2Z"/>',
 profile:'<circle cx="12" cy="8" r="4"/><path d="M4 21v-2a8 8 0 0 1 16 0v2"/>',
 close:'<path d="m6 6 12 12M18 6 6 18"/>',
 logout:'<path d="M10 4H4v16h6m5-12 5 4-5 4m5-4H9"/>'
};
export function icon(name){return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">'+(paths[name]||paths.more)+'</svg>'}
export function iconButton(label,name){const b=document.createElement('button');b.type='button';b.className='mobile-icon-button';b.setAttribute('aria-label',label);b.innerHTML=icon(name);return b}
