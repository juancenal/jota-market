/**
 * Rendimientos AR - Frontend Logic
 */

let configData = { wallets: [], fcis: [], lecaps: [], soberanos: [], ons: [] };
let activeBono = null;
let yieldCurveChart = null;
let cashflowChart = null;
let simuladorChart = null;
let sparklineCharts = {};
window.bondRegistry = {};
let portfolio = JSON.parse(localStorage.getItem('user_portfolio')) || [];

// Initialization
document.addEventListener('DOMContentLoaded', async () => {
  initTabs();
  initTheme();
  initModal();
  initSorting();
  initSimulator();
  initPortfolio();
  
  await fetchConfig();
  
  const loadAll = () => {
    Promise.allSettled([
      fetchMundo(),
      fetchDolar(),
      fetchNews(),
      fetchBilleteras(),
      fetchFCIs(),
      fetchLecaps(),
      fetchSoberanos(),
      fetchONs(),
      fetchCER()
    ]).then(() => {
      renderPortfolio();
    });
  };
  
  loadAll();
  setInterval(loadAll, 180000); // Poll every 3 min
});

// UI Logic
function initTabs() {
  const tabs = document.querySelectorAll('.tab-btn');
  tabs.forEach(tab => {
    tab.addEventListener('click', () => {
      tabs.forEach(t => t.classList.remove('active'));
      document.querySelectorAll('.section').forEach(s => s.classList.remove('active'));
      tab.classList.add('active');
      document.getElementById(tab.dataset.target).classList.add('active');
    });
  });
}

function initTheme() {
  const toggle = document.getElementById('theme-toggle');
  const html = document.documentElement;
  const saved = localStorage.getItem('theme');
  if (saved) html.setAttribute('data-theme', saved);
  
  toggle.addEventListener('click', () => {
    const current = html.getAttribute('data-theme');
    const next = current === 'dark' ? 'light' : 'dark';
    html.setAttribute('data-theme', next);
    localStorage.setItem('theme', next);
    
    // Update charts theme
    if (yieldCurveChart) {
      yieldCurveChart.options.scales.x.grid.color = next === 'dark' ? '#30363d' : '#d0d7de';
      yieldCurveChart.options.scales.y.grid.color = next === 'dark' ? '#30363d' : '#d0d7de';
      yieldCurveChart.update();
    }
  });
}

// Sorting logic
function initSorting() {
  document.querySelectorAll('th[data-sort]').forEach(th => {
    th.addEventListener('click', () => {
      const table = th.closest('table');
      const tbody = table.querySelector('tbody');
      const type = th.dataset.type;
      const index = Array.from(th.parentNode.children).indexOf(th);
      const isAsc = th.classList.contains('sort-asc');
      
      table.querySelectorAll('th').forEach(t => t.classList.remove('sort-asc', 'sort-desc'));
      th.classList.add(isAsc ? 'sort-desc' : 'sort-asc');
      
      const rows = Array.from(tbody.querySelectorAll('tr'));
      rows.sort((a, b) => {
        let valA = a.children[index].textContent.trim();
        let valB = b.children[index].textContent.trim();
        
        if (type === 'number') {
          valA = Number(valA.replace(/[^0-9.-]+/g,""));
          valB = Number(valB.replace(/[^0-9.-]+/g,""));
          return isAsc ? valB - valA : valA - valB;
        } else {
          return isAsc ? valB.localeCompare(valA) : valA.localeCompare(valB);
        }
      });
      
      tbody.innerHTML = '';
      rows.forEach(row => tbody.appendChild(row));
    });
  });
}

