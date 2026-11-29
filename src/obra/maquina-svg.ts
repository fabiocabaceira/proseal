/* The excavator, seen from above as on a site plan, drawn once in vector. Forward is down (+y), so a machine heading down
   the page needs no rotation. The viewBox holds everything that can move: the smoke behind it (top), the dust at the
   tracks, the arm at full reach (bottom). Nothing is drawn outside it, so the svg's own box is the machine's hard edge.

   Parts the runtime moves (src/obra/maquina.ts): .mq-treads (the track plates, by the distance travelled), .mq-house (the
   upper structure slews a little when it stands), .mq-arm (boom and bucket reach and settle). Colours: ProSeal deep navy
   for the steel and the glass, the warm amber of the welding opening for the paint, cream for the steel of the rams. */
export const MQ_W = 44;
export const MQ_L = 84;
/** the point the route steers: the middle of the tracks, in viewBox units */
export const MQ_CX = 22;
export const MQ_CY = 38;

const treads = (x: number) => {
  let d = '';
  for (let y = 6; y <= 62; y += 4) d += `M${x} ${y}h9`;
  return d;
};

export const MAQUINA_SVG = `
<svg class="mq-svg" viewBox="0 0 ${MQ_W} ${MQ_L}" width="${MQ_W}" height="${MQ_L}" focusable="false" aria-hidden="true">
  <defs>
    <radialGradient id="mq-sh" cx="50%" cy="50%" r="50%">
      <stop offset="0" stop-color="#060d18" stop-opacity=".30"/>
      <stop offset=".7" stop-color="#060d18" stop-opacity=".12"/>
      <stop offset="1" stop-color="#060d18" stop-opacity="0"/>
    </radialGradient>
    <clipPath id="mq-tl"><rect x="4" y="12" width="9" height="46" rx="3.2"/></clipPath>
    <clipPath id="mq-tr"><rect x="31" y="12" width="9" height="46" rx="3.2"/></clipPath>
  </defs>
  <ellipse class="mq-shadow" cx="23.5" cy="42" rx="21" ry="34" fill="url(#mq-sh)"/>
  <g class="mq-dust" fill="#cfc6b6">
    <circle cx="8.5" cy="59" r="3"/><circle cx="35.5" cy="59" r="3"/>
    <circle cx="8.5" cy="11" r="2.6"/><circle cx="35.5" cy="11" r="2.6"/>
  </g>
  <g class="mq-tracks">
    <rect x="4" y="12" width="9" height="46" rx="3.2" fill="#0b2140"/>
    <rect x="31" y="12" width="9" height="46" rx="3.2" fill="#0b2140"/>
    <g clip-path="url(#mq-tl)"><path class="mq-treads" d="${treads(4)}" stroke="#3a5784" stroke-width="1.5"/></g>
    <g clip-path="url(#mq-tr)"><path class="mq-treads" d="${treads(31)}" stroke="#3a5784" stroke-width="1.5"/></g>
    <rect x="13" y="22" width="18" height="26" fill="#132b4d"/>
  </g>
  <g class="mq-house">
    <path d="M9 21c0-5 4-8 13-8s13 3 13 8v4H9z" fill="#c9861f" stroke="#0b2140" stroke-opacity=".55" stroke-width=".8"/>
    <rect x="7.5" y="18" width="29" height="31" rx="4.5" fill="#f2b33d" stroke="#0b2140" stroke-opacity=".55" stroke-width=".8"/>
    <rect x="22" y="20.5" width="12.5" height="12" rx="1.6" fill="#dc9d2f"/>
    <path d="M24 24h8.5M24 27h8.5M24 30h8.5" stroke="#0b2140" stroke-opacity=".38" stroke-width=".9"/>
    <circle cx="31.5" cy="18.8" r="1.7" fill="#0b2140"/>
    <rect x="9.5" y="31.5" width="11" height="15.5" rx="2" fill="#102a4c"/>
    <path d="M11.5 44.5l6.5-10" stroke="#f3efe7" stroke-opacity=".45" stroke-width=".9" stroke-linecap="round"/>
    <circle class="mq-beacon" cx="15" cy="35" r="1.5" fill="#ffb347"/>
    <g class="mq-arm">
      <path d="M22.6 44.5h5.4l-.6 26.5h-4.2z" fill="#f2b33d" stroke="#0b2140" stroke-opacity=".55" stroke-width=".8"/>
      <path d="M25.3 46.5v15" stroke="#e9e3d8" stroke-width="1.3" stroke-linecap="round"/>
      <path d="M18.6 69.5h13.8l1 8.6H17.6z" fill="#c9861f" stroke="#0b2140" stroke-opacity=".6" stroke-width=".8"/>
      <path d="M19.4 78.1v2.2M22.8 78.1v2.2M26.2 78.1v2.2M29.6 78.1v2.2" stroke="#0b2140" stroke-width="1.4" stroke-linecap="round"/>
    </g>
  </g>
  <g class="mq-smoke" fill="#b9b2a6">
    <circle cx="31.5" cy="15" r="2.4"/><circle cx="31.5" cy="15" r="2.4"/><circle cx="31.5" cy="15" r="2.4"/>
  </g>
</svg>`;
