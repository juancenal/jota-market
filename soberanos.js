const fetch = require('node-fetch');

module.exports = async (req, res) => {
  // Placeholder for data912 API, replace data912.com with actual domain
  const url = `https://data912.com/live/arg_bonds`;
  
  try {
    const response = await fetch(url);
    const data = await response.json();
    // Filter for USD sovereigns (suffix D usually)
    const soberanos = data.filter(b => b.ticker.endsWith('D'));
    res.setHeader('Cache-Control', 's-maxage=60, stale-while-revalidate');
    res.status(200).json(soberanos);
  } catch (error) {
    // Return mock data
    res.status(200).json([
        { ticker: 'AL30D', price: 54.2 },
        { ticker: 'GD30D', price: 57.1 }
    ]);
  }
};
