import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import multer from 'multer';
import { GoogleGenAI, Type } from '@google/genai';

const app = express();
app.use(cors());

const TIPOS_PERMITIDOS = ['application/pdf', 'image/jpeg', 'image/png', 'image/webp'];

const upload = multer({
  limits: { fileSize: 10 * 1024 * 1024 }, // 10 MB máx.
  fileFilter: (req, file, cb) => {
    if (TIPOS_PERMITIDOS.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error('Formato no soportado. Sube un PDF o una imagen (JPG, PNG o WebP).'));
    }
  }
});

const ai = new GoogleGenAI({});

const esquemaRespuesta = {
  type: Type.OBJECT,
  properties: {
    resumen: { type: Type.STRING, description: 'Resumen claro en 2 frases de qué trata el documento.' },
    puntuacion_riesgo: { type: Type.NUMBER, description: 'Puntuación de riesgo de 0 (muy seguro) a 100 (muy abusivo).' },
    nivel_global: { type: Type.STRING, enum: ['bajo', 'medio', 'alto'] },
    clausulas: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          color: { type: Type.STRING, enum: ['rojo', 'amarillo', 'verde'] },
          titulo: { type: Type.STRING },
          fragmento_original: { type: Type.STRING },
          explicacion: { type: Type.STRING },
          email_negociacion: { type: Type.STRING, description: 'Texto corto y educado para negociar si es rojo o amarillo. Vacío si es verde.' }
        },
        required: ['color', 'titulo', 'fragmento_original', 'explicacion', 'email_negociacion']
      }
    }
  },
  required: ['resumen', 'puntuacion_riesgo', 'nivel_global', 'clausulas']
};

// Análisis precargado para el botón "Probar con contrato de ejemplo"
const analisisEjemplo = {
  resumen: "Es un contrato de alquiler de una vivienda en Madrid entre una empresa propietaria y un inquilino particular por 1.100 euros al mes. Aunque el objeto del contrato es estándar, incluye múltiples cláusulas ilegales y muy abusivas que anulan tus derechos básicos y te cargan gastos que corresponden al dueño.",
  puntuacion_riesgo: 92,
  nivel_global: "alto",
  clausulas: [
    {
      color: "rojo",
      titulo: "Renuncia a irte antes del año y penalización total",
      fragmento_original: "el arrendatario renuncia expresamente al derecho de desistimiento anticipado; en caso de abandonar la vivienda antes de finalizar el año pactado, el arrendatario estará obligado a abonar al arrendador el 100% de las mensualidades restantes hasta completar la anualidad íntegra",
      explicacion: "Esta cláusula es ilegal. Por ley puedes dejar el piso una vez pasados los primeros 6 meses avisando con 30 días de antelación, y la indemnización máxima pactable es de un mes por año que falte por cumplir, nunca todos los meses restantes.",
      email_negociacion: "Hola, respecto a la cláusula segunda sobre la duración y el desistimiento, me gustaría ajustarla a la normativa legal para poder desistir pasados los primeros seis meses con preaviso de treinta días y sin penalizaciones desproporcionadas. ¿Podemos modificar este punto?"
    },
    {
      color: "rojo",
      titulo: "Subida de alquiler libre y solo al alza",
      fragmento_original: "Cada año la renta se actualizará al alza según el índice de precios o el criterio de mercado que determine el arrendador, sin que en ningún caso dicha revisión pueda suponer una reducción de la renta vigente.",
      explicacion: "El propietario no puede subirte la renta según su propio criterio de mercado ni impedir que baje si el índice legal fuera negativo. Las actualizaciones anuales están topadas por el índice oficial que marque la ley.",
      email_negociacion: "Hola, sobre la cláusula tercera, agradecería que la actualización anual de la renta se ajuste estrictamente al índice oficial legal vigente, eliminando la referencia al criterio de mercado y a que solo pueda revisarse al alza."
    },
    {
      color: "rojo",
      titulo: "Fianza excesiva en efectivo y retención por desgaste normal",
      fragmento_original: "entrega en metálico la cantidad de cuatro mil cuatrocientos euros (4.400,00 €), equivalentes a cuatro (4) mensualidades de renta en concepto de fianza y depósito de garantía. Las partes acuerdan que el arrendador podrá retener íntegramente dicho importe si al finalizar el contrato la vivienda presentara cualquier señal de desgaste por uso habitual o requiriera trabajos de pintura.",
      explicacion: "Te exigen cuatro meses de depósito cuando el límite legal en vivienda habitual es de un mes de fianza más dos de garantía adicional, y además el pago en efectivo supera el tope legal para operaciones con empresas. Tampoco pueden quedarse el dinero por el desgaste normal de vivir en el piso ni por tener que pintarlo.",
      email_negociacion: "Hola, en la cláusula cuarta el depósito supera el máximo legal de tres mensualidades y el límite de pago en efectivo. Propongo ajustarlo a la garantía legal mediante transferencia y aclarar que no se descontará dinero por el desgaste habitual de la vivienda."
    },
    {
      color: "rojo",
      titulo: "Obligación de pagar averías graves y desgaste del tiempo",
      fragmento_original: "El arrendatario asume la obligación de costear y ejecutar a su exclusivo cargo todas las reparaciones que requiera la vivienda durante la vigencia del contrato, incluyendo expresamente averías de la caldera, instalaciones eléctricas, tuberías, electrodomésticos y cualquier elemento estructural derivado del desgaste normal por el paso del tiempo.",
      explicacion: "Es nula de pleno derecho. La ley obliga al dueño a pagar todas las reparaciones necesarias para conservar la vivienda habitable, como la caldera, tuberías, electricidad o estructura, salvo que el daño sea culpa tuya por un mal uso.",
      email_negociacion: "Hola, respecto a la cláusula sexta, debemos adaptarla a la ley para que las reparaciones estructurales, de caldera, tuberías, electrodomésticos e instalaciones por desgaste o antigüedad corran a cargo de la propiedad, asumiendo yo solo el mantenimiento cotidiano o daños por mal uso."
    },
    {
      color: "rojo",
      titulo: "Entrada libre del propietario sin aviso ni permiso",
      fragmento_original: "El arrendador, o la persona que este designe, se reserva el derecho de acceder libremente al interior de la vivienda en cualquier momento y sin necesidad de previo aviso ni consentimiento del arrendatario, utilizando su propio juego de llaves",
      explicacion: "Es completamente ilegal y atenta contra la inviolabilidad de tu domicilio. Mientras dure el contrato, es tu casa y nadie puede entrar sin tu autorización expresa, ni siquiera el propietario con sus llaves.",
      email_negociacion: "Hola, necesito eliminar la cláusula séptima del contrato, ya que por ley no es posible permitir el acceso a la vivienda sin previo aviso ni sin mi consentimiento expreso. Si en algún momento hiciera falta entrar, siempre podemos acordar día y hora."
    },
    {
      color: "amarillo",
      titulo: "Pago de derramas, comunidad e impuestos sin importe fijo",
      fragmento_original: "el arrendatario asumirá el pago de las cuotas ordinarias y extraordinarias de la comunidad de propietarios, así como el Impuesto sobre Bienes Inmuebles (IBI) y la tasa de basuras, cuyos importes exactos le serán comunicados anualmente por la propiedad.",
      explicacion: "Que pagues tus suministros de agua o luz es normal, pero hacerte pagar derramas extraordinarias del edificio es abusivo porque mejoran la propiedad del casero. Además, para poder cobrarte el IBI o la comunidad, la ley exige que su importe anual exacto figure por escrito en el contrato desde el inicio.",
      email_negociacion: "Hola, en la cláusula quinta me gustaría aclarar que las cuotas extraordinarias o derramas de la comunidad correspondan a la propiedad y, en caso de asumir algún gasto como la comunidad ordinaria o el IBI, dejar indicado su importe anual actual por escrito en el contrato."
    },
    {
      color: "amarillo",
      titulo: "Prohibición de mascotas y límite estricto de visitas",
      fragmento_original: "Queda estrictamente prohibida la tenencia de cualquier tipo de animal doméstico en la vivienda, así como alojar a terceras personas o familiares por un periodo superior a tres días sin autorización previa y por escrito del arrendador. El incumplimiento de esta cláusula será causa de resolución inmediata del contrato.",
      explicacion: "Prohibir mascotas es legal si se pacta, aunque puedes negociarlo. Sin embargo, prohibirte alojar a familiares o visitas más de tres días bajo amenaza de echarte es desproporcionado e invade tu privacidad dentro de tu propio hogar.",
      email_negociacion: "Hola, sobre la cláusula octava, me gustaría eliminar la restricción de no poder alojar a familiares o invitados durante más de tres días sin permiso por escrito, ya que limita el uso normal y privado de la vivienda."
    },
    {
      color: "verde",
      titulo: "Objeto y uso de la vivienda",
      fragmento_original: "El arrendador cede en arrendamiento al arrendatario la vivienda situada en Calle del Olivo 18, 3.º B, Madrid, con una superficie útil de 68 m².",
      explicacion: "Indica claramente la dirección del piso, su tamaño y que se alquila como tu vivienda habitual en buen estado y con inventario firmado. Es una cláusula normal y correcta.",
      email_negociacion: ""
    }
  ]
};

