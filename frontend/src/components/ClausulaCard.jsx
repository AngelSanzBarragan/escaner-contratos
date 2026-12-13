import { useState } from 'react';

const ETIQUETAS = { rojo: 'Peligro', amarillo: 'Revisar', verde: 'Correcto' };

export default function ClausulaCard({ clausula }) {
  const [abierto, setAbierto] = useState(false);
  const [copiado, setCopiado] = useState(false);

  const copiar = async () => {
    await navigator.clipboard.writeText(clausula.email_negociacion);
    setCopiado(true);
    setTimeout(() => setCopiado(false), 2000);
  };

  return (
    <div className={`card card-${clausula.color}`}>
      <span className={`etiqueta etiqueta-${clausula.color}`}>{ETIQUETAS[clausula.color]}</span>
      <h3>{clausula.titulo}</h3>
      <p>{clausula.explicacion}</p>

      <button className="link" onClick={() => setAbierto(!abierto)}>
        {abierto ? 'Ocultar texto original' : 'Ver texto original'}
      </button>
      {abierto && <blockquote>{clausula.fragmento_original}</blockquote>}

      {clausula.email_negociacion && (
        <button className="btn-copiar" onClick={copiar}>
          {copiado ? '¡Copiado!' : 'Copiar mensaje para negociar'}
        </button>
      )}
    </div>
  );
}