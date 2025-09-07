const express = require('express');
const path = require('path');
const bodyParser = require('body-parser');
const cookieParser = require('cookie-parser');
const app = express();

// Set port to 4131
const port = 4131;

// Set up Pug for templating
app.set('view engine', 'pug');
app.set('views', path.join(__dirname, 'resources', 'templates'));

// Use body-parser middleware to handle POST request data
app.use(bodyParser.json());
app.use(bodyParser.urlencoded({ extended: true }));

// Use cookie-parser for handling cookies
app.use(cookieParser());

// Serve static files
app.use('/css', express.static(path.join(__dirname, 'resources/css')));
app.use('/js', express.static(path.join(__dirname, 'resources/js')));
app.use('/image/main', express.static(path.join(__dirname, 'resources/images')));

const data = require('./data'); // Assuming data.js handles DB queries securely

// Rate Limiting Setup
let rateLimitStore = [];
const RATE_LIMIT = 3; // requests per second
const RATE_LIMIT_WINDOW = 10; // seconds


const checkRateLimit = () => {
    const now = new Date();
    rateLimitStore = rateLimitStore.filter(time => (now - time) <= RATE_LIMIT_WINDOW * 1000);

    if (rateLimitStore.length >= RATE_LIMIT) {
        const oldestRequest = rateLimitStore[0];
        const retryAfter = RATE_LIMIT_WINDOW - ((now - oldestRequest) / 1000);
        return { passed: false, retryAfter };
    }

    rateLimitStore.push(now);
    return { passed: true };
};


