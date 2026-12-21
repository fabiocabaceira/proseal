import { useEffect } from 'react';
import { montarMaquina } from '../../obra/maquina';

/* the excavator that comes down the landing page; it draws itself after the opening, nothing is prerendered */
export default function Maquina() {
  useEffect(() => montarMaquina(), []);
  return null;
}
