import { useMemo } from 'react';
import { useAuth } from '../context/AuthContext.jsx';
import { useTorneo } from '../context/TorneoContext.jsx';
import { jugadorDeCuenta, situacionDeJugador } from '../lib/engine.js';
import { mesaDeJugador, repartirMesas } from '../lib/mesas.js';
import { calcularRanking, puestoEnRanking } from '../lib/ranking.js';
import { Aviso } from './Avisos.jsx';

const MENSAJES = {
  jugando: (x) => ['info', x.grupo.matches.some((m) => m.played) ? `Vas ${x.posicion}º en ${x.grupo.name}` : `Te tocó en ${x.grupo.name}`, 'La clasificación se define cuando se jueguen todos los partidos del grupo.'],
  clasificado: (x) => ['ok', '✅ ¡Clasificaste!', `Terminaste ${x.posicion}º en ${x.grupo.name}. Tu cruce aparecerá aquí cuando el administrador arme la eliminación directa.`],
  no_clasificado: (x) => ['no', 'No clasificaste', `Terminaste ${x.posicion}º en ${x.grupo.name}.`],
  en_cuadro: (x) => ['ok', `✅ Clasificaste · ${x.ronda}`, x.cruce.played ? 'Ganaste este cruce.' : (x.cruce.p1 && x.cruce.p2 ? 'Tu próximo partido ya está listo.' : 'Esperando a que se defina tu rival.')],
  eliminado: (x) => ['no', `Quedaste en ${x.ronda}`, 'Perdiste este cruce. ¡Gracias por jugar!'],
  campeon: () => ['ok', '🏆 ¡Eres el campeón!', '¡Felicitaciones!']
};

/* Resumen del jugador: en qué mesa le tocó, contra quién juega y si clasificó */
export default function MiCuadro({ s, onIrAMesa, onRanking }) {
  const { user } = useAuth();
  const { nombreDe, history, players, cats } = useTorneo();
  const ranking = useMemo(() => calcularRanking(history, players, cats), [history, players, cats]);
  const enRanking = jugadorDeCuenta(ranking, user);
  const nombre = (id) => nombreDe(s, id);

  const yo = jugadorDeCuenta(s.players, user);
  const mio = yo && situacionDeJugador(s, yo.id, nombre);
  if (!mio) {
    return (
      <Aviso tipo="info" titulo="No encontramos tus partidos">
        <p>«{`${user.nombre} ${user.apellido || ''}`.trim()}» no aparece en este torneo. Si estás inscrito, tu nombre debe ser igual al de la inscripción: pídele al administrador que lo revise.</p>
      </Aviso>
    );
  }
  const mesa = mesaDeJugador(repartirMesas(s), yo.id);
  const prox = mesa && mesa.cola.find((p) => p.m.p1 === yo.id || p.m.p2 === yo.id);
  const ahora = mesa && mesa.enJuego && mesa.enJuego === prox;
  const [tono, titulo, texto] = ahora ? ['info', `¡Ya tienes mesa! Juegas en la Mesa ${mesa.n}`, ''] : MENSAJES[mio.estado](mio);
  const rivalId = prox && (prox.m.p1 === yo.id ? prox.m.p2 : prox.m.p1);

  return (
    <section className={`panel mi-cuadro no-print ${tono}` + (ahora ? ' con-mesa' : '')} aria-label="Mi cuadro">
      <div className="mi-cuadro-info">
        <span className="section-eyebrow">{yo.name}</span>
        <h3 className="mi-cuadro-titulo">{titulo}</h3>
        <p className="mi-cuadro-detalle">{texto}</p>
        {rivalId && <p><strong>{ahora ? `Tu rival: ${nombre(rivalId)} · ${prox.etapa}` : `Tu próximo rival: ${nombre(rivalId)}`}</strong></p>}
        {enRanking && <p>Ranking: puesto {puestoEnRanking(ranking, enRanking).puesto} de {ranking.length}, con {enRanking.puntos} puntos. <button type="button" className="link-btn" onClick={onRanking}>Ver ranking</button></p>}
      </div>
      {mesa && <button type="button" className="btn-primary" onClick={() => onIrAMesa(mesa.n)}>Entrar a la mesa {mesa.n}</button>}
    </section>
  );
}
