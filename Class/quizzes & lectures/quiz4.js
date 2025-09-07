// Sample JSON data simulating the server response
const mockData = {
    res: [
      { date: "05-07-22", title: "Get Boba", category: ["food", "dessert"], amount: 6 },
      { date: "05-06-22", title: "Buy Manga", category: ["misc"], amount: 10 },
      { date: "05-04-22", title: "Hotpot Dinner", category: ["Expenses", "food"], amount: 60 },
      { date: "05-01-22", title: "Pay Rent", category: ["housing"], amount: 600 }
    ]
  };
  
  // Function to test
  async function getExpensesSum() {
    // Simulating fetch with a Promise that resolves to the mockData
    const response = await new Promise((resolve) =>
      resolve({ json: () => mockData })
    );
  
    const data = await response.json();
  
    // Summing the amount of each expense in the "res" array
    const sum = data.res.reduce((total, expense) => total + expense.amount, 0);
  
    return sum;
  }
  
  // Testing the function
  getExpensesSum().then(sum => console.log("Total sum:", sum)); // Expected output: Total sum: 676
  