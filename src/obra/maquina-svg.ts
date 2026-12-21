/* The excavator, seen from above as on a site plan, drawn once in vector (v3, 29/11: a real mini excavator, not a toy).
   Forward is down (+y), so a machine heading down the page needs no rotation. The viewBox holds everything that can move:
   the smoke behind it (top), the dust at the tracks, the arm at full reach (bottom). Nothing is drawn outside it, so the
   svg's own box is the machine's hard edge, and the route (rota.ts) is planned and proved with that box.

   Proportions of a 2.5 t class mini excavator: two steel tracks with grouser plates, round ends where they wrap the drive
   sprocket (rear) and the idler (front), track frames with rollers between them, a dozer blade across the front, a zero
   tail-swing house whose round rear is the counterweight, the engine hood with its louvres and stack, the cab on the
   left with a tinted glass roof and its reflection, and the arm in three parts: boom, stick and bucket with five teeth,
   each with its hydraulic ram (dark barrel, light rod) and the hoses along the boom. Since 1/12 the bucket spans about
   two thirds of the machine (x 8.3 to 41.1) with eight teeth, on a stick that narrows from the boom.

   Parts the runtime moves (src/obra/maquina.ts): .mq-treads (the plates, by the distance travelled), .mq-house (the house
   slews a little when it stands), .mq-arm (boom and bucket reach and settle when it stands), .mq-vivo (a slight sway of
   the arm with the drive). Colours: ProSeal deep navy (#0b2140, #103058) for the steel and the glass, a warm amber for
   the paint, cream for the light steel of the rams. Light comes from the top left; the shadow falls right and down. */
export const MQ_W = 44;
export const MQ_L = 84;
/** the point the route steers: the middle of the tracks, in viewBox units */
export const MQ_CX = 22;
export const MQ_CY = 38;
/** where the tracks are, relative to the pivot (viewBox units): the trail (rasto.ts) prints exactly there */
export const MQ_LAGARTA = { x0: 3 - MQ_CX, x1: 12.5 - MQ_CX, tras: 10 - MQ_CY, frente: 60 - MQ_CY };
/** the plate pitch: one plate every 4 units (the runtime runs the plates by this) */
export const MQ_PASSO = 4;

const plates = (x: number) => {
  let d = '';
  for (let y = 6; y <= 62; y += MQ_PASSO) d += `M${x + 0.7} ${y}h8.1v2.15h-8.1z`;
  return d;
};
const plateLight = (x: number) => {
  let d = '';
  for (let y = 6; y <= 62; y += MQ_PASSO) d += `M${x + 0.9} ${y + 0.35}h7.7`;
  return d;
};
const rollers = (x: number) => {
  let d = '';
  for (const y of [22, 29, 36, 43, 50]) d += `M${x} ${y}a1.15 1.15 0 1 0 2.3 0a1.15 1.15 0 1 0 -2.3 0z`;
  return d;
};
/* 1/12 (Tomás: «uma pá na parte da frente minúscula»): a full-width bucket, about two thirds of the machine's width,
   with eight teeth along its cutting edge */
const teeth = () => {
  let d = '';
  for (let i = 0; i < 8; i++) { const x = 9.6 + i * 4.05; d += `M${x.toFixed(2)} 81.8h2.1l-.45 1.75a.6 .6 0 0 1 -1.2 0z`; }
  return d;
};

const track = (x: number, id: string) => `
    <rect x="${x}" y="10" width="9.5" height="50" rx="4.75" fill="#0e1b2e"/>
    <g clip-path="url(#${id})">
      <g class="mq-treads"><path d="${plates(x)}" fill="#2c3f58"/><path d="${plateLight(x)}" stroke="#5d7491" stroke-width=".45" stroke-opacity=".75"/></g>
      <rect x="${x}" y="10" width="9.5" height="50" fill="url(#mq-tk)"/>
    </g>
    <rect x="${x + 0.3}" y="10.3" width="8.9" height="49.4" rx="4.45" fill="none" stroke="#000" stroke-opacity=".28" stroke-width=".6"/>`;

