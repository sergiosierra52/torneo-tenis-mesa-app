import { useCallback, useEffect, useState } from 'react';
import { CalendarDays, MapPin, Users, UserRoundPlus } from 'lucide-react';
import { api } from '../lib/api.js';
import { useAuth } from '../context/AuthContext.jsx';
import { useUI } from '../context/UIContext.jsx';

const fechaBonita = (value) => new Date(value).toLocaleString('es-MX', { dateStyle: 'long', timeStyle: 'short' });

export default function ConvocatoriasPublicas() {
  const { user } = useAuth();
  const { toast } = useUI();
  const [lista, setLista] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [inscribiendo, setInscribiendo] = useState('');

  const cargar = useCallback(async () => {
    try { setLista(await api.get('/convocatorias')); }
    catch (e) { toast(e.message, 'error'); }
    finally { setCargando(false); }
  }, [toast]);

  useEffect(() => { cargar(); }, [cargar, user]);

  const inscribir = async (id) => {
    setInscribiendo(id);
    try {
      await api.post(`/convocatorias/${id}/inscripciones`);
      toast('Inscripción confirmada.', 'ok');
      setLista((actual) => actual.map((torneo) => torneo.id === id
        ? { ...torneo, inscrito: true, inscritos: torneo.inscritos + 1 }
        : torneo));
      await cargar();
    } catch (e) { toast(e.message, 'error'); }
    finally { setInscribiendo(''); }
  };

  return (
    <section className="convocatorias-publicas">
      <div className="convocatorias-cabecera">
        <div><span className="section-eyebrow">Inscripciones abiertas</span><h2 className="adm-titulo">Próximos torneos</h2></div>
        <CalendarDays size={22} aria-hidden="true" />
      </div>
      {cargando ? <p className="hint">Cargando torneos…</p> : lista.length === 0 ? (
        <p className="hint">Todavía no hay torneos publicados.</p>
      ) : (
        <div className="convocatorias-lista">
          {lista.map((torneo) => (
            <article className="convocatoria-item" key={torneo.id}>
              <div className="convocatoria-info">
                <h3>{torneo.nombre}</h3>
                <p><CalendarDays size={15} />{fechaBonita(torneo.fecha)}</p>
                {torneo.lugar && <p><MapPin size={15} />{torneo.lugar}</p>}
                <p><Users size={15} />Inscritos: {torneo.inscritos}/{torneo.cupo}</p>
                {torneo.descripcion && <p className="convocatoria-descripcion">{torneo.descripcion}</p>}
              </div>
              {user ? (
                <button className="btn-primary btn-sm" type="button" disabled={inscribiendo === torneo.id || torneo.inscrito || torneo.inscritos >= torneo.cupo} onClick={() => inscribir(torneo.id)}>
                  <UserRoundPlus size={15} />{torneo.inscrito ? 'Ya inscrito' : torneo.inscritos >= torneo.cupo ? 'Cupo completo' : inscribiendo === torneo.id ? 'Inscribiendo…' : 'Inscribirme'}
                </button>
              ) : <span className="hint convocatoria-login">Crea una cuenta o inicia sesión para inscribirte.</span>}
            </article>
          ))}
        </div>
      )}
    </section>
  );
}