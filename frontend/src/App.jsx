import { useState } from 'react';
import datosMock from './mock/mock.json';
import MedidorRiesgo from './components/MedidorRiesgo';
import ClausulaCard from './components/ClausulaCard';
import Subida from './components/Subida';
import Analizando from './components/Analizando';
import './App.css';

const API_BASE = 'https://escaner-contratos-api.onrender.com';
const ORDEN = { rojo: 0, amarillo: 1, verde: 2 };
const MAX_MB = 10;

export default function App() {
  const [pantalla, setPantalla] = useState('subida');
  const [resultado, setResultado] = useState(null);
  const [error, setError] = useState('');

  const fallo = (mensaje) => {
    setError(mensaje);
    setPantalla('error');
  };

  const analizar = async (archivo) => {
    if (archivo.size > MAX_MB * 1024 * 1024) {
      return fallo(`El archivo pesa más de ${MAX_MB} MB.`);
    }
    setPantalla('analizando');
    try {
      const formData = new FormData();
      formData.append('documento', archivo);
      const res = await fetch(`${API_BASE}/analizar`, { method: 'POST', body: formData });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Error al analizar el documento.');
      setResultado(data);
      setPantalla('resultado');
    } catch (err) {
      fallo(err.message || 'No se pudo conectar con el servidor. Inténtalo de nuevo en unos segundos.');
    }
  };

  const verDemo = async () => {
    setPantalla('analizando');
    try {
      const res = await fetch(`${API_BASE}/ejemplo`);
      if (!res.ok) throw new Error();
      setResultado(await res.json());
    } catch {
      setResultado(datosMock);
    }
    setPantalla('resultado');
  };

  const reiniciar = () => {
    setResultado(null);
    setPantalla('subida');
  };

  return (
    <main className="contenedor">
      <h1>Escáner de letra pequeña</h1>

      {pantalla === 'subida' && <Subida onArchivo={analizar} onDemo={verDemo} />}
      {pantalla === 'analizando' && <Analizando />}

      {pantalla === 'error' && (
        <div className="error">
          <p>{error}</p>
          <button className="btn-copiar" onClick={reiniciar}>Volver a intentar</button>
        </div>
      )}

      {pantalla === 'resultado' && (
        <>
          <MedidorRiesgo puntuacion={resultado.puntuacion_riesgo} nivel={resultado.nivel_global} />
          <p className="resumen">{resultado.resumen}</p>
          {[...resultado.clausulas]
            .sort((a, b) => ORDEN[a.color] - ORDEN[b.color])
            .map((c, i) => <ClausulaCard key={i} clausula={c} />)}
          <button className="btn-copiar" onClick={reiniciar}>Analizar otro documento</button>
        </>
      )}
    </main>
  );
}