export const MAQUINA_SVG = `
<svg class="mq-svg" viewBox="0 0 ${MQ_W} ${MQ_L}" width="${MQ_W}" height="${MQ_L}" focusable="false" aria-hidden="true">
  <defs>
    <radialGradient id="mq-sh" cx="50%" cy="50%" r="50%">
      <stop offset="0" stop-color="#0b1626" stop-opacity=".30"/>
      <stop offset=".62" stop-color="#0b1626" stop-opacity=".16"/>
      <stop offset="1" stop-color="#0b1626" stop-opacity="0"/>
    </radialGradient>
    <linearGradient id="mq-tk" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#050c17" stop-opacity=".85"/>
      <stop offset=".1" stop-color="#050c17" stop-opacity=".1"/>
      <stop offset=".9" stop-color="#050c17" stop-opacity=".1"/>
      <stop offset="1" stop-color="#050c17" stop-opacity=".85"/>
    </linearGradient>
    <linearGradient id="mq-paint" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#f8c95f"/>
      <stop offset=".55" stop-color="#eca933"/>
      <stop offset="1" stop-color="#cf8a1d"/>
    </linearGradient>
    <linearGradient id="mq-cw" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#b9781a"/>
      <stop offset="1" stop-color="#dd9a2a"/>
    </linearGradient>
    <linearGradient id="mq-boom" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0" stop-color="#fbd27a"/>
      <stop offset=".45" stop-color="#efad38"/>
      <stop offset="1" stop-color="#c47f17"/>
    </linearGradient>
    <linearGradient id="mq-glass" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#2f5a8e"/>
      <stop offset=".5" stop-color="#143561"/>
      <stop offset="1" stop-color="#0a1c36"/>
    </linearGradient>
    <linearGradient id="mq-rod" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0" stop-color="#fffdf8"/>
      <stop offset="1" stop-color="#b9b3a7"/>
    </linearGradient>
    <clipPath id="mq-tl"><rect x="3" y="10" width="9.5" height="50" rx="4.75"/></clipPath>
    <clipPath id="mq-tr"><rect x="31.5" y="10" width="9.5" height="50" rx="4.75"/></clipPath>
  </defs>

  <g class="mq-shadow">
    <rect x="2.5" y="9.5" width="41" height="59" rx="11" fill="url(#mq-sh)"/>
    <ellipse cx="25" cy="73" rx="16.5" ry="8.5" fill="url(#mq-sh)" opacity=".55"/>
  </g>
  <g class="mq-dust" fill="#cfc4b1">
    <circle cx="7.75" cy="61" r="3"/><circle cx="36.25" cy="61" r="3"/>
    <circle cx="7.75" cy="9" r="2.6"/><circle cx="36.25" cy="9" r="2.6"/>
  </g>

  <g class="mq-tracks">
    <rect x="12" y="18" width="20" height="34" rx="2" fill="#0d1d33"/>
    <path d="M12.5 16.5h2.6v37h-2.6zM28.9 16.5h2.6v37h-2.6z" fill="#18304f"/>
    <path d="${rollers(12.65)}${rollers(29.05)}" fill="#0a1626" stroke="#46618a" stroke-width=".35"/>
    ${track(3, 'mq-tl')}
    ${track(31.5, 'mq-tr')}
    <circle cx="13.6" cy="14.6" r="2.1" fill="#1d3352" stroke="#0a1626" stroke-width=".5"/>
    <circle cx="30.4" cy="14.6" r="2.1" fill="#1d3352" stroke="#0a1626" stroke-width=".5"/>
    <circle cx="13.6" cy="14.6" r=".75" fill="#7d93b0"/><circle cx="30.4" cy="14.6" r=".75" fill="#7d93b0"/>
    <path d="M14.6 53.5l1.2 7.5h2.2l-.9-7.5zM29.4 53.5l-1.2 7.5h-2.2l.9-7.5z" fill="#1a2f4c"/>
    <path d="M3.4 60.6h37.2c.8 0 1.4.6 1.4 1.4v1.5c0 .9-.7 1.6-1.6 1.6H3.6c-.9 0-1.6-.7-1.6-1.6V62c0-.8.6-1.4 1.4-1.4z" fill="url(#mq-paint)" stroke="#0b2140" stroke-opacity=".5" stroke-width=".5"/>
    <path d="M2.6 64.2h38.8" stroke="#56606d" stroke-width=".8" stroke-linecap="round"/>
    <path d="M4 61.4h36" stroke="#fff3d6" stroke-opacity=".55" stroke-width=".4"/>
  </g>

  <g class="mq-house">
    <circle cx="22" cy="34" r="13.4" fill="#0a1626" opacity=".55"/>
    <path d="M7 27A15.5 15.5 0 0 1 37 27V48.6c0 1.9-1.5 3.4-3.4 3.4H10.4C8.5 52 7 50.5 7 48.6z" fill="url(#mq-paint)" stroke="#0b2140" stroke-opacity=".6" stroke-width=".55"/>
    <path d="M7 27A15.5 15.5 0 0 1 37 27L32.8 27A11.5 11.5 0 0 0 11.2 27z" fill="url(#mq-cw)" stroke="#0b2140" stroke-opacity=".45" stroke-width=".4"/>
    <path d="M8.7 26.7A13.6 13.6 0 0 1 35.3 26.7" fill="none" stroke="#103058" stroke-width=".85"/>
    <path d="M9.4 22.2A15 15 0 0 1 22 15.9" fill="none" stroke="#fff2cc" stroke-opacity=".6" stroke-width=".55" stroke-linecap="round"/>
    <rect x="21.6" y="20.4" width="13" height="12.2" rx="1.8" fill="#f4bd4c" stroke="#0b2140" stroke-opacity=".35" stroke-width=".4"/>
    <path d="M23.2 22.6h7.4M23.2 24.4h7.4M23.2 26.2h7.4M23.2 28h7.4M23.2 29.8h7.4" stroke="#0b2140" stroke-opacity=".42" stroke-width=".55" stroke-linecap="round"/>
    <circle cx="32.9" cy="22.2" r="1.45" fill="#0b2140"/><circle cx="32.9" cy="22.2" r=".6" fill="#2b2f36"/>
    <rect x="28.2" y="35" width="7.4" height="12.6" rx="1.2" fill="#f6c55a" stroke="#0b2140" stroke-opacity=".35" stroke-width=".4"/>
    <circle cx="31.9" cy="38" r="1" fill="#0b2140" opacity=".75"/>
    <path d="M28.9 45.5h6" stroke="#0b2140" stroke-opacity=".3" stroke-width=".5"/>
    <rect x="7.9" y="28.4" width="13.8" height="20.6" rx="2.6" fill="#0b2140"/>
    <rect x="9.1" y="29.6" width="11.4" height="18.2" rx="1.8" fill="url(#mq-glass)"/>
    <path d="M10 46.9L18.7 30.4h2.1L11.7 47.6z" fill="#fff" opacity=".2"/>
    <path d="M13.4 47.4L20.2 34.6v1.3L14.4 47.4z" fill="#fff" opacity=".12"/>
    <path d="M9.6 30.1h10.4" stroke="#7fa3cf" stroke-opacity=".5" stroke-width=".4"/>
    <circle cx="9" cy="29.5" r=".55" fill="#3d5d86"/><circle cx="20.6" cy="29.5" r=".55" fill="#3d5d86"/>
    <circle cx="9" cy="47.9" r=".55" fill="#3d5d86"/><circle cx="20.6" cy="47.9" r=".55" fill="#3d5d86"/>
    <circle class="mq-beacon" cx="10.4" cy="27.4" r="1.25" fill="#ffb13d" stroke="#7a4b07" stroke-width=".35"/>
    <path d="M22.4 47.4h7.4v5.4c0 .9-.7 1.6-1.6 1.6H24c-.9 0-1.6-.7-1.6-1.6z" fill="#18304f"/>
    <g class="mq-arm"><g class="mq-vivo">
      <path d="M22.5 48.6h7l-2.2 14.9h-5z" fill="url(#mq-boom)" stroke="#0b2140" stroke-opacity=".55" stroke-width=".5"/>
      <path d="M25.3 50l-.9 12.6" stroke="#fff4d8" stroke-opacity=".55" stroke-width=".55"/>
      <path d="M23.4 49.6l-.4 13.4M24.1 49.6l-.4 13.4" stroke="#0b2140" stroke-opacity=".55" stroke-width=".3"/>
      <rect x="29.4" y="49.4" width="1.9" height="7.8" rx=".6" fill="#16294a"/>
      <path d="M30.35 57.1l-.9 5.4" stroke="url(#mq-rod)" stroke-width="1.1" stroke-linecap="round"/>
      <path d="M22.1 63h4.6l-.3 9h-4z" fill="url(#mq-boom)" stroke="#0b2140" stroke-opacity=".55" stroke-width=".5"/>
      <rect x="23.35" y="57.8" width="2" height="6.6" rx=".6" fill="#16294a"/>
      <path d="M24.35 64.3v6.6" stroke="url(#mq-rod)" stroke-width="1.05" stroke-linecap="round"/>
      <circle cx="24.4" cy="63.4" r="1.4" fill="#16294a"/><circle cx="24.1" cy="63.1" r=".48" fill="#b9c6d8"/>
      <path d="M10.6 72.3h28.2c.5 0 .9.35 1 .85l1.1 7.85H8.5l1.1-7.85c.1-.5.5-.85 1-.85z" fill="url(#mq-paint)" stroke="#0b2140" stroke-opacity=".65" stroke-width=".55"/>
      <path d="M11.6 74.4h26.2l.75 5.2H10.85z" fill="#a8680f" opacity=".38"/>
      <path d="M11.2 73.4h27" stroke="#fff3d6" stroke-opacity=".55" stroke-width=".45"/>
      <path d="M9.9 72.6l-1.3 8.3M39.5 72.6l1.3 8.3" stroke="#0b2140" stroke-opacity=".5" stroke-width=".9"/>
      <path d="M20.6 71.2h2.4v3.2h-2.4zM26 71.2h2.4v3.2H26z" fill="#16294a"/>
      <path d="M21.8 72.6h5.4" stroke="#16294a" stroke-width="1.1"/>
      <circle cx="24.4" cy="72.6" r="1.05" fill="#16294a"/><circle cx="24.15" cy="72.35" r=".38" fill="#b9c6d8"/>
      <path d="M8.3 80.7h32.8v1.2H8.3z" fill="#6c7684" stroke="#2b3440" stroke-width=".3"/>
      <path d="${teeth()}" fill="#4a5462" stroke="#2b3440" stroke-width=".25"/>
    </g></g>
  </g>
  <g class="mq-smoke" fill="#b9b2a6">
    <circle cx="32.9" cy="19" r="2.4"/><circle cx="32.9" cy="19" r="2.4"/><circle cx="32.9" cy="19" r="2.4"/>
  </g>
</svg>`;