// Modal & Inverse Calculator
function initModal() {
  const modal = document.getElementById('calc-modal');
  const close = document.getElementById('close-calc');
  const priceInput = document.getElementById('calc-price');
  const ytmInput = document.getElementById('calc-target-ytm');

  close.addEventListener('click', () => modal.classList.remove('active'));
  
  // Forward calculation (Price -> YTM)
  priceInput.addEventListener('input', (e) => {
    if (!activeBono) return;
    const price = parseFloat(e.target.value);
    if (!price || isNaN(price)) return;
    
    const { ytm, duration } = calculateBondMetrics(activeBono.flows, price);
    document.getElementById('calc-ytm').textContent = (ytm * 100).toFixed(2) + '%';
    document.getElementById('calc-dur').textContent = duration.toFixed(2) + ' años';
    
    // Update YTM input without triggering its event
    ytmInput.value = (ytm * 100).toFixed(2);
  });
  
  // Inverse calculation (YTM -> Price)
  ytmInput.addEventListener('input', (e) => {
    if (!activeBono) return;
    const targetYtm = parseFloat(e.target.value) / 100;
    if (isNaN(targetYtm)) return;
    
    const price = calculatePriceFromYTM(activeBono.flows, targetYtm);
    document.getElementById('calc-ytm').textContent = (targetYtm * 100).toFixed(2) + '%';
    
    // Update Price input without triggering its event
    priceInput.value = price.toFixed(2);
    
    // Recalculate duration at this YTM
    const { duration } = calculateBondMetrics(activeBono.flows, price);
    document.getElementById('calc-dur').textContent = duration.toFixed(2) + ' años';
  });
  
  // WhatsApp Share
  document.getElementById('btn-whatsapp').addEventListener('click', () => {
    if (!activeBono) return;
    const price = priceInput.value;
    const ytm = document.getElementById('calc-ytm').textContent;
    const dur = document.getElementById('calc-dur').textContent;
    const text = `🚨 ¡Oportunidad!\nEl bono *${activeBono.ticker}* cotiza a $${price} con una *TIR de ${ytm}* y Duration de ${dur}.\n\nMíralo en Rendimientos AR 📈`;
    window.open(`https://api.whatsapp.com/send?text=${encodeURIComponent(text)}`, '_blank');
  });

  // Add to Portfolio
  document.getElementById('btn-add-portfolio').addEventListener('click', () => {
    if (!activeBono) return;
    const qty = prompt(`¿Cuántos nominales de ${activeBono.ticker} compraste?`);
    if (!qty || isNaN(qty)) return;
    const price = priceInput.value;
    portfolio.push({ ticker: activeBono.ticker, qty: Number(qty), buyPrice: Number(price) });
    localStorage.setItem('user_portfolio', JSON.stringify(portfolio));
    alert(`${qty} nominales de ${activeBono.ticker} añadidos a tu Portafolio.`);
    renderPortfolio();
  });
}

function openCalculator(bono, currentPrice) {
  activeBono = bono;
  document.getElementById('calc-title').textContent = `Calculadora: ${bono.ticker}`;
  const input = document.getElementById('calc-price');
  input.value = currentPrice;
  input.dispatchEvent(new Event('input'));
  document.getElementById('calc-modal').classList.add('active');
  
  drawCashflowChart(bono.flows);
}

// Math Formulas
function calculateBondMetrics(flows, currentPrice) {
  if (!flows || flows.length === 0) return { ytm: 0, duration: 0 };
  const today = new Date();
  const futureFlows = flows.filter(f => (new Date(f.date) - today) > 0);
  if (futureFlows.length === 0) return { ytm: 0, duration: 0 };
  
  let ytm = 0.1;
  let diff = 1;
  let iterations = 0;
  
  while (Math.abs(diff) > 0.0001 && iterations < 100) {
    let fPrice = 0;
    let dPrice = 0;
    for (const f of flows) {
      const days = (new Date(f.date) - today) / 86400000;
      if (days <= 0) continue;
      const years = days / 365;
      const cf = f.amortization + f.interest;
      const discount = Math.pow(1 + ytm, years);
      fPrice += cf / discount;
      dPrice -= (years * cf) / Math.pow(1 + ytm, years + 1);
    }
    diff = fPrice - currentPrice;
    ytm = ytm - (diff / dPrice);
    iterations++;
  }
  
  let macDur = 0;
  let totalPV = 0;
  for (const f of flows) {
    const days = (new Date(f.date) - today) / 86400000;
    if (days <= 0) continue;
    const years = days / 365;
    const cf = f.amortization + f.interest;
    const pv = cf / Math.pow(1 + ytm, years);
    totalPV += pv;
    macDur += pv * years;
  }
  
  return { ytm, duration: totalPV > 0 ? macDur / totalPV : 0 };
}

