const fetch = require('node-fetch');

module.exports = async (req, res) => {
  const symbol = req.query.symbol || '^GSPC';
  const range = req.query.range || '1d';
  
  // Yahoo Finance v8 chart API
  const url = `https://query2.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(symbol)}?interval=5m&range=${range}`;
  
  try {
    const response = await fetch(url, {
      headers: { 'User-Agent': 'Mozilla/5.0' }
    });
    const data = await response.json();
    res.setHeader('Cache-Control', 's-maxage=60, stale-while-revalidate');
    res.status(200).json(data);
  } catch (error) {
    res.status(500).json({ error: 'Error fetching mundo data' });
  }
};
