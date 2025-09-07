from http.server import BaseHTTPRequestHandler, HTTPServer
from datetime import datetime

listings = [    
    {
        "id": 1,
        "title": "The Great Gatsby - First Edition",
        "image_url": "https://upload.wikimedia.org/wikipedia/commons/7/7a/The_Great_Gatsby_Cover_1925_Retouched.jpg",
        "description": "A first edition of F. Scott Fitzgerald's classic novel, published in 1925. An iconic piece of American literature.",
        "category": "First Editions",
        "bid_end_date": "2024-12-10",
        "bids": [
            {"bidder": "Alice", "amount": 2000, "comment": "Can't miss this one!"},
            {"bidder": "Bob", "amount": 2200, "comment": ""},
            {"bidder": "Charlie", "amount": 2500, "comment": "A great addition to my collection!"}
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
            {"bidder": "Katniss", "amount": 500, "comment": ""},
            {"bidder": "Jude", "amount": 100, "comment": "The cover seems cool."},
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
            {"bidder": "Eve", "amount": 5020, "comment": "A rare find!"},
            {"bidder": "Oraya", "amount": 4000, "comment": ""},
            {"bidder": "Macy", "amount": 1000, "comment": "I've been looking for this everywhere!"},           
            {"bidder": "Pippa", "amount": 5420, "comment": "So cool!"},
            {"bidder": "Ravi", "amount": 24300, "comment": ""},
            {"bidder": "Inej", "amount": 52340, "comment": "Love book auctions!"},
            {"bidder": "Kaz", "amount": 500, "comment": ""},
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
            {"bidder": "Edward", "amount": 1000, "comment": "Love collecting classics!"},
            {"bidder": "Bella", "amount": 100, "comment": ""},
            {"bidder": "Cardan", "amount": 25000, "comment": "BOOOOOOOOOKS!"},
            {"bidder": "Sahej", "amount": 10, "comment": ""},
            {"bidder": "Ammtoje", "amount": 10000, "comment": "I don't like books. This is for my sister."},
        ]
    }
]

# PUT YOUR GLOBAL VARIABLES AND HELPER FUNCTIONS HERE.

def escape_html(str):
    str = str.replace("&", "&amp;")
    str = str.replace('"', "&quot;")
    str = str.replace("'", "&#39;")    
    str = str.replace("<", "&lt;")    
    str = str.replace(">", "&gt;")     
    str = str.replace(" ", "&nbsp;")   
    return str


def unescape_url(url_str):
    import urllib.parse

    # NOTE -- this is the only place urllib is allowed on this assignment.
    return urllib.parse.unquote_plus(url_str)


def parse_query_parameters(response):
    params = {}

    # Split the query string into key-value pairs
    pairs = response.split("&")

    # Iterate over each key-value pair
    for pair in pairs:
        # Split the pair by '=' to separate key and value
        if '=' in pair:
            key, value = pair.split("=", 1) 
            params[unescape_url(key)] = unescape_url(value)
        else:
            params[unescape_url(pair)] = ""

    return params

def add_new_bid(params):

    # Ensure that all required fields are present
    required_fields = ['listing_id', 'bidder_name', 'bid_amount']
    for field in required_fields:
        if field not in params or not params[field].strip():
            return False 

    # Find the listing by ID
    try:
        listing_id = int(params['listing_id'])
        listing = next((lst for lst in listings if lst['id'] == listing_id), None)
        if listing is None:
            return False 
    except ValueError:
        return False  

    # Ensure the bid amount is a valid number and greater than the top bid
    try:
        bid_amount = float(params['bid_amount'])
        top_bid = max(bid['amount'] for bid in listing['bids']) if listing['bids'] else 0
        if bid_amount <= top_bid:
            return False 
    except ValueError:
        return False  

    if listing:

        # Convert the bid_end_date string to a datetime object
        bid_end_date = datetime.strptime(listing['bid_end_date'], '%Y-%m-%d')

        # Check if the bid is still valid
        if bid_end_date < datetime.now():
            return False  

    # Add the new bid to the listing's bids list
    new_bid = {
        "bidder": params['bidder_name'].strip(),
        "amount": bid_amount,
        "comment": params.get('bid_comment', '').strip() 
    }

    # Insert new bid to the top
    listing['bids'].insert(0, new_bid)

    return True  # Success