function calculatePriceFromYTM(flows, targetYtm) {
  if (!flows || flows.length === 0) return 0;
  const today = new Date();
  let price = 0;
  for (const f of flows) {
    const days = (new Date(f.date) - today) / 86400000;
    if (days <= 0) continue;
    const years = days / 365;
    const cf = f.amortization + f.interest;
    price += cf / Math.pow(1 + targetYtm, years);
  }
  return price;
}

// Charts
function drawYieldCurve(dataPoints) {
  const ctx = document.getElementById('soberanos-chart');
  if (!ctx) return;
  
  const leyLocal = dataPoints.filter(d => d.ley === 'local').map(d => ({x: d.duration, y: d.ytm * 100, ticker: d.ticker}));
  const leyNY = dataPoints.filter(d => d.ley === 'ny').map(d => ({x: d.duration, y: d.ytm * 100, ticker: d.ticker}));
  
  const html = document.documentElement;
  const gridColor = html.getAttribute('data-theme') === 'dark' ? '#30363d' : '#d0d7de';

  if (yieldCurveChart) yieldCurveChart.destroy();
  
  yieldCurveChart = new Chart(ctx, {
    type: 'scatter',
    data: {
      datasets: [
        { label: 'Ley Local', data: leyLocal, backgroundColor: '#f85149', pointRadius: 5 },
        { label: 'Ley NY', data: leyNY, backgroundColor: '#58a6ff', pointRadius: 5 }
      ]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        tooltip: {
          callbacks: {
            label: (ctx) => `${ctx.raw.ticker}: Dur ${ctx.raw.x.toFixed(2)} | TIR ${ctx.raw.y.toFixed(2)}%`
          }
        }
      },
      scales: {
        x: { title: { display: true, text: 'Duration (Años)' }, grid: { color: gridColor } },
        y: { title: { display: true, text: 'TIR (%)' }, grid: { color: gridColor } }
      }
    }
  });
}

function drawCashflowChart(flows) {
  const ctx = document.getElementById('cashflow-chart');
  if (!ctx) return;
  if (cashflowChart) cashflowChart.destroy();
  
  const labels = flows.map(f => f.date);
  const intData = flows.map(f => f.interest);
  const amortData = flows.map(f => f.amortization);
  
  cashflowChart = new Chart(ctx, {
    type: 'bar',
    data: {
      labels,
      datasets: [
        { label: 'Interés', data: intData, backgroundColor: '#3fb950' },
        { label: 'Amortización', data: amortData, backgroundColor: '#58a6ff' }
      ]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      scales: {
        x: { stacked: true },
        y: { stacked: true }
      }
    }
  });
}

function initSimulator() {
  const btn = document.getElementById('sim-btn');
  btn.addEventListener('click', () => {
    const capital = parseFloat(document.getElementById('sim-capital').value);
    const tna = parseFloat(document.getElementById('sim-tna').value);
    if (!capital || !tna) return;
    
    // Calculate compound interest monthly
    const tea = Math.pow(1 + (tna/100/365), 365) - 1;
    const ratePerMonth = Math.pow(1 + tea, 1/12) - 1;
    
    const data = [
      capital,
      capital * Math.pow(1 + ratePerMonth, 1),
      capital * Math.pow(1 + ratePerMonth, 2),
      capital * Math.pow(1 + ratePerMonth, 3)
    ];
    
    const ctx = document.getElementById('simulador-chart');
    if (simuladorChart) simuladorChart.destroy();
    
    simuladorChart = new Chart(ctx, {
      type: 'bar',
      data: {
        labels: ['Hoy', '30 Días', '60 Días', '90 Días'],
        datasets: [{
          label: 'Capital Proyectado (ARS)',
          data: data,
          backgroundColor: ['#30363d', '#58a6ff', '#58a6ff', '#3fb950']
        }]
      },
      options: { responsive: true, maintainAspectRatio: false }
    });
  });
}

