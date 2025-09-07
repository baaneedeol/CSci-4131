CSci 4131 - Project To Do List

How to run
- Open project in terminal (making sure that you are in the project directory)
- Run the command node server.js to execute the server

Website Information 
- When running intially, the website will show you to the login in page. 
    - If you already have an account, login with those credentials and that should redirect you to your todo list. 
    - If you don't already have an account or inputted the wrong username/password, you will be redirected to the login page itself. 
- When registering for an account, input your username, email, and password (all of these must be unique). 
    - Once you have registered your account, you will be redirected back to the login page where you must login. 
- Using the navigation (the nav changes based on which page you are on), you can navigate to the profile and the todos, as well as login and registration. 
- In order to log out of your account, go to the profile page and click the logout button. The profile has basic information like your username, email and when you created the account. 
- You cannot access todo lists AT ALL, unless you are logged in (which is why the navigation does not have that button). 
- If you control+c to kill the terminal process, your session will expire and you must log back in. 

Todo List Features
- Can add a todo item with the title, description, category, deadline, and status (done/not done). This will cause the page to reload.
- Can also delete a todo item with the delete button. This will cause the page to reload. 
- Can mark a todo item as done/not done with the button that updates the status which is done asynchronously.
- Advanced Feature: 
    - Based on the deadline of the todo item, you can filter accordingly as all todo items have a deadline. 
    - Can filter overdue todo items that are not marked as done. 
    - Can filter based on date (newest to latest or latest to newest).
    - Can filter for All Todos. 
    - Can filter based on status (done or not done) which only shows those specific todo items. 

User Support 
- Can create/register an account. 
- Login and Logout features. 
    - Using bcrypt software and used database schemas to save account login information. 
- Todo list items are associated with a specific user who created them. 
    - This includes adding, deleteing, and any other modification. 
- You must login in order to use the todo list in the first place. 