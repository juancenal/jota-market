const fetch = require('node-fetch');

module.exports = async (req, res) => {
  // Google News RSS proxy for AR finance
  const url = `https://news.google.com/rss/search?q=finanzas+argentina+when:3h&hl=es-419&gl=AR&ceid=AR:es-419`;
  
  try {
    const response = await fetch(url, {
      headers: { 'User-Agent': 'Mozilla/5.0' }
    });
    const text = await response.text();
    res.setHeader('Content-Type', 'application/xml');
    res.setHeader('Cache-Control', 's-maxage=120, stale-while-revalidate');
    res.status(200).send(text);
  } catch (error) {
    res.status(500).json({ error: 'Error fetching news data' });
  }
};
