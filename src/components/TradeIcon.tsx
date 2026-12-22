/* one tool or material per trade, drawn in line on a 48 grid */
const DRAWINGS: Readonly<Record<string, string>> = {
  /* a brick wall */
  Mason: 'M5 10h38v28H5zM5 19.3h38M5 28.6h38M18 10v9.3M31 10v9.3M11.5 19.3v9.3M24 19.3v9.3M36.5 19.3v9.3M18 28.6V38M31 28.6V38',
  /* a tap and a drop */
  Plumber: 'M5 17v12M5 19h12a7 7 0 0 1 12 0h2a9 9 0 0 1 9 9v3h-8v-2a2 2 0 0 0-2-2H5M23 15.500V9M16 9h14M36 36.500c2 2.500 3 3.700 3 5a3 3 0 0 1-6 0c0-1.300 1-2.500 3-5z',
  /* a bolt */
  Electrician: 'M27 5 11 27h12l-3 16 17-23H25z',
  /* boards fixed to the studs */
  'Dry Liner': 'M6 7h36M6 41h36M10 7v34M38 7v34M10 7h16v34H10zM32 7v34M14 12h.01M22 12h.01M14 24h.01M22 24h.01M14 36h.01M22 36h.01',
  /* a shovel */
  Labourer: 'M34 5l9 9M38.500 9.500 21.500 26.500M16 21l11 11-5 5c-4 4-10 5.500-16 5 -.5-6 1-12 5-16z',
  /* a handsaw */
  Joiner: 'M4 31 30 13l8 12L9 37zM30 13l5-4c5-2 10 3 9 8l-6 8M36 14.500l3 4.500M9 37l1.500-3 3 1.300 1.500-3.100 3 1.200 1.500-3 3 1.200 1.500-3.100 3 1.200 1.500-3 3 1.200',
  'Other trade': 'M24 9v30M9 24h30',
};

export default function TradeIcon({ trade }: { readonly trade: string }) {
  return <svg className="tr-i" viewBox="0 0 48 48" aria-hidden="true"><path d={DRAWINGS[trade]} /></svg>;
}
