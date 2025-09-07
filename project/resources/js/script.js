function toggleMarkButton(todoId) {
  console.log(`Toggling mark button for Todo ID: ${todoId}`);

  // Get the button and status element by their IDs
  const markButton = document.getElementById(`mark-button-${todoId}`);
  const statusElement = document.getElementById(`status-${todoId}`);

  // Determine the new status based on the button text
  const isNowDone = markButton.textContent === 'Mark As Done';

  // Update the button text and styling
  markButton.textContent = isNowDone ? 'Mark As Undone' : 'Mark As Done';
  if (isNowDone) {
    markButton.classList.add('done'); // Add styling for "Done"
  } else {
    markButton.classList.remove('done'); // Remove styling for "Not Done"
  }

  // Update the status text in the UI
  statusElement.textContent = isNowDone ? 'Done' : 'Not Done';

  // Determine the action (done or undone) based on the current state
  const action = isNowDone ? 'done' : 'undone';

  // Send a request to the server to update the Todo status
  fetch(`/${action}/${todoId}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ is_done: isNowDone })
  })
    .then(response => {
      if (response.ok) {
        console.log(`Todo ${todoId} status updated successfully.`);
      } else {
        console.error('Failed to update the status.');
      }
    })
    .catch(error => console.error('Error:', error));
}



document.addEventListener('DOMContentLoaded', () => {
  function deleteTodo(button) {
    // Extract the ID from the button's ID attribute
    const id = button.id.split('-').pop(); // Assumes the ID format is 'delete-button-${todo.id}'
    console.log('Button:', button);
    console.log('Extracted Todo ID:', id);

    if (!id) {
      console.error('No valid ID found in the button id attribute.');
      return;
    }

    // Send the request to the server to delete the Todo
    fetch(`/delete/${id}`, { method: 'POST' })
      .then(response => {
        if (response.ok) {
          // Remove the entire todo container (or the button itself if no container)
          button.closest('.todo-item').remove(); // Adjust class if necessary
          console.log(`Todo with id ${id} deleted.`);
        } else {
          console.error('Failed to delete the Todo.');
        }
      })
      .catch(err => console.error('Error deleting todo:', err));
  }

  // Attach event listeners to all delete buttons dynamically
  document.querySelectorAll('.delete-button').forEach(button => {
    button.addEventListener('click', (e) => {
      deleteTodo(e.target); // Pass the clicked button to the function
    });
  });
});


function filterTodos() {
  const filterValue = document.getElementById('filter-dropdown').value;
  const todos = document.querySelectorAll('.todo-item');
  
  todos.forEach(todo => {
    const status = todo.getAttribute('data-status') === 'true'; // true means Done
    const deadline = new Date(todo.getAttribute('data-deadline'));
    const now = new Date();
    
    let shouldDisplay = true;

    if (filterValue === 'overdue') {
      shouldDisplay = deadline < now; // Display only overdue todos
    } else if (filterValue === 'sort-deadline-asc') {
      // Sorting based on deadline ascending is handled by re-ordering the list server-side
      shouldDisplay = true;
    } else if (filterValue === 'sort-deadline-desc') {
      // Sorting based on deadline descending is handled by re-ordering the list server-side
      shouldDisplay = true;
    } else if (filterValue === 'sort-status-asc') {
      shouldDisplay = !status; // Display not done first
    } else if (filterValue === 'sort-status-desc') {
      shouldDisplay = status; // Display done first
    } else if (filterValue === 'all'){
      shouldDisplay = true;
    }

    todo.style.display = shouldDisplay ? 'block' : 'none';
  });
}

// Script to handle filter form submission based on dropdown selection
document.getElementById('filter-dropdown').addEventListener('change', function() {
  // Automatically submit the form when the selection changes
  document.getElementById('filter-form').submit();
});


const registerForm = document.getElementById('registerForm');
registerForm?.addEventListener('submit', event => {
  const password = document.getElementById('password').value;
  const confirmPassword = document.getElementById('confirm-password').value;

  if (password !== confirmPassword) {
    event.preventDefault();
    alert('Passwords do not match. Please try again.');
  }
});