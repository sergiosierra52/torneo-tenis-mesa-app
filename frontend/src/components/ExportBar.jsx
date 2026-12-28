import { useState } from 'react';
import { ImageDown, FileDown, Flag } from 'lucide-react';
import { calcularSubcampeon } from '../lib/engine.js';
import { useTorneo } from '../context/TorneoContext.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { useUI } from '../context/UIContext.jsx';

// Las exportaciones salen siempre en claro, para imprimirlas y compartirlas
const OPCIONES = { backgroundColor: '#eef4fa', scale: 2, onclone: (doc) => doc.documentElement.removeAttribute('data-oscuro') };

/* Exportación a PNG (vista actual) y PDF (grupos + cuadro) */
export default function ExportBar({ s, vista }) {
  const { nombreDe, finalizarTorneo } = useTorneo();
  const { isAdmin } = useAuth();
  const { confirmar, toast } = useUI();
  const [busy, setBusy] = useState('');

  const finalizar = async () => {
    const ok = await confirmar({
      titulo: '¿Fin del torneo?',
      textoOk: 'Sí, finalizar',
      mensaje: `Se finalizará el torneo${s.champion ? ` con ${nombreDe(s, s.champion)} como campeón` : ''}. El resultado quedará en el historial y volverás a la pantalla principal.`
    });
    if (!ok) return;
    const resultado = await finalizarTorneo();
    if (resultado.ok) toast('Torneo finalizado correctamente.', 'ok');
    else toast(resultado.error, 'error');
  };

  const png = async () => {
    const el = document.getElementById(vista === 'bracket' ? 'panelBracketExport' : 'panelGruposExport');
    if (!el) return;
    setBusy('png');
    try {
      const html2canvas = (await import('html2canvas')).default;
      const canvas = await html2canvas(el, OPCIONES);
      const a = document.createElement('a');
      a.download = `torneo-tenis-mesa-${vista}.png`; a.href = canvas.toDataURL('image/png'); a.click();
    } finally { setBusy(''); }
  };

  const pdf = async () => {
    setBusy('pdf');
    try {
      const html2canvas = (await import('html2canvas')).default;
      const { jsPDF } = await import('jspdf');
      const doc = new jsPDF('p', 'pt', 'a4');
      const ancho = doc.internal.pageSize.getWidth(), alto = doc.internal.pageSize.getHeight();
      let y = 40;
      doc.setFontSize(20); doc.text('Resumen del Torneo — Tenis de Mesa', 40, y); y += 20;
      if (s.champion) {
        doc.setFontSize(13); doc.text(`Campeón: ${nombreDe(s, s.champion)}`, 40, y); y += 18;
        const sub = calcularSubcampeon(s);
        if (sub) { doc.text(`Subcampeón: ${nombreDe(s, sub)}`, 40, y); y += 18; }
      }
      if (s.manualEdits.length) { doc.setFontSize(10); doc.text(`AVISO: este torneo contiene ${s.manualEdits.length} modificación(es) manual(es).`, 40, y); y += 16; }

      const seccion = async (id, titulo) => {
        const el = document.getElementById(id);
        if (!el) return false;
        const canvas = await html2canvas(el, OPCIONES);
        const w = ancho - 80;
        const escala = canvas.width / w;
        let origenY = 0;
        let continuacion = false;

        while (origenY < canvas.height) {
          if (y + 35 > alto - 40) { doc.addPage(); y = 40; }
          doc.setFontSize(14);
          doc.text(continuacion ? `${titulo} (continuación)` : titulo, 40, y);
          y += 20;

          const altoDisponible = alto - 40 - y;
          const altoRecorte = Math.min(canvas.height - origenY, Math.floor(altoDisponible * escala));
          const paginaCanvas = document.createElement('canvas');
          paginaCanvas.width = canvas.width;
          paginaCanvas.height = altoRecorte;
          paginaCanvas.getContext('2d').drawImage(
            canvas, 0, origenY, canvas.width, altoRecorte,
            0, 0, canvas.width, altoRecorte
          );
          const altoImagen = altoRecorte / escala;
          doc.addImage(paginaCanvas.toDataURL('image/png'), 'PNG', 40, y, w, altoImagen);
          origenY += altoRecorte;
          continuacion = true;

          if (origenY < canvas.height) { doc.addPage(); y = 40; }
          else y += altoImagen + 30;
        }
        return true;
      };
      // Ambas secciones existen en el DOM aunque una esté oculta; se muestran un instante para capturarlas
      const ocultas = [...document.querySelectorAll('#seccionGrupos.hidden-view, #seccionBracket.hidden-view')];
      ocultas.forEach((e) => e.classList.remove('hidden-view'));
      try {
        const gruposExportados = s.groups.length
          ? await seccion('panelGruposExport', 'Fase de Grupos')
          : false;
        if (s.bracket) {
          if (gruposExportados) { doc.addPage(); y = 40; }
          await seccion('panelBracketExport', 'Cuadro de Eliminación Directa');
        }
      } finally { ocultas.forEach((e) => e.classList.add('hidden-view')); }
      doc.save('resumen-torneo-tenis-mesa.pdf');
    } finally { setBusy(''); }
  };

  return (
    <div className="export-bar no-print">
      {isAdmin && vista === 'bracket' && <button className="btn-gold" style={{ padding: '0.6rem 1.1rem', fontSize: '0.82rem' }} onClick={finalizar} disabled={!!busy} title="Finalizar torneo y volver al registro"><Flag size={16} /> Fin de torneo</button>}
      <button className="btn-outline" style={{ padding: '0.6rem 1.1rem', fontSize: '0.82rem' }} onClick={png} disabled={!!busy}><ImageDown size={16} /> {busy === 'png' ? 'Generando…' : 'Descargar cuadro (PNG)'}</button>
      <button className="btn-primary" style={{ padding: '0.6rem 1.1rem', fontSize: '0.82rem' }} onClick={pdf} disabled={!!busy}><FileDown size={16} /> {busy === 'pdf' ? 'Generando…' : 'Exportar resumen a PDF'}</button>
    </div>
  );
}
