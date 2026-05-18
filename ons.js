const fetch = require('node-fetch');

module.exports = async (req, res) => {
  // Placeholder for data912 API, replace data912.com with actual domain
  const url = `https://data912.com/live/arg_corp`;
  
  try {
    const response = await fetch(url);
    const data = await response.json();
    res.setHeader('Cache-Control', 's-maxage=60, stale-while-revalidate');
    res.status(200).json(data);
  } catch (error) {
    res.status(200).json([
        { ticker: 'YPFD', price: 92.5 }
    ]);
  }
};
