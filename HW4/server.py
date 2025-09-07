from http.server import BaseHTTPRequestHandler, HTTPServer
import urllib  # Only for parse.unquote and parse.unquote_plus.
import json
import base64
from typing import Union, Optional
import re
import datetime
import time
# If you need to add anything above here you should check with course staff first.
from datetime import datetime


# Provided helper function. This function can help you implement rate limiting
rate_limit_store = []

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


def pass_api_rate_limit() -> tuple[bool, int | None]:
    """This function will keep track of rate limiting for you.
    Call it once per request, it will return how much delay would be needed.
    If it returns 0 then process the request as normal
    Otherwise if it returns a positive value, that's the number of seconds
    that need to pass before the next request"""
    from datetime import datetime, timedelta

    global rate_limit_store
    # you may find it useful to change these for testing, such as 1 request for 3 seconds.s
    RATE_LIMIT = 4  # requests per second
    RATE_LIMIT_WINDOW = 10  # seconds
    # Refresh rate_limit_store to only "recent" times
    rate_limit_store = [
        time
        for time in rate_limit_store
        if datetime.now() - time <= timedelta(seconds=RATE_LIMIT_WINDOW)
    ]
    if len(rate_limit_store) >= RATE_LIMIT:
        return (
            RATE_LIMIT_WINDOW - (datetime.now() - rate_limit_store[0]).total_seconds()
        )
    else:
        # Add current time to rate_limit_store
        rate_limit_store.append(datetime.now())
        return 0


def escape_html(str):
    # this i s a bare minimum for hack-prevention.
    # You might want more.
    if str is None:
        return ""
    str = str.replace("&", "&amp;")
    str = str.replace('"', "&quot;")
    str = str.replace("<", "&lt;")
    str = str.replace(">", "&gt;")
    str = str.replace("'", "&#39;")
    return str


def unescape_url(url_str):
    import urllib.parse

    # NOTE -- this is the only place urllib is allowed on this assignment.
    return urllib.parse.unquote_plus(url_str)


def parse_query_parameters(response):
    pairs = response.split("&")
    parsed_params = {}
    for pair in pairs:
        key = unescape_url(pair.split("=")[0])
        value = unescape_url(pair.split("=")[1])
        parsed_params[key] = value
    return parsed_params


def typeset_dollars(number):
    return f"${number:.2f}"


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


def render_listing(listing, prefill_bidder=""):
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

    # Prepare bidder name input based on prefill_bidder
    if prefill_bidder:
        bidder_name_input = f"""
            <label for="bidder_name">Name:</label>
            <input type="text" id="bidder_name" name="bidder_name" value="{escape_html(prefill_bidder)}" disabled>
        """
    else:
        bidder_name_input = f"""
            <label for="bidder_name">Name:</label>
            <input type="text" id="bidder_name" name="bidder_name" required>
        """

    # Return full HTML for listing page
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
                            <input type="hidden" name="listing_id" value="{listing['id']}">
                            {bidder_name_input}
                            <label for="bid_amount">Bid Amount:</label>
                            <input type="number" id="bid_amount" name="bid_amount" min="{{current_max_bid}}" required>
                            <label for="bid_comment">Comment:</label>
                            <input type="text" id="bid_comment" name="bid_comment" maxlength="50">
                            <button type="submit">Submit Bid</button>
                        </div>
                    </div>
                    <div id="bid-list">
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
            <tr data-listing-id="{listing['id']}" data-image="{escape_html(listing['image_url'])}" data-description="{escape_html(listing['description'])}">
                <td>{listing_link}</td>
                <td>{len(listing['bids'])}</td>
                <td>{listing['category']}</td>
                <td>${top_bid}</td>
                <td>{listing['bid_end_date']}</td>
                <td class="end-time" data-end-time="{listing['bid_end_date']}"></td>
                <td><button class="delete-button" onclick="deleteListing(this)">Delete</button></td> 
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
                            <th></th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr data-listing-id="{listing['id']}" data-image="{escape_html(listing['image_url'])}" data-description="{escape_html(listing['description'])}">
                            <td>{listing_link}</td>
                            <td>{len(listing['bids'])}</td>
                            <td>{listing['category']}</td>
                            <td>${top_bid}</td>
                            <td>{listing['bid_end_date']}</td>
                            <td class="end-time" data-end-time="{listing['bid_end_date']}"></td>
                            <td><button class="delete-button" onclick="deleteListing(this)">Delete</button></td> 
                        </tr>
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


