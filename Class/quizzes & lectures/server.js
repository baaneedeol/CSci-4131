const express = require('express')
const app = express()
const port = 4131

app.set("views", "templates");
app.set("view engine", "pug");

const guestbook = ["Emilia", "Doug", "Willow", "Bart"]

app.use(express.json());
app.use(express.urlencoded({ extended: true })); 

app.get("/home", (req, res)=>{
    res.render("home.pug", {"guest":"Doug", "guestbook": guestbook})
})

app.post('/sign', (req, res) => {
    const name = req.body.name;
    if (name) {
        guestbook.push(name); 
    }
    res.redirect("/home"); 
});

app.get('/', (req , res) => {
    res.send({"message":"hello", "target":"world"})
})

app.get("/throw", (req, res)=>{
    res.send("<html><body><form action='/catch' method='get'><input name='name'><input type='submit'></form></body></html>")
})

app.get("/catch", (req, res)=>{
    console.log(req.query)
    res.send("")
})

app.listen(port , () => {
  console.log(`Example app listening on port ${port}`)
})