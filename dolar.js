const fetch = require('node-fetch');

module.exports = async (req, res) => {
  try {
    const response = await fetch('https://dolarapi.com/v1/dolares');
    const data = await response.json();
    res.setHeader('Cache-Control', 's-maxage=60, stale-while-revalidate');
    res.status(200).json(data);
  } catch (error) {
    res.status(500).json({ error: 'Error fetching dolar data' });
  }
};
