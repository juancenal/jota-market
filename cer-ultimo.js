const fetch = require('node-fetch');

module.exports = async (req, res) => {
  // BCRA CER index - Variable 31
  const today = new Date();
  const past = new Date();
  past.setDate(today.getDate() - 30);
  
  const from = past.toISOString().slice(0, 10);
  const to = today.toISOString().slice(0, 10);
  
  const url = `https://api.bcra.gob.ar/estadisticas/v2.0/datosvariable/31/${from}/${to}?limit=1`;
  
  try {
    const response = await fetch(url);
    const data = await response.json();
    const ultimo = data.results && data.results.length > 0 ? data.results[0] : null;
    
    res.setHeader('Cache-Control', 's-maxage=3600, stale-while-revalidate');
    res.status(200).json(ultimo);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};