// Comprobar estado del servidor
app.get('/health', (req, res) => {
  res.json({ status: 'ok' });
});

// Devolver el contrato de ejemplo al instante
app.get('/ejemplo', (req, res) => {
  res.json(analisisEjemplo);
});

// Analizar un archivo real
app.post('/analizar', (req, res) => {
  upload.single('documento')(req, res, async (err) => {
    if (err) {
      if (err.code === 'LIMIT_FILE_SIZE') {
        return res.status(400).json({ error: 'El archivo supera el límite de 10 MB.' });
      }
      return res.status(400).json({ error: err.message });
    }

    if (!req.file) {
      return res.status(400).json({ error: 'No se ha subido ningún archivo.' });
    }

    try {
      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: [
          {
            inlineData: {
              data: req.file.buffer.toString('base64'),
              mimeType: req.file.mimetype
            }
          },
          'Analiza este documento, detecta cláusulas abusivas, ambiguas y favorables, y clasifícalas en rojo, amarillo o verde en español sencillo. Ordena la lista poniendo primero las rojas, luego las amarillas y por último las verdes.'
        ],
        config: {
          systemInstruction: 'Eres un experto en defensa del consumidor y revisión de contratos. Traduces la letra pequeña a lenguaje claro sin tecnicismos.',
          responseMimeType: 'application/json',
          responseSchema: esquemaRespuesta
        }
      });

      res.json(JSON.parse(response.text));
    } catch (error) {
      console.error('Error analizando documento:', error);
      res.status(500).json({ error: 'Error al procesar el documento con la IA. Inténtalo de nuevo.' });
    }
  });
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`Servidor listo en http://localhost:${PORT}`));