def add_new_listing(params):
    # Ensure that all required fields are present
    required_fields = ['title', 'image_url', 'description', 'category', 'bid_end_date']
    for field in required_fields:
        if field not in params or not params[field].strip():
            return False  

    # Validate bid_end_date
    try:
        bid_end_date = datetime.strptime(params['bid_end_date'], "%Y-%m-%d")
        if bid_end_date <= datetime.now():
            return False
    except ValueError:
        return False 
    
    # Validate other category field if category is "Other"
    if params['category'] == 'Other' and not params['other_category']:
        return False  

    # Create a new listing
    new_listing = {
        "id": max([listing["id"] for listing in listings]) + 1, 
        "title": params['title'].strip(),
        "image_url": params['image_url'].strip(),
        "description": params['description'].strip(),
        "category": params['category'].strip(),
        "bid_end_date": params['bid_end_date'].strip(),
        "bids": []  # New listings start with no bids
    }

    # Append the new listing to the global listings list
    listings.append(new_listing)

    return True 

def render_listing(listing):
    # Initialize bids
    bids_html = "" 

    # Loop through bids in the listings to create the HTML
    for bid in listing['bids']:
        # Create the HTML structure for each bid
        bids_html += f"""
        <div class="bid-box">

            <div class="bid-details">
                <span class="bidder-name">{escape_html(bid['bidder'])}</span>
                <span class="bid-amount">{typeset_dollars(bid['amount'])}</span>
            </div>

            <div class="bid-comment">{escape_html(bid['comment'])}</div>

        </div>
        """

    # Return  full HTML for listing page
    return f"""
    <html>
        <head>
            <title>{escape_html(listing['title'])}</title>
            <link rel="stylesheet" href="/main.css">
            <script src="/js/bid.js"></script>
        </head>
        <body id="listings">
            <nav>
                <a href="http://localhost:4131/">About Us</a>
                <a href="http://localhost:4131/gallery">Gallery</a>
                <a href="http://localhost:4131/create" class="create-link">Create Listing</a>
                <form action="/gallery" method="get" id="search-form">
                    <input type="text" id="search-bar" name="query" placeholder="Search by title...">
                    <select name="category">
                        <option value="All Categories">All Categories</option>
                        <option value="First Editions">First Editions</option>
                        <option value="Signed Copies">Signed Copies</option>
                        <option value="Rare Collections">Rare Collections</option>
                        <option value="Classic Literature">Classic Literature</option>
                    </select>
                    <input type="submit" value="Search">
                </form>
            </nav>
            <h1 class="listing-title">{escape_html(listing['title'])}</h1>
            <div class="container">
                <div class="left-column">
                    <div class="image-container">
                        <img src="{escape_html(listing['image_url'])}" alt="{escape_html(listing['title'])}">
                    </div>
                    <div class="description-container">
                        <p>{escape_html(listing['description'])}</p>
                    </div>
                </div>
                <div class="right-column">
                    <h1 class="bids">Bids</h1>
                    <div id="new-bid">
                        <div class="button-container"> 
                            <button id="place-bid-button" onclick="toggleBidForm()">Place Bid</button>
                        </div>
                        <div id="bid-form" style="display: none;"> 
                            <form action="/place_bid" method="POST">
                                <input type="hidden" name="listing_id" value="{listing['id']}">
                                <label for="bidder_name">Name:</label>
                                <input type="text" id="bidder_name" name="bidder_name" required>
                                <br>
                                <label for="bid_amount">Bid Amount:</label>
                                <input type="number" id="bid_amount" name="bid_amount" min="{{current_max_bid}}" required>
                                <br>
                                <label for="bid_comment">Comment:</label>
                                <input type="text" id="bid_comment" name="bid_comment" maxlength="50">
                                <br>
                                <button type="submit">Submit Bid</button>
                            </form>
                        </div>
                    </div>
                    <div class="bid-list">
                        {bids_html if bids_html else "<div class='no-bids'>No bids placed yet.</div>"}
                    </div>
                </div>
            </div>
        </body>
    </html>
    """

