const express = require('express');
const path = require('path');
const fs = require('fs');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

// CORS
app.use((req, res, next) => {
  res.header('Access-Control-Allow-Origin', '*');
  next();
});

// ─── /api/config ───
app.get('/api/config', (req, res) => {
  let cfg = '{}';
  try {
    cfg = fs.readFileSync(path.join(__dirname, 'public', 'config.json'), 'utf8');
  } catch (error) {
    console.warn('config.json not found, returning empty config.');
  }
  res.setHeader('Content-Type', 'application/json');
  res.setHeader('Cache-Control', 'public, max-age=3600');
  res.send(cfg);
});

// ─── /api/fci ─── (proxy ArgentinaDatos)
app.get('/api/fci', async (req, res) => {
  // Try using the actual logic since this is meant to work locally
  try {
    const handler = require('./api/cafci');
    await handler(req, res);
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

// ─── /api/visits ───
let visits = 0;
app.get('/api/visits', (req, res) => {
  visits++;
  res.json({ visits });
});

// ─── Serverless mocks para entorno local ───
const SERVERLESS_MOCKS = {
  '/api/mundo': { _mock: true, _note: 'Datos en vivo solo en Vercel', chart: { result: [] } },
  '/api/news': { _mock: true, _note: 'Noticias en vivo solo en Vercel', items: [] },
  '/api/dolar': [
    { casa: "oficial", compra: 880, venta: 920 },
    { casa: "blue", compra: 1020, venta: 1040 },
    { casa: "bolsa", compra: 1010, venta: 1030 },
    { casa: "contadoconliqui", compra: 1050, venta: 1070 },
    { casa: "tarjeta", compra: 1472, venta: 1472 },
    { _mock: true }
  ],
  '/api/lecaps': { _mock: true, _note: 'LECAPs en vivo solo en Vercel', items: [] },
  '/api/soberanos': { _mock: true, _note: 'Soberanos en vivo solo en Vercel', items: [] },
  '/api/ons': { _mock: true, _note: 'ONs en vivo solo en Vercel', items: [] },
  '/api/cer': { _mock: true, _note: 'CER en vivo solo en Vercel', items: [] },
  '/api/cer-precios': { _mock: true, _note: 'CER precios en vivo solo en Vercel', items: [] },
  '/api/cer-ultimo': { _mock: true, _note: 'CER último en vivo solo en Vercel', valor: null },
};

Object.entries(SERVERLESS_MOCKS).forEach(([route, mock]) => {
  app.get(route, (req, res) => res.json(mock));
});

// Fallback → index.html
app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

app.listen(PORT, () => {
  console.log(`\n🚀 Rendimientos AR local server running at http://localhost:${PORT}`);
  console.log('   → Secciones: /  (Mundo, ARS, Bonos, ONs)');
  console.log('   → API local:  /api/config  /api/fci  /api/visits');
  console.log('   → API Vercel Mocks cargados.');
});
