const express = require('express');
const bodyParser = require('body-parser');
const path = require('path');
const bcrypt = require('bcrypt');
const session = require("express-session");
const data = require('./data'); // Import the db module

const app = express();

// Middleware
app.use(bodyParser.urlencoded({ extended: true }));
app.use(bodyParser.json());
app.use(express.json());
app.use('/resources', express.static(path.join(__dirname, 'resources')));
app.use(session({ 
  secret: "secret", 
  resave: false, 
  saveUninitialized: true 
}));

// Set Pug as the template engine
app.set('view engine', 'pug');
app.set('views', path.join(__dirname, 'templates'));

// Middleware to check if the user is logged in
function isAuthenticated(req, res, next) {
  if (req.session && req.session.username) {
    return next();
  } else {
    res.redirect('/login');
  }
}

app.use((req, res, next) => {
  // Hook into the response to capture status code
  const startTime = new Date();
  const originalSend = res.send;
  res.send = function (body) {
      // Call the original send
      const statusCode = res.statusCode;

      const timestamp = startTime.toISOString().replace('T', ' ').replace(/\..+/, '');
      const formattedTimestamp = `[${timestamp}]`;

      // Log details
      console.log(`${formattedTimestamp} Method: ${req.method}, URL: ${req.originalUrl}, Status: ${statusCode}`);
      
      // Send the response
      originalSend.call(this, body);
  };
  next();
});



// GET requests 
// Render the login page
app.get(['/login', '/'], (req, res) => {
  return res.render('login');
});

// Render the register page
app.get('/register', (req, res) => {
  return res.render('register');
});

// Render the profile page
app.get('/profile', isAuthenticated, (req, res) => {
  const user = {
    username: req.session.username,
    email: req.session.email,
    created_at: req.session.created_at,
  };
  // console.log(user)

  return res.render('profile', { user });
});

// Logout route
app.get('/logout', (req, res) => {
  req.session.destroy();
  return res.redirect('/login');
});

// Fetch todos for the logged-in user via user_id
app.get('/todos', isAuthenticated, async (req, res) => {
  const username = req.session.username;
  const filter = req.query.filter || 'all';
  let todos;

  try {
    // Get user_id based on the username
    const user_id = await data.getUserID(username);

    if (!user_id) {
      return res.status(404).send('User not found');
    }

    // Fetch todos based on user_id and filter
    if (filter === 'overdue') {
      todos = await data.getOverdueTodos(user_id);
    } else if (filter === 'sort-deadline-asc' || filter === 'sort-deadline-desc') {
      const order = filter === 'sort-deadline-asc' ? 'asc' : 'desc';
      todos = await data.sortTodosByDeadline(user_id, order);
    } else if (filter === 'sort-status-done') {
      // Fetch only completed todos
      todos = await data.sortTodosByStatus(user_id, 'true');
    } else if (filter === 'sort-status-not-done') {
      // Fetch only incomplete todos
      todos = await data.sortTodosByStatus(user_id, 'false');
    } else if (filter === 'all') {
      // Fetch all todos
      todos = await data.getTodos(user_id);
    } else {
      // Default to fetching all todos
      todos = await data.getTodos(user_id);
    }

    todos = Array.isArray(todos) ? todos : [];
    return res.status(200).render('todo', { todos, filter });
  } catch (err) {
    console.error('Error fetching todos:', err);
    res.status(500).send('Database error');
  }
});


// POST requests
// Add a new todo
app.post('/add', isAuthenticated, async (req, res) => {
  const { title, description, category, deadline } = req.body;
  const username = req.session.username;

  try {
    // Call getUserID function to get the user_id
    const user_id = await data.getUserID(username);

    // Pass user_id along with the todo data
    await data.addTodo({ title, description, category, deadline }, user_id);

    return res.redirect('/todos');
  } catch (err) {
    console.error(err);
    return res.status(500).send('Database error');
  }
});


// Mark todo as done
app.post('/done/:id', isAuthenticated, async (req, res) => {
  const { id } = req.params;
  const username = req.session.username;

  try {
    // Get the user ID by username
    const user_id = await data.getUserID(username);

    // Proceed with marking the todo as done
    await data.markTodoDone(id, user_id);
    return res.sendStatus(200);
  } catch (err) {
    console.error(err);
    return res.status(500).send('Database error');
  }
});


// Mark todo as undone
app.post('/undone/:id', isAuthenticated, async (req, res) => {
  const { id } = req.params;
  const username = req.session.username;

  try {
    // Get the user ID by username
    const user_id = await data.getUserID(username);

    // Proceed with marking the todo as undone
    await data.markTodoUndone(id, user_id);
    return res.sendStatus(200);
  } catch (err) {
    console.error(err);
    return res.status(500).send('Database error');
  }
});


// Delete a todo
app.post('/delete/:id', isAuthenticated, async (req, res) => {
  const { id } = req.params;
  const username = req.session.username;

  try {
    // Get the user ID by username
    const user_id = await data.getUserID(username);

    // Proceed with deleting the todo
    await data.deleteTodo(id, user_id);
    return res.redirect('/todos');
  } catch (err) {
    console.error(err);
    return res.status(500).send('Database error');
  }
});


// Register an Account
app.post('/register', async (req, res) => {
  const { username, email, password } = req.body;

  try {
    const userExists = await data.userExists(username, email);

    if (userExists) {
      return res.send('Username already exists');
    }

    const hashedPassword = await bcrypt.hash(password, 10);
    const createdAt = new Date(); // Get the current timestamp

    // Pass created_at along with the user details to registerUser
    await data.registerUser({ 
      username, 
      email, 
      password: hashedPassword, 
      created_at: createdAt 
    });

    return res.redirect('/profile');
  } catch (err) {
    console.error('Error registering user:', err);
    return res.status(500).send('Database error');
  }
});


// Login a user
app.post('/login', async (req, res) => {
  const { username, password } = req.body;

  try {
    // Get the user_id from the username
    const user_id = await data.getUserID(username);

    if (!user_id) {
      return res.redirect('/login');
    }

    // Fetch user details using the user_id
    const user = await data.getUser(user_id);

    if (!user || !(await bcrypt.compare(password, user.password))) {
      return res.redirect('/login');
    }

    // Store the session details
    req.session.username = user.username;
    req.session.email = user.email;
    req.session.created_at = user.created_at;

    return res.redirect('/todos');
  } catch (err) {
    console.error('Error logging in:', err);
    return res.status(500).send('Database error');
  }
});


// Start the server
const PORT = 3306;
app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});
