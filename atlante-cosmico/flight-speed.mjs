// Comando simmetrico: centro fermo, segno = direzione di avanzamento.
export function signedSpeed(position,relativistic=true){const x=Math.max(-100,Math.min(100,Number(position)||0))/100;if(!x)return 0;return relativistic?x*.999999:Math.sign(x)*Math.expm1(Math.abs(x)*Math.log1p(1e12))}