function initPortfolio() {
  // Event delegation for deleting portfolio items
  document.getElementById('portafolio-table').addEventListener('click', (e) => {
    if (e.target.classList.contains('del-btn')) {
      const index = e.target.dataset.index;
      portfolio.splice(index, 1);
      localStorage.setItem('user_portfolio', JSON.stringify(portfolio));
      renderPortfolio();
    }
  });
}

function renderPortfolio() {
  const tbody = document.getElementById('portafolio-table');
  if (portfolio.length === 0) {
    tbody.innerHTML = `<tr><td colspan="6" style="text-align: center;">Tu portafolio está vacío. Añade bonos desde la Calculadora.</td></tr>`;
    return;
  }
  
  const rows = [];
  portfolio.forEach((p, idx) => {
    // Attempt to find current market price from loaded DOM or config (simplified for local proxy)
    // We can lookup standard prices from the active bond table cells if we want, or just estimate.
    // For simplicity, we search in window.bondRegistry but that lacks LIVE price.
    // Ideally we store live prices during fetchSoberanos/ONs in a map.
    const livePrice = window.livePrices ? window.livePrices[p.ticker] : p.buyPrice;
    const pnl = ((livePrice - p.buyPrice) / p.buyPrice) * 100;
    const pnlClass = pnl >= 0 ? 'up' : 'down';
    const pnlSign = pnl > 0 ? '+' : '';
    
    rows.push(`
      <tr>
        <td><strong>${p.ticker}</strong></td>
        <td>${p.qty}</td>
        <td>$${p.buyPrice.toFixed(2)}</td>
        <td>$${livePrice.toFixed(2)}</td>
        <td class="${pnlClass}">${pnlSign}${pnl.toFixed(2)}%</td>
        <td><button class="del-btn" data-index="${idx}" style="background:var(--negative); color:white; border:none; padding:4px 8px; border-radius:4px; cursor:pointer;">X</button></td>
      </tr>
    `);
  });
  tbody.innerHTML = rows.join('');
}

// Fetch Helpers (Offline Cache)
async function safeFetch(url) {
  try {
    const res = await fetch(url);
    if (!res.ok) throw new Error('Network error');
    const ct = res.headers.get('content-type') || '';
    if (ct.includes('application/json')) {
      const data = await res.json();
      localStorage.setItem(url, JSON.stringify(data));
      return { data, json: true };
    } else {
      const text = await res.text();
      localStorage.setItem(url, text);
      return { data: text, json: false };
    }
  } catch (e) {
    const cached = localStorage.getItem(url);
    if (cached) {
      try { return { data: JSON.parse(cached), json: true }; }
      catch { return { data: cached, json: false }; }
    }
    throw e;
  }
}

// Data Fetching
async function fetchConfig() {
  try {
    const { data, json } = await safeFetch('/api/config');
    if (json) {
      configData = { ...configData, ...data };
    }
  } catch (e) { console.error(e); }
}

