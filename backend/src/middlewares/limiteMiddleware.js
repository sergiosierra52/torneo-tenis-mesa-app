/*
  Límite de peticiones en memoria (un solo proceso). `clave(req)` agrupa los
  intentos; se cuenta antes de consultar la base, así las peticiones en
  paralelo tampoco se lo saltan.
*/
export function limitar({ max, ventanaMs, clave = (req) => req.ip, mensaje = 'Demasiados intentos. Espera unos minutos.' }) {
  const usos = new Map();
  setInterval(() => {
    const ahora = Date.now();
    for (const [k, u] of usos) if (u.hasta <= ahora) usos.delete(k);
  }, ventanaMs).unref();

  return (req, res, next) => {
    const k = String(clave(req)).slice(0, 200);
    const ahora = Date.now();
    let u = usos.get(k);
    if (!u || u.hasta <= ahora) { u = { n: 0, hasta: ahora + ventanaMs }; usos.set(k, u); }
    if (++u.n > max) {
      res.set('Retry-After', String(Math.ceil((u.hasta - ahora) / 1000)));
      return res.status(429).json({ error: mensaje });
    }
    next();
  };
}