# The method signature is a bit "hairy", but don't stress it -- just check the documentation below.
# NOTE some people's computers don't like the type hints. If so replace below with simply: `def server(method, url, body, headers)`
# The type hints are fully optional in python.
def server(
    request_method: str,
    url: str,
    request_body: Optional[str],
    request_headers: dict[str, str],
) -> tuple[Union[str, bytes], int, dict[str, str]]:
    """
    `method` will be the HTTP method used, for our server that's GET, POST, DELETE, and maybe PUT
    `url` is the partial url, just like seen in previous assignments
    `body` will either be the python special `None` (if the body wouldn't be sent (such as in a GET request))
         or the body will be a string-parsed version of what data was sent.
    headers will be a python dictionary containing all sent headers.

    This function returns 3 things:
    The response body (a string containing text, or binary data)
    The response code (200 = ok, 404=not found, etc.)
    A _dictionary_ of headers. This should always contain Content-Type as seen in the example below.
    """

    response_body = None
    status = 200
    response_headers = {}

    # Rate limiting for API endpoints
    if url.startswith("/api/"):
        wait_time = pass_api_rate_limit()
        if wait_time>0:
            status = 429  # Too Many Requests
            response_headers["Retry-After"] = str(wait_time)
            return "Rate limit exceeded.", status, response_headers

    # Parse URL -- this is probably the best way to do it. Delete if you want.
    parameters = None
    try:
        if "?" in url:
            url, parameters = url.split("?", 1)
            parameters = parse_query_parameters(parameters)
        else:
            url, parameters = url, {}
    except Exception as e:
        return "Invalid query parameters", 400, {"Content-Type": "text/html; charset=utf-8"}
    
    # Helper function to parse cookies
    def parse_cookies(cookie_header):
        cookies = {}
        for cookie in cookie_header.split("; "):
            # Only process cookies with a valid key=value structure
            if "=" in cookie:
                key, value = cookie.split("=", 1)
                cookies[key] = escape_html(value)
        return cookies

    try: 
        if request_method == "GET" and url in ["/", "/main"]:
            return open("static/html/mainpage.html").read(), 200, {"Content-Type": "text/html"}

        elif request_method == "GET" and url == "/gallery":  
                category = parameters.get('category', "All Categories") 
                search_query = parameters.get('query', "")
                return render_gallery(search_query, category), 200,  {"Content-Type": "text/html"}

        elif request_method == "GET" and url.startswith("/listing/"):
            listing_id = int(url[len("/listing/"):])
            listing = next((l for l in listings if l["id"] == listing_id), None)
            if listing:
                # Check for bidder_name cookie and pre-fill the form
                bidder_name = ""
                if "Cookie" in request_headers:
                    cookies = parse_cookies(request_headers["Cookie"])
                    bidder_name = cookies.get("bidder_name", "")
                return render_listing(listing, prefill_bidder=bidder_name if bidder_name else ""), 200, {"Content-Type": "text/html"}
            else:
                return open("static/html/404.html").read(), 404, {"Content-Type": "text/html"}

        elif request_method == "GET" and url == "/create":
            return open("static/html/create.html").read(), 200, {"Content-Type": "text/html"}

        elif request_method == "GET" and url == "/main.css":
            return open("static/css/main.css").read(), 200, {"Content-Type": "text/css"}

        elif request_method == "GET" and url == ("/images/main"): 
            return open("static/images/BookstoreAuction.jpg", "rb").read(), 200, {"Content-Type":"image/jpeg"}

        elif request_method == "GET" and url == "/js/bid.js":
            return open("static/js/bid.js").read(), 200, {"Content-Type": "text/javascript"}

        elif request_method == "GET" and url == "/js/new_listing.js":
            return open("static/js/new_listing.js").read(), 200, {"Content-Type": "text/javascript"}

        elif request_method == "GET" and url == "/js/table.js":
            return open("static/js/table.js").read(), 200, {"Content-Type": "text/javascript"}

        elif request_method == "GET" and url == "/js/banner.js":
            return open("static/js/banner.js").read(), 200, {"Content-Type": "text/javascript"}

        elif request_method == "POST" and url == "/create":
            if not request_body:
                return "Empty request body.", 400, {"Content-Type": "text/html"}

            try:
                data = parse_query_parameters(request_body)
            except Exception as e:
                return "Invalid data format.", 400, {"Content-Type": "text/html"}

            # Try to add a new listing
            if add_new_listing(data):
                return open("static/html/create_success.html").read(), 200, {"Content-Type": "text/html; charset=utf-8"}
            else:
                return open("static/html/create_fail.html").read(), 404, {"Content-Type": "text/html"}
                
        elif request_method == "POST" and url == "/api/place_bid":
            if request_headers.get("Content-Type") != "application/json" or not request_body:
                return json.dumps({"message": "Invalid content type or empty body."}), 400, {"Content-Type": "application/json"}

            try: 
                request_body = json.loads(request_body)
            except Exception as e:
                return json.dumps({"message": "Body could not be parsed as JSON!"}), 400, {"Content-Type": "application/json"}

            # Ensure the request body is a dictionary
            if not isinstance(request_body, dict):
                return json.dumps({"message": "Request body must be a dictionary."}), 400, {"Content-Type": "application/json"}

            # Extract required properties
            required_properties = ["listing_id", "bidder", "bid_amount", "bid_comment"]
            for prop in required_properties:
                if prop not in request_body:
                    return json.dumps({"message": f"Missing required property: {prop}"}), 400, {"Content-Type": "application/json"}

            # Convert listing_id to integer
            try:
                listing_id = int(request_body["listing_id"])
            except ValueError:
                return json.dumps({"message": "listing_id must be an integer."}), 400, {"Content-Type": "application/json"}

            # Extract values from request body
            bidder = request_body.get("bidder", "") 
            bid_amount = request_body.get("bid_amount", 0) 
            comment = request_body.get("bid_comment", "")

            # Validate types
            if not isinstance(bidder, str) or not bidder:
                return json.dumps({"message": "Invalid bidder name."}), 400, {"Content-Type": "application/json"}

            if not isinstance(bid_amount, (int, float)) or bid_amount <= 0:
                return json.dumps({"message": "Invalid bid amount."}), 400, {"Content-Type": "application/json"}

            # Check if the listing ID exists
            listing = next((lst for lst in listings if lst["id"] == listing_id), None)
            if listing is None:
                return json.dumps({"message": "Listing not found."}), 404, {"Content-Type": "application/json"}

            # Check if the new bid is greater than the current bid
            current_bid = max(bid["amount"] for bid in listing["bids"]) if listing["bids"] else 0
            if bid_amount <= current_bid:
                return json.dumps({"message": "Bid must be higher than the current bid."}), 409, {"Content-Type": "application/json"}

            # Record the new bid
            new_bid = {
                "bidder": bidder,  
                "amount": bid_amount,
                "comment": comment
            }

            # Update the listing with the new bid
            listing['bids'].insert(0, new_bid)

            # Prepare the response with updated bids
            response_body = json.dumps({
                "message": "Bid accepted",
                "bids": listing["bids"]
            })  
            response_headers["Content-Type"] = "application/json"

            # Set a cookie for the bidder
            response_headers["Set-Cookie"] = f"bidder_name={bidder}; Path=/; HttpOnly"

            return response_body, 201, response_headers  # Created: bid accepted
       
        # Handle DELETE requests
        elif request_method == "DELETE" and url == "/api/delete_listing":
            # Check for JSON content type
            if request_headers.get("Content-Type") != "application/json":
                return "", 400, {}

            # Parse the request body as JSON
            try:
                data = json.loads(request_body) if request_body else {}
            except json.JSONDecodeError:
                return "", 400, {}

            # Validate the body structure
            if not isinstance(data, dict) or "listing_id" not in data:
                return "", 400, {}

            listing_id = data["listing_id"]

            # Find the listing and delete it
            listing_to_delete = next((l for l in listings if l["id"] == listing_id), None)

            if listing_to_delete is None:
                return "", 404, {}

            # Remove the listing
            listings.remove(listing_to_delete)

            # Return 204 No Content
            return "", 204, {}

        # 404 for all other/invalid urls
        else: 
            return open("static/html/404.html").read(), 404, {"Content-Type": "text/html"}
        
    except Exception as e:
        return f"Internal server error: {str(e)}", 500, {"Content-Type": "text/plain"}


