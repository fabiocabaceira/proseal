/* --u: 1% of the screen height, measured once (the larger of innerHeight and 100lvh). Browsers inside apps (Instagram,
   WhatsApp, Google) change every vh unit while their bar slides, which made pinned scenes jump; a fixed --u does not.
   Phones measure again only when the width changes (rotation); a desktop window on any resize. */
export const telemovel = () => matchMedia('(pointer: coarse)').matches;

export function alturaEcra(): number {
  const probe = document.createElement('div');
  probe.style.cssText = 'position:fixed;top:0;left:0;width:0;height:100lvh;visibility:hidden;pointer-events:none';
  document.body.append(probe);
  const h = Math.max(innerHeight, probe.offsetHeight || 0);
  probe.remove();
  return h;
}

export function fixarAltura(): () => void {
  let w = -1;
  let h = -1;
  const set = () => {
    if (innerWidth === w && (telemovel() || innerHeight === h)) return;
    w = innerWidth;
    h = innerHeight;
    document.documentElement.style.setProperty('--u', `${(alturaEcra() / 100).toFixed(2)}px`);
  };
  set();
  addEventListener('resize', set);
  return () => removeEventListener('resize', set);
}
