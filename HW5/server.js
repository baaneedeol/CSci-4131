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
app.use('/img', express.static(path.join(__dirname, 'resources/img')));

// Rate Limiting Setup
let rateLimitStore = [];
const RATE_LIMIT = 3; // requests per second
const RATE_LIMIT_WINDOW = 10; // seconds

listings = [
    {
        "id": 1,
        "title": "The Great Gatsby - First Edition",
        "image_url": "https://upload.wikimedia.org/wikipedia/commons/7/7a/The_Great_Gatsby_Cover_1925_Retouched.jpg",
        "description": "A first edition of F. Scott Fitzgerald's classic novel, published in 1925. An iconic piece of American literature.",
        "category": "First Editions",
        "bid_end_date": "2024-12-10",
        "bids": [
            { "bidder": "Alice", "amount": 2000, "comment": "Can't miss this one!" },
            { "bidder": "Bob", "amount": 2200, "comment": "" },
            { "bidder": "Charlie", "amount": 2500, "comment": "A great addition to my collection!" }
        ]
    },
    {
        "id": 2,
        "title": "To Kill a Mockingbird - Signed Copy",
        "image_url": "https://upload.wikimedia.org/wikipedia/commons/4/4f/To_Kill_a_Mockingbird_%28first_edition_cover%29.jpg",
        "description": "A signed copy of Harper Lee's renowned novel. A treasured and timeless work on racial injustice.",
        "category": "Signed Copies",
        "bid_end_date": "2025-08-22",
        "bids": [
            { "bidder": "Katniss", "amount": 500, "comment": "" },
            { "bidder": "Jude", "amount": 100, "comment": "The cover seems cool." },
        ]
    },
    {
        "id": 3,
        "title": "Complete Works of Shakespeare - Rare Collection",
        "image_url": "https://upload.wikimedia.org/wikipedia/commons/f/f1/The_Royal_Windsor_Edition_of_the_Complete_Works_of_Shakespeare.jpg",
        "description": "A rare collection of the complete works of William Shakespeare. Beautifully bound and in excellent condition.",
        "category": "Rare Collections",
        "bid_end_date": "2025-03-27",
        "bids": [
            { "bidder": "Eve", "amount": 5020, "comment": "A rare find!" },
            { "bidder": "Oraya", "amount": 4000, "comment": "" },
            { "bidder": "Macy", "amount": 1000, "comment": "I've been looking for this everywhere!" },
            { "bidder": "Pippa", "amount": 5420, "comment": "So cool!" },
            { "bidder": "Ravi", "amount": 24300, "comment": "" },
            { "bidder": "Inej", "amount": 52340, "comment": "Love book auctions!" },
            { "bidder": "Kaz", "amount": 500, "comment": "" },
        ]
    },
    {
        "id": 4,
        "title": "Moby Dick - Classic Edition",
        "image_url": "https://upload.wikimedia.org/wikipedia/commons/4/4c/Moby_Dick_for_Wikicommons.jpg",
        "description": "A vintage edition of Herman Melville's epic tale of the sea. A must-have for any serious collector.",
        "category": "Classic Literature",
        "bid_end_date": "2024-10-3",
        "bids": [
            { "bidder": "Edward", "amount": 1000, "comment": "Love collecting classics!" },
            { "bidder": "Bella", "amount": 100, "comment": "" },
            { "bidder": "Cardan", "amount": 25000, "comment": "BOOOOOOOOOKS!" },
            { "bidder": "Sahej", "amount": 10, "comment": "" },
            { "bidder": "Ammtoje", "amount": 10000, "comment": "I don't like books. This is for my sister." },
        ]
    }
]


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
        console.log(`${formattedTimestamp} Method: ${req.method}, URL: ${req.originalUrl}, Status: ${statusCode}, Listings: ${listings.length}`);
        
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


// Route to display gallery
app.get('/gallery', (req, res) => {
    const category = req.query.category || "All Categories";
    const searchQuery = req.query.query || "";

    // Filter listings based on category and search query
    const filteredListings = listings
        .filter(listing => {
            const matchesCategory = category === "All Categories" || listing.category === category;
            const matchesSearch = searchQuery === "" || listing.title.toLowerCase().includes(searchQuery.toLowerCase());
            return matchesCategory && matchesSearch;
        })
        .map(listing => {
            // Inline top bid logic
            const top_bid = listing.bids.length ? Math.max(...listing.bids.map(bid => bid.amount)) : "No bids";
            return {
                ...listing,
                top_bid: top_bid
            };
        });

    // Render gallery.pug with filtered listings
    res.status(200).render('gallery', { listings: filteredListings, category, searchQuery, createListingButton: true, searchFormButton: true });
});


