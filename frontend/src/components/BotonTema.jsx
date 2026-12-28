import { Moon, Sun } from 'lucide-react';
import { useTema } from '../lib/tema.js';

export default function BotonTema() {
  const [oscuro, alternar] = useTema();
  const texto = oscuro ? 'Usar modo claro' : 'Usar modo oscuro';
  return (
    <button type="button" className="btn-outline boton-tema" style={{ padding: '0.55rem 0.8rem', fontSize: '0.85rem' }} onClick={alternar} aria-label={texto} title={texto}>
      {oscuro ? <Sun size={16} /> : <Moon size={16} />}
    </button>
  );
}