def render_gallery(query, category):
    # Initialize listings
    listings_html = ""

    # Convert all letters to lowercase
    query_lower = query.lower()

    # Loop through each listing and apply the search and filter
    for listing in listings:

        # Check if listings match the selected category
        if (category == "All Categories" or listing['category'] == category) and (query_lower in listing['title'].lower()):

            # Create a link to the listing page
            listing_link = f'<a href="/listing/{listing["id"]}">{listing["title"]}</a>'

            # Determine top bid for the listings by checking bids
            if listing['bids']:
                # Extract bids and find the max bid
                bid_amounts = [bid['amount'] for bid in listing['bids']]
                top_bid = max(bid_amounts)
            else:
                top_bid = "No bids"

            # Add HTML row for this listing to listings_html
            listings_html += f"""
            <tr data-image="{escape_html(listing['image_url'])}" data-description="{escape_html(listing['description'])}">
                <td>{listing_link}</td>
                <td>{len(listing['bids'])}</td>
                <td>{listing['category']}</td>
                <td>${top_bid}</td>
                <td>{listing['bid_end_date']}</td>
                <td class="end-time" data-end-time="{listing['bid_end_date']}"></td>
            </tr>
            """

    # Close the table body tags after listings have been added
    listings_html += "</tbody></table>"

    # Return full HTML string for gallery
    return f"""
    <html>
        <head>
            <title>Gallery</title>
            <link rel="stylesheet" href="/main.css">
            <script src="/js/table.js"></script>
        </head>
        <nav>
            <a href="http://localhost:4131/">About Us</a>
            <a href="http://localhost:4131/gallery">Gallery</a>
            <a href="http://localhost:4131/create" class="create-link">Create Listing</a>
            <form action="/gallery" method="get" id="search-form">
                <input type="text" id="search-bar" name="query" placeholder="Search by title...">
                <select name="category">
                    <option value="All Categories">All Categories</option>
                    <option value="First Editions">First Editions</option>
                    <option value="Signed Copies">Signed Copies</option>
                    <option value="Rare Collections">Rare Collections</option>
                    <option value="Classic Literature">Classic Literature</option>
                    <option value="Other">Other</option>
                </select>
                <input type="submit" value="Search">
            </form>
        </nav>
        <body>
            <h1>Gallery</h1>
            <div class="gallery-container">
                <table class="listings-table">
                    <thead>
                        <tr>
                            <th>Listing</th>
                            <th>Number of Bids</th>
                            <th>Category</th>
                            <th>Top Bid</th>
                            <th>Bid End Date</th>
                            <th>Time Remaining</th>
                        </tr>
                    </thead>
                    <tbody>
                        {listings_html}
                    </tbody>
                </table>
                <div class="preview-area" id="preview-area">
                    <img id="preview-image" src="" alt="Preview" style="display: none;">
                    <p id="preview-description" style="display: none;"></p>
                </div>
            </div>
        </body>
    </html>
    """

# Provided function -- converts numbers like 42 or 7.347 to "$42.00" or "$7.35"
def typeset_dollars(number):
    return f"${number:.2f}"


def server_GET(url: str) -> tuple[str | bytes, str, int]:
    """
    url is a *PARTIAL* URL. If the browser requests `http://localhost:4131/contact?name=joe`
    then the `url` parameter will have the value "/contact?name=joe". (so the schema and
    authority will not be included, but the full path, any query, and any anchor will be included)

    This function is called each time another program/computer makes a request to this website.
    The URL represents the requested file.

    This function should return three values (string or bytes, string, int) in a list or tuple. The first is the content to return
    The second is the content-type. The third is the HTTP Status Code for the response
    """
    # YOUR CODE GOES HERE!

    # Handling the URL and separating path from query if present
    if "?" in url:
        path, query_string = url.split("?", 1)
        query = parse_query_parameters(query_string)
    else:
        path, query = url, {}

    # Handling the homepage
    if path == "/" or path == "/main": 
        return open("static/html/mainpage.html").read(), "text/html", 200

    # Handling the gallery
    elif path == "/gallery":
        category = query.get('category', "All Categories") 
        search_query = query.get('query', "")
        return render_gallery(search_query, category), "text/html", 200

    # Handling individual listings
    elif path.startswith("/listing/"):
        try:
            listing_id = int(path[len("/listing/"):])  # Extract the listing ID 
            listing = next((l for l in listings if l["id"] == listing_id), None)  # Lookup listing
            if listing:
                return render_listing(listing), "text/html", 200  # Return listing page
            else:
                raise ValueError("Listing not found")  # Trigger not found if ID is invalid
        except ValueError:
            return open("static/html/404.html").read(), "text/html", 404  # Handle invalid listing ID

    # Handling the create page
    elif path == "/create":
        return open("static/html/create.html").read(), "text/html", 200

    # Handling create success and failure responses
    elif path == "/create_success":
        return open("static/html/create_success.html").read(), "text/html", 200
    elif path == "/create_fail":
        return open("static/html/create_fail.html").read(), "text/html", 200

    # Handling CSS
    elif path == "/main.css":
        return open("static/css/main.css").read(), "text/css", 200

    # Handling JavaScript files
    elif path == "/js/bid.js":
        return open("static/js/bid.js").read(), "text/javascript", 200
    elif path == "/js/new_listing.js":
        return open("static/js/new_listing.js").read(), "text/javascript", 200
    elif path == "/js/table.js":
        return open("static/js/table.js").read(),  "text/javascript", 200
    #EXTRA CREDIT
    elif path == "/js/banner.js":
        return open("static/js/banner.js").read(),  "text/javascript", 200


    # Handling images
    elif path == ("/images/main"): 
        return open("static/images/BookstoreAuction.jpg", "rb").read(), "image/jpeg", 200

    # Handling Error Page 
    else: 
        return open("static/html/404.html").read(), "text/html", 404


