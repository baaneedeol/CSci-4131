const express = require('express');
const app = express();
const port = 3000;

app.use(express.json());

app.post('/calculate', (req, res) => {
    let { x, y } = req.body;

    x = typeof x === 'number' ? x : 3;
    y = typeof y === 'number' ? y : 3;

    const product = x * y;

    res.status(200).json({ product });
});

app.listen(port, () => {
    console.log(`Server is running on http://localhost:${port}`);
});