async function fetchMundo() {
  try {
    const { data } = await safeFetch('/api/mundo');
    const grid = document.getElementById('mundo-grid');
    if (data._mock) {
      grid.innerHTML = `
        <div class="card">
          <div class="card-title">S&P 500</div>
          <div class="card-value">5,200.00</div>
          <div class="card-change up">+1.2%</div>
          <div class="sparkline-container"><canvas id="spark-sp500"></canvas></div>
        </div>
        <div class="card">
          <div class="card-title">Bitcoin</div>
          <div class="card-value">65,000.00</div>
          <div class="card-change up">+3.5%</div>
          <div class="sparkline-container"><canvas id="spark-btc"></canvas></div>
        </div>
      `;
      // Draw dummy sparklines
      ['spark-sp500', 'spark-btc'].forEach(id => {
        if (sparklineCharts[id]) sparklineCharts[id].destroy();
        sparklineCharts[id] = new Chart(document.getElementById(id), {
          type: 'line',
          data: { labels: [1,2,3,4,5], datasets: [{ data: [10, 15, 13, 20, 25], borderColor: '#3fb950', borderWidth: 2, tension: 0.4, pointRadius: 0 }] },
          options: { responsive: true, maintainAspectRatio: false, plugins: { legend: { display: false } }, scales: { x: { display: false }, y: { display: false } } }
        });
      });
    }
  } catch (e) { console.error(e); }
}

async function fetchDolar() {
  try {
    const { data } = await safeFetch('/api/dolar');
    const grid = document.getElementById('dolar-grid');
    if (data._mock) return grid.innerHTML = `<div class="card"><div class="card-title">API Dólar</div><div class="card-value">Solo en Vercel</div></div>`;
    
    // Filter important
    const displayDolares = data.filter(d => ['Oficial', 'Blue', 'Bolsa', 'Contado con liqui', 'Tarjeta'].includes(d.casa) || ['oficial', 'blue', 'bolsa', 'contadoconliqui', 'tarjeta'].includes(d.casa));
    
    grid.innerHTML = displayDolares.map(d => {
      const ofi = data.find(x => x.casa.toLowerCase() === 'oficial') || data[0];
      const spread = d.casa.toLowerCase() === 'oficial' ? '' : `<div class="card-change up">Spread: ${(((d.venta / ofi.venta) - 1) * 100).toFixed(1)}%</div>`;
      return `
        <div class="card">
          <div class="card-title">Dólar ${d.casa.toUpperCase()}</div>
          <div class="card-value">$${d.venta}</div>
          ${spread}
        </div>
      `;
    }).join('');
  } catch(e) { console.error(e); }
}

async function fetchNews() {
  try {
    const { data, json } = await safeFetch('/api/news');
    if (json && data._mock) {
      document.getElementById('news-container').textContent = "Noticias: " + data._note;
    } else {
      // Basic XML parser fallback
      const parser = new DOMParser();
      const xmlDoc = parser.parseFromString(data, "text/xml");
      const items = xmlDoc.getElementsByTagName('item');
      if (items.length > 0) {
        const title = items[0].getElementsByTagName('title')[0].textContent;
        document.getElementById('news-container').textContent = "Noticias financieras: " + title;
      } else {
        document.getElementById('news-container').textContent = "Noticias financieras en vivo disponibles en producción.";
      }
    }
  } catch (e) { console.error(e); }
}

async function fetchBilleteras() {
  const tbody = document.getElementById('ars-billeteras');
  tbody.innerHTML = configData.wallets.map(w => `
    <tr>
      <td>${w.name} (${w.product})</td>
      <td>${w.tna.toFixed(1)}%</td>
      <td>${( (Math.pow(1 + (w.tna/100/365), 365) - 1) * 100 ).toFixed(1)}%</td>
    </tr>
  `).join('');
  
  // Prefill simulator TNA with best wallet
  if (configData.wallets.length > 0) {
    const maxTna = Math.max(...configData.wallets.map(w => w.tna));
    document.getElementById('sim-tna').value = maxTna.toFixed(1);
  }
}

async function fetchFCIs() {
  try {
    const { data } = await safeFetch('/api/fci');
    const tbody = document.getElementById('ars-fcis');
    if (data._mock) return tbody.innerHTML = `<tr><td colspan="2">Solo en Vercel</td></tr>`;
    if (Array.isArray(data)) {
        tbody.innerHTML = data.slice(0, 15).map(f => `<tr><td>${f.fondo}</td><td class="up">${f.tna ? f.tna.toFixed(2) : '--'}%</td></tr>`).join('');
    }
  } catch (e) { console.error(e); }
}

