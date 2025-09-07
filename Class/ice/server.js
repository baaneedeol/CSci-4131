const express = require('express');

const app = express();
const port = 4131;

app.set('views', 'templates');
app.set('view engine', 'pug');

app.use(express.static('css/'));

app.get('/', (req, res) => {
    res.render('parent');
});


app.get('/', (req, res) => {
    res.render('child');
});

app.listen(port, () => {
    console.log(`Server running on http://localhost:${port}`);
});
