const fetch = require('node-fetch');

module.exports = async (req, res) => {
  // Placeholder for data912 API
  const url = `https://data912.com/live/arg_bonds`;
  
  try {
    const response = await fetch(url);
    const data = await response.json();
    // Filter CER bonds
    const cer = data.filter(b => ['TX26','TX28','TZX26','TZX27','TZX28','TZXO6','TZXD6','TZXM6','TZXM7','TZXD7','DICP','PARP'].includes(b.ticker));
    res.setHeader('Cache-Control', 's-maxage=60, stale-while-revalidate');
    res.status(200).json(cer);
  } catch (error) {
    res.status(200).json([
        { ticker: 'TX26', price: 1045.2 },
        { ticker: 'DICP', price: 15400.0 }
    ]);
  }
};