// Route to display a specific listing
app.get('/listing/:id', (req, res) => {
    const listingId = parseInt(req.params.id, 10);
    const listing = listings.find(l => l.id === listingId);

    if (!listing) {
        // Render a 404 page if listing is not found
        return res.status(404).render('404');
    }

    // Check for bidder_name cookie to pre-fill the form
    const bidderName = req.cookies.bidder_name || "";

    // Render the listing page with pre-filled bidder name if available
    res.render('listing', { listing, prefill_bidder: bidderName, escape_html, typeset_dollars, createListingButton: true, searchFormButton: true });
});


// Route to create a new listing
app.post('/create', (req, res) => {
    const { title, image_url, description, category, bid_end_date, other_category } = req.body;

    // Ensure all required fields are present
    const params = { title, image_url, description, category, bid_end_date, other_category };

    const addNewListing = (params) => {
        // Validate required fields
        const requiredFields = ['title', 'image_url', 'description', 'category', 'bid_end_date'];
        for (const field of requiredFields) {
            if (!params[field] || !params[field].trim()) {
                return false;
            }
        }

        // Validate bid_end_date
        try {
            const bid_end_date = new Date(params['bid_end_date']);
            if (bid_end_date <= new Date()) {
                return false;
            }
        } catch (error) {
            return false;
        }

        // Handle 'Other' category
        if (params['category'] === 'Other' && !params['other_category']) {
            return false;
        }

        // Create new listing
        const newListing = {
            id: listings.length ? Math.max(...listings.map(listing => listing.id)) + 1 : 1,
            title: params['title'].trim(),
            image_url: params['image_url'].trim(),
            description: params['description'].trim(),
            category: params['category'].trim(),
            bid_end_date: params['bid_end_date'].trim(),
            bids: []  // New listings start with no bids
        };

        listings.push(newListing);
        return true;
    };

    if (addNewListing(params)) {
        res.redirect('/gallery');
    } else {
        res.render('create_failure')
    }
});


// Route to place a bid
app.post('/api/place_bid', (req, res) => {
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

    // Find the listing
    const listing = listings.find(l => l.id === listingId);
    if (!listing) {
        return res.status(404).json({ message: "Listing not found." });
    }

    // Check if the auction has ended
    const currentDate = new Date();
    const auctionEndDate = new Date(listing.bid_end_date);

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

    // Check if bid is higher than current highest bid
    const currentHighestBid = listing.bids.length ? Math.max(...listing.bids.map(b => b.amount)) : 0;
    if (bid_amount <= currentHighestBid) {
        return res.status(409).json({ message: "Bid must be higher than the current bid." });
    }

    // Record the new bid
    const newBid = { bidder, amount: bid_amount, comment: bid_comment || "" };
    listing.bids.unshift(newBid);

    // Set a cookie for the bidder name
    res.cookie('bidder_name', bidder, { httpOnly: true, path: '/' });

    // Respond with updated bids
    res.status(201).json({
        message: "Bid accepted",
        bids: listing.bids
    });
});


// API to delete a listing
app.delete('/api/delete_listing', (req, res) => {
    // Check if Content-Type is application/json
    if (req.headers['content-type'] !== 'application/json') {
        return res.status(400).send(); // Bad request if the content type is not JSON
    }

    const data = req.body;

    // Validate the structure of the body
    if (!data || typeof data !== 'object' || !data.hasOwnProperty('listing_id')) {
        return res.status(400).send(); // Bad request if the body structure is invalid
    }

    const listingId = data.listing_id;

    // Find the listing to delete
    const listingToDelete = listings.find(l => l.id === listingId);

    if (!listingToDelete) {
        return res.status(404).send(); // Not found if the listing doesn't exist
    }

    // Remove the listing
    listings = listings.filter(l => l.id !== listingId);

    // Return 204 No Content status
    return res.status(204).send();
});


// 404 route - Render the 404.pug template if no other routes match
app.use((req, res) => {
    res.status(404).render('404');
});


// Start the server
app.listen(port, () => {
    console.log(`Server is running at http://localhost:${port}`);
});
