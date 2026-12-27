require('dotenv').config();
const express = require('express');
const WebSocket = require('ws');
const cors = require('cors');
const app = express();
app.use(cors({ origin: '*' }));
app.use(express.json());
const APP_ID = process.env.DERIV_APP_ID;
const DERIV_TOKEN = process.env.DERIV_TOKEN;
let derivWs;
function connectDeriv() {
  derivWs = new WebSocket(`wss://ws.derivws.com/websockets/v3?app_id=${APP_ID}`);
  derivWs.on('open', () => {
    console.log('Connected to Deriv');
    derivWs.send(JSON.stringify({ authorize: DERIV_TOKEN }));
  });
}
connectDeriv();
app.get('/', (req, res) => res.send('Deriv Backend is running!'));
app.get('/api/balance', (req, res) => {
  derivWs.send(JSON.stringify({ balance: 1 }));
  derivWs.once('message', (data) => {
    const parsed = JSON.parse(data);
    if (parsed.balance) res.json({ balance: parsed.balance.balance });
  });
});
app.get('/api/price/:symbol', (req, res) => {
  const symbol = req.params.symbol || 'R_100';
  derivWs.send(JSON.stringify({ ticks: symbol }));
  derivWs.once('message', (data) => {
    const parsed = JSON.parse(data);
    if (parsed.tick) res.json({ symbol, price: parsed.tick.quote });
  });
});
app.post('/api/trade', (req, res) => {
  const { amount, contract_type, symbol, duration } = req.body;
  const trade = {
    buy: 1,
    price: amount,
    parameters: {
      amount: amount,
      basis: "stake",
      contract_type: contract_type,
      currency: "USD",
      duration: duration || 5,
      duration_unit: "t",
      symbol: symbol || "R_100"
    }
  };
  derivWs.send(JSON.stringify(trade));
  derivWs.once('message', (data) => {
    const parsed = JSON.parse(data);
    if (parsed.buy) res.json({ success: true, buy: parsed.buy });
    if (parsed.error) res.json({ success: false, error: parsed.error });
  });
});
const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log('Backend running on port ' + PORT));
