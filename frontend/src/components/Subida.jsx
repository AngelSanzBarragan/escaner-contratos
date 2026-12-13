import { useRef, useState } from 'react';

export default function Subida({ onArchivo, onDemo }) {
  const inputRef = useRef(null);
  const [arrastrando, setArrastrando] = useState(false);

  return (
    <section className="subida">
      <div
        className={`zona ${arrastrando ? 'zona-activa' : ''}`}
        onClick={() => inputRef.current.click()}
        onDragOver={(e) => { e.preventDefault(); setArrastrando(true); }}
        onDragLeave={() => setArrastrando(false)}
        onDrop={(e) => {
          e.preventDefault();
          setArrastrando(false);
          if (e.dataTransfer.files[0]) onArchivo(e.dataTransfer.files[0]);
        }}
      >
        <p className="zona-titulo">Sube tu documento</p>
        <p>Foto o PDF de un contrato, factura o etiqueta</p>
        <p className="zona-ayuda">Arrastra aquí o pulsa para elegir</p>
      </div>

      <input
        ref={inputRef}
        type="file"
        accept="image/*,application/pdf"
        hidden
        onChange={(e) => e.target.files[0] && onArchivo(e.target.files[0])}
      />

      <button className="link" onClick={onDemo}>Probar con un ejemplo</button>
    </section>
  );
}