// Helper Functions
const escape_html = (str) => {
    if (!str) return "";
    return str.replace(/&/g, "&amp;")
        .replace(/"/g, "&quot;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/'/g, "&#39;");
};


const typeset_dollars = (number) => {
    return `$${number.toFixed(2)}`;
};


// Register helper functions as locals
app.locals.typesetDollars = typeset_dollars;
app.locals.escapeHtml = escape_html;


// Rate Limiting Middleware
const rateLimiter = (req, res, next) => {
    const { passed, retryAfter } = checkRateLimit();
    if (!passed) {
        res.set('Retry-After', retryAfter); // Set the Retry-After header
        return res.status(429).send('Rate limit exceeded');
    }
    next(); // If passed, proceed to the next middleware or route handler
};


// Middleware to log request details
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


// Routes
app.get(['/', '/main'], (req, res) => {
    res.render('mainpage', { searchFormButton: true });  // Render the 'mainpage.pug' file
});


// Apply rate-limiting middleware to the /api routes
app.use('/api/*', rateLimiter);


// Serve the /create page
app.get('/create', (req, res) => {
    res.render('create', { createListingButton: true });  // Render 'create.pug' template
});


// Serve /main.css file
app.get('/main.css', (req, res) => {
    res.sendFile(path.join(__dirname, 'resources', 'css', 'main.css'));
});


// Serve the image /images/main
app.get('/images/main', (req, res) => {
    res.sendFile(path.join(__dirname, 'resources', 'images', 'BookstoreAuction.jpg'));
});


// Serve JavaScript files dynamically
app.get('/js/bid.js', (req, res) => {
    res.sendFile(path.join(__dirname, 'resources', 'js', 'bid.js'));
});


app.get('/js/new_listing.js', (req, res) => {
    res.sendFile(path.join(__dirname, 'resources', 'js', 'new_listing.js'));
});


app.get('/js/table.js', (req, res) => {
    res.sendFile(path.join(__dirname, 'resources', 'js', 'table.js'));
});


app.get('/js/banner.js', (req, res) => {
    res.sendFile(path.join(__dirname, 'resources', 'js', 'banner.js'));
});


app.get('/gallery', async (req, res) => {
    const category = req.query.category || "All Categories"; // Default to 'All Categories'
    const searchQuery = req.query.query || "";

    try {
        // Fetch listings based on category and search query
        let listings = await data.getGallery(searchQuery, category);

        // Ensure that listings is an array (in case no results are found)
        if (!Array.isArray(listings)) {
            listings = [];
        }

        // Add bids data to each listing
        for (let listing of listings) {
            const bids = await data.getBids(listing.id);
            listing.bids = bids; // Add bids to listing object
        }

        // Render the gallery template
        res.status(200).render('gallery', { listings, category, searchQuery, createListingButton: true, searchFormButton: true });
    } catch (error) {
        console.error('Error fetching listings:', error);
        res.status(500).send('Internal Server Error');
    }
});



// Route to display a specific listing
app.get('/listing/:id', async (req, res) => {
    const listingId = parseInt(req.params.id, 10); // Convert to integer

    if (isNaN(listingId)) {
        console.error('Invalid ID:', req.params.id); // Log the invalid ID
        return res.status(400).send({ error: 'Invalid listing ID' });
    }

    try {
        const listing = await data.getListing(listingId); // Fetch from DB
        if (!listing) {
            return res.status(404).render('404');
        }

        const bidderName = req.cookies.bidder_name || "";
        res.render('listing', { listing, prefill_bidder: bidderName, escape_html, typeset_dollars, createListingButton: true, searchFormButton: true });
    } catch (error) {
        console.error('Error fetching listing:', error);
        res.status(500).send('Internal Server Error');
    }
});


// Route to create a new listing
app.post('/create', async (req, res) => {
    const { title, image_url, description, category, bid_end_date, other_category } = req.body;

    // Ensure all required fields are present
    const params = { title, image_url, description, category, bid_end_date, other_category };

    // Validate the required fields
    const requiredFields = ['title', 'image_url', 'description', 'category', 'bid_end_date'];
    for (const field of requiredFields) {
        if (!params[field] || !params[field].trim()) {
            return res.render('create_failure', { error: `Missing or invalid ${field}` });
        }
    }

    // Validate bid_end_date
    try {
        const bid_end_date = new Date(params['bid_end_date']);
        if (bid_end_date <= new Date()) {
            return res.render('create_failure', { error: 'Bid end date must be in the future.' });
        }
    } catch (error) {
        return res.render('create_failure', { error: 'Invalid bid end date.' });
    }

    // Handle 'Other' category
    if (params['category'] === 'Other' && !params['other_category']) {
        return res.render('create_failure', { error: 'Please specify an other category.' });
    }

    try {
        // Call addListing function to insert the new listing into the database
        const newListingId = await data.addListing(params);

        // If listing is successfully added, redirect to the gallery
        res.redirect(`/gallery`);
    } catch (error) {
        console.error('Error creating listing:', error);
        res.render('create_failure', { error: 'Failed to create the listing. Please try again.' });
    }
});


// Route to place a bid
// Middleware to log request details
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


app.post('/api/place_bid', async (req, res) => {
    // Validate content type
    if (req.get('Content-Type') !== 'application/json') {
        return res.status(400).json({ message: "Invalid content type or empty body." });
    }

    const { listing_id, bidder, bid_amount, bid_comment } = req.body;

    // Check for missing required properties
    if (listing_id === undefined || !bidder || !bid_amount) {
        return res.status(400).json({ message: "Missing required properties." });
    }

    // Validate and parse listing_id
    const listingId = parseInt(listing_id, 10);
    if (isNaN(listingId)) {
        return res.status(400).json({ message: "listing_id must be an integer." });
    }

    try {
        // Get the listing details
        const listingResult = await data.getListing(listingId);

        if (listingResult.length === 0) {
            return res.status(404).json({ message: "Listing not found." });
        }

        // Access bid_end_date from the result
        const { bid_end_date: bidEndDate } = listingResult;

        // Check if bid_end_date exists
        if (!bidEndDate) {
            return res.status(500).json({ message: "Missing bid end date in listing data." });
        }

        // Check if the auction has ended
        const currentDate = new Date();
        const auctionEndDate = new Date(bidEndDate);

        if (currentDate > auctionEndDate) {
            return res.status(400).json({ message: "The auction has already ended. Cannot place a bid." });
        }

        // Validate bidder and bid amount
        if (typeof bidder !== "string" || !bidder.trim()) {
            return res.status(400).json({ message: "Invalid bidder name." });
        }
        if (typeof bid_amount !== "number" || bid_amount <= 0) {
            return res.status(400).json({ message: "Invalid bid amount." });
        }

        // Get the current highest bid
        const currentHighestBid = await data.getHighestBid(listingId);

        if (bid_amount <= currentHighestBid.highestBid) {
            return res.status(409).json({ message: "Bid must be higher than the current bid." });
        }

        // Place the new bid
        const newBidId = await data.placeBid(listingId, bidder, bid_amount, bid_comment || "");

        // Get the updated list of bids after placing the new bid
        const updatedBids = await data.getBidsForListing(listingId);

        // Set a cookie for the bidder name
        res.cookie('bidder_name', bidder, { httpOnly: true, path: '/' });

        // Respond with the updated list of bids
        res.status(201).json({
            message: "Bid accepted",
            bids: updatedBids // Return the updated list of bids
        });
    } catch (error) {
        console.error("Error placing bid:", error);
        res.status(500).json({ message: "Internal server error. Could not place the bid." });
    }
});


// API to delete a listing
app.delete('/api/delete_listing', async (req, res) => {
    // Check if Content-Type is application/json
    if (req.headers['content-type'] !== 'application/json') {
        return res.status(400).send(); // Bad request if the content type is not JSON
    }

    const info = req.body;

    // Validate the structure of the body
    if (!info || typeof info !== 'object' || !info.hasOwnProperty('listing_id')) {
        return res.status(400).send(); // Bad request if the body structure is invalid
    }

    const listingId = info.listing_id;

    try {
        // Step 1: Find if the listing exists in the database
        const listingToDelete = await data.getListing(listingId);

        if (!listingToDelete) {
            return res.status(404).send(); // Not found if the listing doesn't exist
        }

        // Step 2: Delete the listing from the database
        const deletionSuccess = await data.deleteListingId(listingId);

        if (deletionSuccess) {
            return res.status(204).send(); // No Content status
        } else {
            return res.status(500).send('Failed to delete the listing'); // Internal Server Error
        }
    } catch (error) {
        console.error('Error deleting listing:', error);
        res.status(500).send('Internal Server Error');
    }
});


// 404 route - Render the 404.pug template if no other routes match
app.use((req, res) => {
    res.status(404).render('404');
});


// Start the server
app.listen(port, () => {
    console.log(`Server is running at http://localhost:${port}`);
});
