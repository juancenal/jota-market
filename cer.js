const fetch = require('node-fetch');

module.exports = async (req, res) => {
  // BCRA CER index - Variable 31
  // We need T-10, but typically we fetch a range and filter in the frontend
  const today = new Date();
  const past = new Date();
  past.setDate(today.getDate() - 30);
  
  const from = past.toISOString().slice(0, 10);
  const to = today.toISOString().slice(0, 10);
  
  const url = `https://api.bcra.gob.ar/estadisticas/v2.0/datosvariable/31/${from}/${to}`;
  
  try {
    const response = await fetch(url);
    const data = await response.json();
    res.setHeader('Cache-Control', 's-maxage=3600, stale-while-revalidate');
    res.status(200).json(data);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};
