const fs = require('fs');
let c = fs.readFileSync('landing.html', 'utf8');
const s = c.indexOf('<style>');
const e = c.indexOf('</style>', s) + 8;
if (s !== -1 && e !== -1) {
  c = c.substring(0, s) + '<link rel="stylesheet" href="global.css">' + c.substring(e);
}
c = c.replace(/onclick="scroll2\('hero'\)"/g, 'onclick="nav(\'landing.html\')"');
c = c.replace(/onclick="scroll2\('assets'\)"/g, 'onclick="nav(\'mercado.html\')"');
c = c.replace(/onclick="scroll2\('calc'\)"/g, 'onclick="nav(\'calculadora.html\')"');
c = c.replace(/onclick="scroll2\('ai'\)"/g, 'onclick="nav(\'ia.html\')"');
c = c.replace(/onclick="scroll2\('cta'\)"/g, 'onclick="nav(\'contacto.html\')"');
fs.writeFileSync('landing.html', c);
