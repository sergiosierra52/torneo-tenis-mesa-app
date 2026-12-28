/* Mesas de tenis de mesa en 3D, con dos personas peloteando (solo dibujo: el texto va aparte) */
const CAMISA_1 = '#f58a1f', CAMISA_2 = '#13a892';

/* De frente (frente) o de espaldas. El origen son los pies. */
function Persona({ x, y, esc, camisa, frente, clase }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${esc})`}>
      <ellipse className="esc-sombra" cx="0" cy="0" rx="22" ry="6" />
      <g className={`esc-cuerpo ${clase}`}>
        <path d="M-6 -44 L-11 -4 M6 -44 L11 -4" className="esc-piel-linea" strokeWidth="7" />
        <path d="M-15 -1 h9 M6 -1 h9" stroke="#fff" strokeWidth="5" strokeLinecap="round" />
        <path d="M-12 -54 H12 L14 -34 H2 L0 -42 L-2 -34 H-14 Z" className="esc-short" />
        <path d="M-11 -76 L-20 -62 L-13 -54" className="esc-piel-linea" strokeWidth="6" />
        <rect x="-13" y="-83" width="26" height="34" rx="9" fill={camisa} />
        <circle cx="0" cy="-94" r="10" className="esc-piel" />
        <path d={frente ? 'M-10 -95 A10 10 0 0 1 10 -95 Q0 -101 -10 -95 Z' : 'M-10 -92 A10 10 0 1 1 10 -92 Q0 -84 -10 -92 Z'} className="esc-pelo" />
        <g className={`esc-brazo ${clase}`}>
          <path d="M11 -76 L22 -62 L28 -68" className="esc-piel-linea" strokeWidth="6" />
          <ellipse cx="32" cy="-75" rx="8" ry="9" className="esc-raqueta" />
        </g>
      </g>
    </g>
  );
}

/* La mesa vista desde una cabecera: para el salón */
export function EscenaMesa({ jugando }) {
  return (
    <svg className={'escena' + (jugando ? ' viva' : '')} viewBox="0 34 220 262" aria-hidden="true">
      <ellipse className="esc-sombra" cx="110" cy="238" rx="98" ry="20" />
      {jugando && <Persona x={104} y={118} esc={0.76} camisa={CAMISA_1} frente clase="lejos" />}
      <path d="M42 200 V240 M178 200 V240 M66 150 V204 M154 150 V204" className="esc-pata" />
      <polygon points="28,190 192,190 192,199 28,199" className="esc-canto" />
      <polygon points="61,96 159,96 192,190 28,190" className="esc-tapa" />
      <polygon points="61,96 110,96 110,190 28,190" className="esc-brillo" />
      <path d="M110 96 V190" className="esc-linea" />
      <polygon points="38,136 182,136 182,119 38,119" className="esc-red" />
      <path d="M38 119 H182" className="esc-red-borde" />
      <path d="M38 116 V140 M182 116 V140" className="esc-poste" />
      {jugando && <Persona x={86} y={288} esc={1} camisa={CAMISA_2} clase="cerca" />}
      {jugando && <g className="esc-bola-x"><g className="esc-bola-y"><circle r="5" className="esc-bola" /></g></g>}
    </svg>
  );
}

/* De perfil, mirando a la derecha */
function Perfil({ x, camisa, espejo, clase }) {
  return (
    <g transform={`translate(${x} 164) scale(${espejo ? -1 : 1} 1)`}>
      <ellipse className="esc-sombra" cx="0" cy="0" rx="26" ry="5" />
      <g className={`esc-cuerpo ${clase}`}>
        <path d="M-3 -46 L-8 -24 L-15 -4 M2 -46 L12 -26 L10 -4" className="esc-piel-linea" strokeWidth="7" />
        <path d="M-17 -1 h9 M8 -1 h9" stroke="#fff" strokeWidth="5" strokeLinecap="round" />
        <path d="M-10 -56 H9 L15 -36 L5 -32 L0 -42 L-6 -30 L-14 -35 Z" className="esc-short" />
        <rect x="-10" y="-86" width="21" height="36" rx="9" fill={camisa} transform="rotate(9 0 -52)" />
        <circle cx="10" cy="-97" r="10" className="esc-piel" />
        <path d="M18 -103 A10 10 0 1 0 3 -90 Q7 -99 18 -103 Z" className="esc-pelo" />
        <g className={`esc-brazo ${clase}`}>
          <path d="M6 -78 L15 -64 L26 -69" className="esc-piel-linea" strokeWidth="6" />
          <ellipse cx="31" cy="-76" rx="5" ry="9" className="esc-raqueta" />
        </g>
      </g>
    </g>
  );
}

/* La mesa vista de lado: para cuando se entra en ella */
export function EscenaLado({ jugando }) {
  return (
    <svg className={'escena lado' + (jugando ? ' viva' : '')} viewBox="0 0 364 176" aria-hidden="true">
      <ellipse className="esc-sombra" cx="184" cy="163" rx="116" ry="9" />
      <path d="M124 128 V152 M264 128 V152 M100 130 V164 M248 130 V164" className="esc-pata" />
      <polygon points="86,126 262,126 262,133 86,133" className="esc-canto" />
      <polygon points="262,126 282,104 282,111 262,133" className="esc-canto claro" />
      <polygon points="106,104 282,104 262,126 86,126" className="esc-tapa" />
      <path d="M96 115 H272" className="esc-linea" />
      <polygon points="170,130 198,100 198,84 170,114" className="esc-red" />
      <path d="M170 114 L198 84" className="esc-red-borde" />
      <path d="M170 112 V132 M198 82 V102" className="esc-poste" />
      <Perfil x={36} camisa={CAMISA_1} clase="izq" />
      <Perfil x={328} camisa={CAMISA_2} espejo clase="der" />
      {jugando && <g className="esc-bola-x"><g className="esc-bola-y"><circle r="4.5" className="esc-bola" /></g></g>}
    </svg>
  );
}
