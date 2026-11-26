import { useState } from 'react';
import { useTorneo } from '../context/TorneoContext.jsx';
import { listarEnfrentamientos } from '../lib/draw.js';
import { fechaCorta } from '../lib/util.js';

/* Consulta de enfrentamientos anteriores: jugador vs todos, o jugador vs jugador */
export default function EnfrentamientosTab() {
  const T = useTorneo();
  const [f, setF] = useState({ a: '', b: '', fase: 'todas' });
  const reg = (id) => (T.players.find((p) => p.id === id) || {}).name;

  const conocidos = new Map();
  T.history.forEach((t) => (t.playersSnapshot || []).forEach((p) => conocidos.set(p.id, p.name)));
  T.players.forEach((p) => conocidos.set(p.id, p.name));
  const jug = [...conocidos.entries()].map(([id, name]) => ({ id, name })).sort((a, b) => a.name.localeCompare(b.name));
  const nombre = (id) => (conocidos.get(id) || '?');

  let todos = listarEnfrentamientos(T.history, reg);
  if (f.fase !== 'todas') todos = todos.filter((m) => m.fase === f.fase);

  const orientado = (m) => { const aP1 = m.p1 === f.a; return { ...m, sa: aP1 ? m.s1 : m.s2, sb: aP1 ? m.s2 : m.s1, rivalId: aP1 ? m.p2 : m.p1, rival: aP1 ? m.n2 : m.n1 }; };
  const delA = f.a ? todos.filter((m) => m.p1 === f.a || m.p2 === f.a) : [];

  let cuerpo;
  if (!f.a) cuerpo = <p className="hint">Selecciona un jugador para ver con quién se ha enfrentado. Hay {todos.length} partido(s) en el historial.</p>;
  else if (f.b) {
    const partidos = delA.filter((m) => m.p1 === f.b || m.p2 === f.b).map(orientado);
    const v = partidos.filter((m) => m.sa > m.sb).length;
    cuerpo = partidos.length ? (<>
      <p className="adm-resumen-h2h"><strong>{nombre(f.a)}</strong> {v} – {partidos.length - v} <strong>{nombre(f.b)}</strong> <small>({partidos.length} partido{partidos.length !== 1 ? 's' : ''})</small></p>
      <div className="adm-lista">{partidos.map((m, i) => (
        <div className="enf-fila" key={i}>
          <div className="enf-fecha">{fechaCorta(m.date)}</div>
          <div className="enf-info"><strong>{m.tournamentName}</strong><small>{m.fase === 'grupos' ? 'Grupos' : 'Eliminación'} · {m.detalle}</small></div>
          <div className={`enf-marcador ${m.sa > m.sb ? 'gano' : 'perdio'}`}>{m.sa} – {m.sb}</div>
          <div className="enf-rival">vs {m.rival}</div>
        </div>))}</div>
    </>) : <p className="hint">{nombre(f.a)} y {nombre(f.b)} no se han enfrentado todavía.</p>;
  } else {
    const por = new Map();
    delA.map(orientado).forEach((m) => {
      const r = por.get(m.rivalId) || { id: m.rivalId, nombre: m.rival, n: 0, v: 0, ultimo: m.date };
      r.n++; if (m.sa > m.sb) r.v++;
      if (new Date(m.date) > new Date(r.ultimo)) r.ultimo = m.date;
      por.set(m.rivalId, r);
    });
    const filas = [...por.values()].sort((x, y) => y.n - x.n || x.nombre.localeCompare(y.nombre));
    cuerpo = filas.length ? (
      <div className="matriz-scroll scrollbar-fina"><table className="tabla-posiciones">
        <thead><tr><th>Rival</th><th>Partidos</th><th>V</th><th>D</th><th>Último</th><th /></tr></thead>
        <tbody>{filas.map((r) => (
          <tr key={r.id}><td className="nom">{r.nombre}</td><td>{r.n}</td><td>{r.v}</td><td>{r.n - r.v}</td><td>{fechaCorta(r.ultimo)}</td>
            <td><button type="button" className="link-btn" onClick={() => setF({ ...f, b: r.id })}>Ver partidos</button></td></tr>))}</tbody>
      </table></div>
    ) : <p className="hint">{nombre(f.a)} todavía no tiene partidos en el historial.</p>;
  }

  return (
    <div className="panel">
      <h3 className="adm-titulo">Enfrentamientos anteriores</h3>
      <div className="adm-filtros">
        <label>Jugador<select value={f.a} onChange={(e) => setF({ ...f, a: e.target.value })}><option value="">Selecciona un jugador…</option>{jug.map((j) => <option key={j.id} value={j.id}>{j.name}</option>)}</select></label>
        <label>Contra<select value={f.b} onChange={(e) => setF({ ...f, b: e.target.value })}><option value="">Todos los rivales</option>{jug.map((j) => <option key={j.id} value={j.id}>{j.name}</option>)}</select></label>
        <label>Fase<select value={f.fase} onChange={(e) => setF({ ...f, fase: e.target.value })}>
          <option value="todas">Todas</option><option value="grupos">Solo fase de grupos</option><option value="eliminacion">Solo eliminación directa</option></select></label>
      </div>
      {cuerpo}
    </div>
  );
}
