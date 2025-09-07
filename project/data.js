const mysql = require(`mysql-await`);
const bcrypt = require('bcrypt');

var db = mysql.createPool({
    connectionLimit: 5, 
    host: 'cse-mysql-classes-01.cse.umn.edu',
    user: "C4131F24U106",
    database: "C4131F24U106",
    password: "11286",
});

// Query to sort todos by deadline
async function sortTodosByDeadline(user_id, order) {
  const validOrder = order === 'asc' || order === 'desc' ? order : 'asc'; // Default to ascending if invalid order is provided
  const query = `SELECT * FROM todos WHERE user_id = ? ORDER BY deadline ${validOrder}`;
  const result = await db.awaitQuery(query, [user_id]);
  return result;
}

// Query to filter overdue todos that are not marked as done
async function getOverdueTodos(user_id) {
  const query = `SELECT * FROM todos WHERE is_done = 0 AND deadline < CURDATE() AND user_id = ?`;
  const result = await db.awaitQuery(query, [user_id]);
  return result;
}

// Query to filter todos by completion status (done or not done)
async function sortTodosByStatus(user_id, isDone) {
  // Ensure isDone is a boolean value (either true or false)
  const validIsDone = isDone === 'true' || isDone === 'false' ? isDone === 'true' : null;
  
  // If isDone is null (invalid input), we return all todos regardless of status
  let query = 'SELECT * FROM todos WHERE user_id = ?';
  const queryParams = [user_id];
  
  if (validIsDone !== null) {
    // Filter by done or not done
    query += ' AND is_done = ?';
    queryParams.push(validIsDone ? 0 : 1);
  }
  
  const result = await db.awaitQuery(query, queryParams);
  return result;
}


// Query to get all todos for a specific user
async function getTodos(user_id) {
  const query = `SELECT * FROM todos WHERE user_id = ? ORDER BY deadline ASC`;
  const result = await db.awaitQuery(query, [user_id]);
  return result;
}

// Query to add a new todo, associated with a specific user
async function addTodo(data, user_id) {
  const { title, description, category, deadline } = data;
  const query = `INSERT INTO todos (title, description, category, deadline, user_id) VALUES (?, ?, ?, ?, ?)`;
  const values = [title, description, category, deadline, user_id];
  const result = await db.awaitQuery(query, values);
  return result.insertId;
}

// Query to mark a todo as done
async function markTodoDone(id, user_id) {
  const query = `UPDATE todos SET is_done = TRUE WHERE id = ? AND user_id = ?`;
  const result = await db.awaitQuery(query, [parseInt(id), user_id]);
  return result;
}

// Query to mark a todo as undone
async function markTodoUndone(id, user_id) {
  const query = `UPDATE todos SET is_done = FALSE WHERE id = ? AND user_id = ?`;
  const result = await db.awaitQuery(query, [parseInt(id), user_id]);
  return result;
}

// Query to delete a todo
async function deleteTodo(id, user_id) {
  const query = `DELETE FROM todos WHERE id = ? AND user_id = ?`;
  const result = await db.awaitQuery(query, [id, user_id]);
  return result;
}

// Query to check if the user exists
async function userExists(username, email) {
  const query = 'SELECT * FROM users WHERE username = ? OR email = ?';
  const result = await db.awaitQuery(query, [username, email]);
  return result.length > 0;  // Returns true if the user exists
}

// Query to register a new user
async function registerUser({username, password, email}) {
  const createdAt = new Date();
  const query = 'INSERT INTO users (username, email, password, created_at) VALUES (?, ?, ?, ?)';
  const result = await db.awaitQuery(query, [username, email, password, createdAt]);
  return result;
}

// Get user ID based on username
async function getUserID(username) {
  const query = 'SELECT id FROM users WHERE username = ?';
  const results = await db.awaitQuery(query, [username]);
  return results.length > 0 ? results[0].id : null;
}

// Get username based on user ID
async function getUserName(user_id) {
  const query = 'SELECT username FROM users WHERE id = ?';
  const results = await db.awaitQuery(query, [user_id]);
  return results.length > 0 ? results[0].username : null;
}

// Fetch user details (including password for login)
async function getUser(user_id) {
  try {
    const query = 'SELECT id, password, created_at, username, email FROM users WHERE id = ?';
    const results = await db.awaitQuery(query, [user_id]);

    if (results.length > 0) {
      const user = results[0];

      user.created_at = user.created_at.toISOString().split('T')[0]; //formatting the date

      return user;
    } else {
      return null;
    }
  } catch (err) {
    console.error('Error fetching user details:', err);
    throw err;
  }
}

// Export functions
module.exports = {
  sortTodosByStatus,
  sortTodosByDeadline,
  getOverdueTodos,
  getTodos,
  addTodo,
  markTodoDone,
  markTodoUndone,
  deleteTodo,
  registerUser,
  userExists,
  getUserID,
  getUserName,
  getUser
};
