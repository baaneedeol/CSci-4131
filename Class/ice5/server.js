const express = require('express');

const app = express();
const port = 4131;

app.set('views', 'templates');
app.set('view engine', 'pug');

app.use(express.urlencoded({ extended: true }));


app.use(express.static('css/'));

let flashcards = [
    {front: "Capital of France?", back: "Paris"},
    {front: "Capital of Spain?", back: "Madrid"}
];

app.get('/', (req, res) => {
    res.render('index', { flashcards });
});


app.get('/add', (req, res) => {
    res.render('add');
});

app.post('/add', (req, res) => {
    const { front, back } = req.body;
    flashcards.push({ front, back });
    res.redirect('/');
});


app.listen(port, () => {
    console.log(`Server running on http://localhost:${port}`);
});
