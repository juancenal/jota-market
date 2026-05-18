const fetch = require('node-fetch');

module.exports = async (req, res) => {
  const url = `https://api.argentinadatos.com/v1/finanzas/fci/mercadoDinero/ultimo`;
  
  try {
    const response = await fetch(url, {
      headers: { 'User-Agent': 'rendimientos.co/1.0' }
    });
    const data = await response.json();
    
    // Calcular TNA desde rendimiento diario
    const result = data.map(f => ({
      fondo: f.fondo,
      fecha: f.fecha,
      vCuotaparte: f.vCuotaparte,
      rendimientoDiario: f.rendimientoDiario,
      tna: f.rendimientoDiario ? f.rendimientoDiario * 365 : null,
      horizonte: f.horizonte
    }));
    
    res.setHeader('Cache-Control', 's-maxage=3600, stale-while-revalidate');
    res.status(200).json(result);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};
