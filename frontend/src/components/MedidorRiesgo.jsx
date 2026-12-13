const COLORES = { bajo: '#30a46c', medio: '#f5a524', alto: '#e5484d' };
const LARGO = 282.74; // longitud del semicírculo

export default function MedidorRiesgo({ puntuacion, nivel }) {
  const color = COLORES[nivel];
  const relleno = (puntuacion / 100) * LARGO;

  return (
    <div className="medidor">
      <svg viewBox="0 0 200 110" width="260">
        <path d="M 10 100 A 90 90 0 0 1 190 100" fill="none" stroke="#e6e8eb" strokeWidth="16" strokeLinecap="round" />
        <path d="M 10 100 A 90 90 0 0 1 190 100" fill="none" stroke={color} strokeWidth="16" strokeLinecap="round" strokeDasharray={`${relleno} ${LARGO}`} />
        <text x="100" y="90" textAnchor="middle" fontSize="34" fontWeight="700" fill={color}>{puntuacion}</text>
      </svg>
      <p className="nivel" style={{ color }}>Riesgo {nivel}</p>
    </div>
  );
}