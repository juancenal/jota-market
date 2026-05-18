const fetch = require('node-fetch');

module.exports = async (req, res) => {
  // Placeholder for data912 API, replace data912.com with actual domain
  const url = `https://data912.com/live/arg_notes`;
  
  try {
    const response = await fetch(url);
    const data = await response.json();
    res.setHeader('Cache-Control', 's-maxage=60, stale-while-revalidate');
    res.status(200).json(data);
  } catch (error) {
    // Return mock data for now since we don't know the domain
    res.status(200).json([
        { ticker: 'S31M5', price: 105.2, maturity: '2025-03-31' },
        { ticker: 'S30J5', price: 98.4, maturity: '2025-06-30' }
    ]);
  }
};
