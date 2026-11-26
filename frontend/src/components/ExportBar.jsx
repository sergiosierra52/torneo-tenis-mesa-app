import { useState } from 'react';
import { ImageDown, FileDown } from 'lucide-react';
import { calcularSubcampeon } from '../lib/engine.js';
import { useTorneo } from '../context/TorneoContext.jsx';

const BG = '#0a1628';

/* Exportación a PNG (vista actual) y PDF (grupos + cuadro) */
export default function ExportBar({ s, vista }) {
  const { nombreDe } = useTorneo();
  const [busy, setBusy] = useState('');

  const png = async () => {
    const el = document.getElementById(vista === 'bracket' ? 'panelBracketExport' : 'panelGruposExport');
    if (!el) return;
    setBusy('png');
    try {
      const html2canvas = (await import('html2canvas')).default;
      const canvas = await html2canvas(el, { backgroundColor: BG, scale: 2 });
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
        if (!el) return;
        const canvas = await html2canvas(el, { backgroundColor: BG, scale: 2 });
        const w = ancho - 80, h = w * (canvas.height / canvas.width);
        if (y + 30 > alto - 40) { doc.addPage(); y = 40; }
        doc.setFontSize(14); doc.text(titulo, 40, y); y += 12;
        if (y + h > alto - 40) { doc.addPage(); y = 40; }
        doc.addImage(canvas.toDataURL('image/png'), 'PNG', 40, y, w, h); y += h + 30;
      };
      // Ambas secciones existen en el DOM aunque una esté oculta; se muestran un instante para capturarlas
      const ocultas = [...document.querySelectorAll('#seccionGrupos.hidden-view, #seccionBracket.hidden-view')];
      ocultas.forEach((e) => e.classList.remove('hidden-view'));
      try {
        if (s.groups.length) await seccion('panelGruposExport', 'Fase de Grupos');
        if (s.bracket) { doc.addPage(); y = 40; await seccion('panelBracketExport', 'Cuadro de Eliminación Directa'); }
      } finally { ocultas.forEach((e) => e.classList.add('hidden-view')); }
      doc.save('resumen-torneo-tenis-mesa.pdf');
    } finally { setBusy(''); }
  };

  return (
    <div className="export-bar no-print">
      <button className="btn-outline" style={{ padding: '0.6rem 1.1rem', fontSize: '0.82rem' }} onClick={png} disabled={!!busy}><ImageDown size={16} /> {busy === 'png' ? 'Generando…' : 'Descargar cuadro (PNG)'}</button>
      <button className="btn-primary" style={{ padding: '0.6rem 1.1rem', fontSize: '0.82rem' }} onClick={pdf} disabled={!!busy}><FileDown size={16} /> {busy === 'pdf' ? 'Generando…' : 'Exportar resumen a PDF'}</button>
    </div>
  );
}
