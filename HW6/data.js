// this package behaves just like the mysql one, but uses async await instead of callbacks.
const mysql = require(`mysql-await`); // npm install mysql-await

// first -- I want a connection pool: https://www.npmjs.com/package/mysql#pooling-connections
// this is used a bit differently, but I think it's just better -- especially if server is doing heavy work.
var connPool = mysql.createPool({
  connectionLimit: 5, // it's a shared resource, let's not go nuts.
  // host: "127.0.0.1",// this will work
  host: 'cse-mysql-classes-01.cse.umn.edu',
  user: "C4131F24U106",
  database: "C4131F24U106",
  password: "11286", // we really shouldn't be saving this here long-term -- and I probably shouldn't be sharing it with you...
});

// later you can use connPool.awaitQuery(query, data) -- it will return a promise for the query results.


// Utility function to execute queries
async function executeQuery(query, params) {
  try {
    return await connPool.awaitQuery(query, params);
  } catch (error) {
    console.error('Error executing query:', error);
    throw error;
  }
}


async function addListing(data) {
  // Destructure the expected fields from the data object
  const { title, image_url, description, category, bid_end_date } = data;

  // Construct the SQL query
  const query = `INSERT INTO auctions (title, image_url, description, category, bid_end_date) VALUES (?, ?, ?, ?, ?)`;

  // Values array to match the placeholders
  const values = [title, image_url, description, category, bid_end_date];

  try {
    // Execute the query
    const result = await executeQuery(query, values);

    // Return the ID of the newly created auction
    return result.insertId;
  } catch (err) {
    console.error('Error inserting auction:', err);
    throw err; // Re-throw the error for upstream handling
  }
}


async function deleteListingId(id) {
  const deleteBidsQuery = 'DELETE FROM bids WHERE auction_id = ?';
  await executeQuery(deleteBidsQuery, [id]);  // Delete bids associated with this auction

  const query = 'DELETE FROM auctions WHERE id = ?';
  const result = await executeQuery(query, [id]);
  return result.affectedRows > 0; // Return true if the listing was deleted
}


async function getListing(id) {
  if (isNaN(id)) {
    throw new Error(`Invalid ID: ${id}`);
}
  const auctionQuery = 'SELECT * FROM auctions WHERE id = ?';
  const bidsQuery = 'SELECT * FROM bids WHERE auction_id = ? ORDER BY amount DESC, id DESC';

  const auction = await executeQuery(auctionQuery, [id]);
  if (auction.length === 0) return null; 

  const bids = await executeQuery(bidsQuery, [id]);
  auction[0].bids = bids; 
  return auction[0];
}


async function getGallery(query, category) {
  let queryCondition = '';
  let params = [];

  // Add category filter if specified and not "any"
  if (category && category !== 'All Categories') {
    queryCondition += ' AND category = ?';
    params.push(category);
  }

  // Add search query filter if specified
  if (query) {
    queryCondition += ' AND (title ILIKE ? OR description LIKE ?)';
    params.push(`%${query}%`, `%${query}%`);
  }

  let sqlQuery = ''
  // Final SQL query
  if (category == "All Categories") {
    sqlQuery = `SELECT a.id, a.title, a.image_url, a.description, a.category, a.bid_end_date, COUNT(b.id) AS bid_count, MAX(b.amount) AS top_bid
                FROM auctions a
                LEFT JOIN bids b ON a.id = b.auction_id WHERE 1=1
                GROUP BY a.id, a.title, a.image_url, a.description, a.category, a.bid_end_date`;
  } else {
    sqlQuery = `SELECT a.id, a.title, a.image_url, a.description, a.category, a.bid_end_date, COUNT(b.id) AS bid_count, MAX(b.amount) AS top_bid
                FROM auctions a
                LEFT JOIN bids b ON a.id = b.auction_id WHERE 1=1 ${queryCondition}
                GROUP BY a.id, a.title, a.image_url, a.description, a.category, a.bid_end_date`;
  }

  try {
    // Execute the query with the parameters
    const results = await executeQuery(sqlQuery, params);

    // Ensure the results are an array
    return Array.isArray(results) ? results : [];
  } catch (error) {
    console.error('Error fetching gallery:', error);
    throw new Error('Could not retrieve gallery');
  }
}


async function placeBid(listingId, bidder, bid_amount, bid_comment) {
  // you CAN change the parameters for this function.
  const values = [listingId, bidder, bid_amount, bid_comment || ''];
  const query = `INSERT INTO bids (auction_id, bidder, amount, comment) VALUES (?, ?, ?, ?)`;
  const result = await executeQuery(query, values);
  return result.insertId; // Return the ID of the newly placed bid
}


async function getBids(id) {
  const query = 'SELECT * FROM bids WHERE id = ? ORDER BY amount DESC';
  const bids = await executeQuery(query, [id]);
  return bids;
}


async function getHighestBid(id) {
  // const query = 'SELECT * FROM bids WHERE id = ? ORDER BY amount DESC LIMIT 1';
  const query = 'SELECT MAX(amount) AS highestBid FROM bids WHERE auction_id = ?';
  const bid = await executeQuery(query, [id]);
  return bid.length > 0 ? bid[0] : null; // Return the highest bid, or null if there are no bids
}


async function getBidsForListing(listingId) {
  // Ensure the listingId is valid
  const query = `SELECT id, bidder, amount, comment FROM bids WHERE auction_id = ? ORDER BY amount DESC`;

  try {
    // Execute the query to get all bids for a specific listing
    const result = await executeQuery(query, [listingId]);

    if (result.length === 0) {
      return []; // No bids found for this listing
    }

    // Return the list of bids for the given listing
    return result;
  } catch (error) {
    console.error("Error fetching bids:", error);
    throw new Error("Could not fetch bids for the listing.");
  }
}


module.exports = {
  addListing,
  deleteListingId,
  getListing,
  getGallery,
  placeBid,
  getBids,
  getHighestBid, 
  getBidsForListing
};