# You shouldn't need to change content below this. It would be best if you just left it alone.


class RequestHandler(BaseHTTPRequestHandler):
    def c_read_body(self):
        # Read the content-length header sent by the BROWSER
        content_length = int(self.headers.get("Content-Length", 0))
        # read the data being uploaded by the BROWSER
        body = self.rfile.read(content_length)
        # we're making some assumptions here -- but decode to a string.
        body = str(body, encoding="utf-8")
        return body

    def c_send_response(self, message, response_code, headers):
        # Convert the return value into a byte string for network transmission
        if type(message) == str:
            message = bytes(message, "utf8")

        # Send the first line of response.
        self.protocol_version = "HTTP/1.1"
        self.send_response(response_code)

        # Send headers (plus a few we'll handle for you)
        for key, value in headers.items():
            self.send_header(key, value)
        self.send_header("Content-Length", len(message))
        self.send_header("X-Content-Type-Options", "nosniff")
        self.end_headers()

        # Send the file.
        self.wfile.write(message)

    def do_POST(self):
        # Step 1: read the last bit of the request
        try:
            body = self.c_read_body()
        except Exception as error:
            # Can't read it -- that's the client's fault 400
            self.c_send_response(
                "Couldn't read body as text", 400, {"Content-Type": "text/plain"}
            )
            raise

        try:
            # Step 2: handle it.
            message, response_code, headers = server(
                "POST", self.path, body, self.headers
            )
            # Step 3: send the response
            self.c_send_response(message, response_code, headers)
        except Exception as error:
            # If your code crashes -- that's our fault 500
            self.c_send_response(
                "The server function crashed.", 500, {"Content-Type": "text/plain"}
            )
            raise

    def do_GET(self):
        try:
            # Step 1: handle it.
            message, response_code, headers = server(
                "GET", self.path, None, self.headers
            )
            # Step 3: send the response
            self.c_send_response(message, response_code, headers)
        except Exception as error:
            # If your code crashes -- that's our fault 500
            self.c_send_response(
                "The server function crashed.", 500, {"Content-Type": "text/plain"}
            )
            raise

    def do_DELETE(self):
        # Step 1: read the last bit of the request
        try:
            body = self.c_read_body()
        except Exception as error:
            # Can't read it -- that's the client's fault 400
            self.c_send_response(
                "Couldn't read body as text", 400, {"Content-Type": "text/plain"}
            )
            raise

        try:
            # Step 2: handle it.
            message, response_code, headers = server(
                "DELETE", self.path, body, self.headers
            )
            # Step 3: send the response
            self.c_send_response(message, response_code, headers)
        except Exception as error:
            # If your code crashes -- that's our fault 500
            self.c_send_response(
                "The server function crashed.", 500, {"Content-Type": "text/plain"}
            )
            raise


def run():
    PORT = 4131
    print(f"Starting server http://localhost:{PORT}/")
    server = ("", PORT)
    httpd = HTTPServer(server, RequestHandler)
    httpd.serve_forever()


run()