def server_POST(url: str, body: str) -> tuple[str | bytes, str, int]:
    """
    url is a *PARTIAL* URL. If the browser requests `http://localhost:4131/contact?name=joe`
    then the `url` parameter will have the value "/contact?name=joe". (so the schema and
    authority will not be included, but the full path, any query, and any anchor will be included)

    This function is called each time another program/computer makes a POST request to this website.

    This function should return three values (string or bytes, string, int) in a list or tuple. The first is the content to return
    The second is the content-type. The third is the HTTP Status Code for the response
    """
    # Handling the creation of new listings
    if url == "/create":
        params = parse_query_parameters(body)  # Parse the POST body

        # If everything is valid, add the new listing
        if add_new_listing(params):  
            return open("static/html/create_success.html").read(), "text/html", 201
        else:
            return open("static/html/create_fail.html").read(), "text/html", 400

    # Handling bids
    elif url.startswith("/place_bid"):
        params = parse_query_parameters(body)  # Parse the POST body for parameters

        if add_new_bid(params):  # Try to add a new bid
            return open("static/html/create_success.html").read(), "text/html", 201  
        else:
            return open("static/html/create_fail.html").read(), "text/html", 400  

    # If the URL doesn't match any known POST endpoints
    return open("static/html/404.html").read(), "text/html", 404


# You shouldn't need to change content below this. It would be best if you just left it alone.

class RequestHandler(BaseHTTPRequestHandler):
    def do_POST(self):
        # Read the content-length header sent by the BROWSER
        content_length = int(self.headers.get("Content-Length", 0))
        # read the data being uploaded by the BROWSER
        body = self.rfile.read(content_length)
        # we're making some assumptions here -- but decode to a string.
        body = str(body, encoding="utf-8")

        message, content_type, response_code = server_POST(self.path, body)

        # Convert the return value into a byte string for network transmission
        if type(message) == str:
            message = bytes(message, "utf8")

        # prepare the response object with minimal viable headers.
        self.protocol_version = "HTTP/1.1"
        # Send response code
        self.send_response(response_code)
        # Send headers
        # Note -- this would be binary length, not string length
        self.send_header("Content-Length", len(message))
        self.send_header("Content-Type", content_type)
        self.send_header("X-Content-Type-Options", "nosniff")
        self.end_headers()

        # Send the file.
        self.wfile.write(message)
        return

    def do_GET(self):
        # Call the student-edited server code.
        message, content_type, response_code = server_GET(self.path)

        # Convert the return value into a byte string for network transmission
        if type(message) == str:
            message = bytes(message, "utf8")

        # prepare the response object with minimal viable headers.
        self.protocol_version = "HTTP/1.1"
        # Send response code
        self.send_response(response_code)
        # Send headers
        # Note -- this would be binary length, not string length
        self.send_header("Content-Length", len(message))
        self.send_header("Content-Type", content_type)
        self.send_header("X-Content-Type-Options", "nosniff")
        self.end_headers()

        # Send the file.
        self.wfile.write(message)
        return


def run():
    PORT = 4131
    print(f"Starting server http://localhost:{PORT}/")
    server = ("", PORT)
    httpd = HTTPServer(server, RequestHandler)
    httpd.serve_forever()


run()
