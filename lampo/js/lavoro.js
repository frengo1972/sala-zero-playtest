// Worker: risolve il fluido e consegna i fotogrammi chiave man mano che sono pronti.
import { prepara, corri } from './eventi.js';
onmessage = ({ data }) => {
  const P = prepara(data); postMessage({ P: { Rb: P.Rb, z0: P.z0, tP: P.tP, dura: P.dura } });
  for (const k of corri(P)) postMessage(k, [k.a.buffer, k.v.buffer]); postMessage({ fine: true });
};
