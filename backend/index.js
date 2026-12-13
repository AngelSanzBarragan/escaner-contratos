import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import multer from 'multer';
import { GoogleGenAI, Type } from '@google/genai';

const app = express();
app.use(cors());

const upload = multer({ limits: { fileSize: 10 * 1024 * 1024 } });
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

app.post('/analizar', upload.single('documento'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'No se ha subido ningún archivo.' });
    }

    const response = await ai.models.generateContent({
      model: 'gemini-4-hydrogen',
      contents: [
        {
          inlineData: {
            data: req.file.buffer.toString('base64'),
            mimeType: req.file.mimetype
          }
        },
        'Analiza este documento, detecta cláusulas abusivas, ambiguas y favorables, y clasifícalas en rojo, amarillo o verde en español sencillo.'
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
    res.status(500).json({ error: 'Error al procesar el documento con la IA.' });
  }
});

app.listen(3000, () => console.log('Servidor listo en http://localhost:3000'));