async function fetchLecaps() {
  try {
    const { data } = await safeFetch('/api/lecaps');
    const tbody = document.getElementById('ars-lecaps');
    if (data._mock) return tbody.innerHTML = `<tr><td colspan="4">Solo en Vercel</td></tr>`;
    tbody.innerHTML = data.map(b => `<tr><td><strong>${b.ticker}</strong></td><td>${b.maturity || '--'}</td><td>$${b.price.toFixed(2)}</td><td class="up">Calc...</td></tr>`).join('');
  } catch (e) { console.error(e); }
}

async function fetchCER() {
  try {
    const { data } = await safeFetch('/api/cer-precios');
    const tbody = document.getElementById('ars-cer');
    if (data._mock) return tbody.innerHTML = `<tr><td colspan="3">Solo en Vercel</td></tr>`;
    tbody.innerHTML = data.map(b => `<tr><td><strong>${b.ticker}</strong></td><td>$${b.price.toFixed(2)}</td><td class="up">Calc...</td></tr>`).join('');
  } catch (e) { console.error(e); }
}

async function fetchSoberanos() {
  try {
    const { data } = await safeFetch('/api/soberanos');
    const tbody = document.getElementById('bonos-table');
    if (data._mock) return tbody.innerHTML = `<tr><td colspan="5">Solo en Vercel</td></tr>`;
    
    window.livePrices = window.livePrices || {};
    const rows = [];
    const chartPoints = [];
    
    for (const b of data) {
      window.livePrices[b.ticker] = b.price;
      const configInfo = configData.soberanos.find(s => s.ticker === b.ticker);
      if (!configInfo) continue;
      
      const { ytm, duration } = calculateBondMetrics(configInfo.flows, b.price);
      chartPoints.push({ ticker: b.ticker, ley: configInfo.ley, ytm, duration });
      
      window.bondRegistry[b.ticker] = configInfo;
      rows.push(`
        <tr onclick="openCalculator(window.bondRegistry['${b.ticker}'], ${b.price})" style="cursor: pointer;">
          <td><strong>${b.ticker}</strong></td>
          <td><span class="badge badge-${configInfo.ley.toLowerCase()}">${configInfo.ley.toUpperCase()}</span></td>
          <td>U$D ${b.price.toFixed(2)}</td>
          <td class="up">${(ytm * 100).toFixed(2)}%</td>
          <td>${duration.toFixed(2)}</td>
        </tr>
      `);
    }
    
    tbody.innerHTML = rows.join('');
    drawYieldCurve(chartPoints);
    
  } catch (e) { console.error(e); }
}

async function fetchONs() {
  try {
    const { data } = await safeFetch('/api/ons');
    const tbody = document.getElementById('ons-table');
    if (data._mock) return tbody.innerHTML = `<tr><td colspan="5">Solo en Vercel</td></tr>`;
    
    window.livePrices = window.livePrices || {};
    const rows = [];
    for (const b of data) {
      window.livePrices[b.ticker] = b.price;
      const configInfo = configData.ons.find(s => s.ticker === b.ticker);
      if (!configInfo) continue;
      const { ytm, duration } = calculateBondMetrics(configInfo.flows, b.price);
      
      window.bondRegistry[b.ticker] = configInfo;
      rows.push(`
        <tr onclick="openCalculator(window.bondRegistry['${b.ticker}'], ${b.price})" style="cursor: pointer;">
          <td>${configInfo.company}</td>
          <td><strong>${b.ticker}</strong></td>
          <td>U$D ${b.price.toFixed(2)}</td>
          <td class="up">${(ytm * 100).toFixed(2)}%</td>
          <td>${duration.toFixed(2)}</td>
        </tr>
      `);
    }
    tbody.innerHTML = rows.join('');
  } catch (e) { console.error(e); }
}
