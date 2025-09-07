from http.server import BaseHTTPRequestHandler, HTTPServer
import re
from datetime import datetime

listings = [    
    {
        "id": 1,
        "title": "The Great Gatsby - First Edition",
        "image_url": "https://upload.wikimedia.org/wikipedia/commons/7/7a/The_Great_Gatsby_Cover_1925_Retouched.jpg",
        "description": "A first edition of F. Scott Fitzgerald's classic novel, published in 1925. An iconic piece of American literature.",
        "category": "First Editions",
        "bid_end_date": "2024-10-10",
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

def calculate_time_remaining(end_date):
    # Resource: https://medium.com/@Doug-Creates/measuring-elapsed-time-in-python-eed94366bbf4

    # Convert bid_end_date string to a datetime object
    end_date = datetime.strptime(end_date, "%Y-%m-%d")
    now = datetime.now()
    
    # Calculate the time difference
    time_remaining = end_date - now
    
    if time_remaining.days < 0:
        return "Auction ended"
    elif time_remaining.days == 0:
        hours, minutes = divmod(time_remaining.seconds // 60, 60)
        return f"Ends in {hours}h {minutes}m"
    else:
        return f"Ends in {time_remaining.days}d"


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
        </head>

        <body id="listings">

            <nav>
                <a href="http://localhost:4131/">About Us</a>
                <a href="http://localhost:4131/gallery">Gallery</a>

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
                    <h1 class = "bids">Bids</h1>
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
        # Check if listings matches the selected category
        if (category == "All Categories" or listing['category'] == category) and (query_lower in listing['title'].lower()):
            # Creates a link to the listing page
            listing_link = f'<a href="/listing/{listing["id"]}">{listing["title"]}</a>'

            # Determine top bid for the listings by checking bids
            if listing['bids']:
                # Extract bids and find the max bid
                bid_amounts = [bid['amount'] for bid in listing['bids']]
                top_bid = max(bid_amounts)
            else:
                top_bid = "No bids"

            # Calculate how long until the auction ends
            time_remaining = calculate_time_remaining(listing["bid_end_date"])

            # Add HTML row for this listing to listings_html
            listings_html += f"""
            <tr>
                <td>{listing_link}</td>
                <td>{len(listing['bids'])}</td>
                <td>{listing['category']}</td>
                <td>${top_bid}</td>
                <td>{listing['bid_end_date']}</td>
                <td>{time_remaining}</td>
            </tr>
            """

    # Close the table body tags after listings have been added
    listings_html += "</tbody></table>"

    # Return full HTML string for gallery
    return f"""
    <html>

        <link rel="stylesheet" href="/main.css">

        <nav>
            <a href="http://localhost:4131/">About Us</a>
            <a href="http://localhost:4131/gallery">Gallery</a>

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

        <head>
            <title>Gallery</title>
        </head>

        <body>
            <h1>Gallery</h1>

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

        </body>

    </html>
    """

# Provided function -- converts numbers like 42 or 7.347 to "$42.00" or "$7.35"
def typeset_dollars(number):
    return f"${number:.2f}"

def server(url):
    """
    url is a *PARTIAL* URL. If the browser requests `http://localhost:4131/contact?name=joe#test`
    then the `url` parameter will have the value "/contact?name=joe". So you can expect the PATH
    and any PARAMETERS from the url, but nothing else.

    This function is called each time another program/computer makes a request to this website.
    The URL represents the requested file.

    This function should return two strings in a list or tuple. The first is the content to return
    The second is the content-type.
    """
    # YOUR CODE GOES HERE!

    # Handling the URL and separate path from query if present
    if "?" in url:
        path, query_string = url.split("?", 1)
        query = parse_query_parameters(query_string)
    else:
        path, query = url, {}

    # Handling the homepage
    if path == "/" or path == "/main": 
        return open("static/html/mainpage.html").read(), "text/html"

    # Handling the gallery
    elif path == "/gallery":
        # Get the category and search query from parameters or default values (All Categories or empty) if not provided
        category = query.get('category', "All Categories") 
        search_query = query.get('query', "")  
        # Render gallery page
        return render_gallery(search_query, category), "text/html"

    # Handling individual listings
    elif path.startswith("/listing/"):
        # Extract the listing ID 
        listing_id = int(path[len("/listing/"):])
        # Find the listing with the matching ID 
        listing = next((l for l in listings if l["id"] == listing_id), None)
        # Return listing page
        return render_listing(listing), "text/html"
        
    # Handling images
    elif path == "/images/main":
        return open("static/images/BookstoreAuction.jpg", "rb").read(), "image/jpeg"  
    
    # Handling css
    elif url == "/main.css":
        return open("static/css/main.css", "r").read(), "text/css"

    # Handling Error Page 
    else: 
        return open("static/html/404.html").read(), "text/html"

# You shouldn't need to change content below this. It would be best if you just left it alone.

class RequestHandler(BaseHTTPRequestHandler):
    def do_GET(self):
        # Call the student-edited server code.
        message, content_type = server(self.path)

        # Convert the return value into a byte string for network transmission
        if type(message) == str:
            message = bytes(message, "utf8")

        # prepare the response object with minimal viable headers.
        self.protocol_version = "HTTP/1.1"
        # Send response code
        self.send_response(200)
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
