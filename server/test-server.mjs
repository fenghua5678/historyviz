import express from 'express';
const app = express();
app.get('/ping', (req, res) => res.json({pong: 1}));
app.listen(3097, () => {
  fetch('http://localhost:3097/ping')
    .then(r => r.json())
    .then(d => { console.log('OK:', JSON.stringify(d)); process.exit(0); })
    .catch(e => { console.error('FAIL:', e.message); process.exit(1); });
});
