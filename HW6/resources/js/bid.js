function toggleBidForm() {
    console.log("Toggling bid form");

    // Get the elements by ID
    const bidForm = document.getElementById('bid-form');
    const bidButton = document.getElementById('place-bid-button');
    
    if (bidForm.style.display === 'none') {
        // If the form is hidden
        bidForm.style.display = 'block';
        // Change the button text
        bidButton.textContent = 'Cancel Bid';
    } else {
        // If the form is visible
        bidForm.style.display = 'none';
        // Change the button text
        bidButton.textContent = 'Place Bid';
    }
}

document.addEventListener("DOMContentLoaded", () => {
    const submitBidButton = document.querySelector("#bid-form button[type='submit']"); // Selecting the submit button correctly
    const bidList = document.getElementById("bid-list");
    
    submitBidButton.addEventListener("click", async (event) => {
        event.preventDefault(); // Prevent the default form submission

        const listingId = document.querySelector("#bid-form input[name='listing_id']").value; 
        const bidderName = document.getElementById("bidder_name").value; 
        const bidAmount = parseFloat(document.getElementById("bid_amount").value); 
        const comment = document.getElementById("bid_comment").value || null;

        const bidData = {
            listing_id: listingId,
            bidder: bidderName,
            bid_amount: bidAmount,
            bid_comment: comment,
        };

        url = '/api/place_bid'

        try {
            const response = await fetch(url, {
                method: "POST",
                headers: {"Content-Type": "application/json"},
                body: JSON.stringify(bidData),
            });

            const data = await response.json();

            if (response.status === 201) {
                const bids = data.bids; // Ensure the correct extraction of bids
                updateBidList(bids);
                clearForm();
                toggleBidForm(); // Close the bid form after a successful bid
            } else if (response.status === 409) {
                document.getElementById('bid_amount').style.border = '2px solid red'; // Indicate error
                updateBidList(bids); 
            } else {
                alert("Server error occurred. Please try again.");
            }
        } catch (error) {
            console.error("Error:", error);
            alert("A network error occurred. Please check your connection.");
        }
        
    });


    function updateBidList(bids) {
        const bidList = document.getElementById("bid-list");
        bidList.innerHTML = ""; // Clear the existing list to avoid duplicates
        console.log("Bids received for update:", bids); 
        
        if (Array.isArray(bids) && bids.length > 0) {
            bids.forEach(bid => {
                // Create bid box container
                const bidBox = document.createElement("div");
                bidBox.className = "bid-box"; 
            
                // Create bid details section
                const bidDetails = document.createElement("div");
                bidDetails.className = "bid-details"; 
            
                // Create and style bidder name element
                const bidderName = document.createElement("span");
                bidderName.className = "bidder-name";
                bidderName.textContent = bid.bidder;
            
                // Create and style bid amount element
                const bidAmount = document.createElement("span");
                bidAmount.className = "bid-amount";
                bidAmount.textContent = typesetDollars(bid.amount);
            
                // Append name and amount to bid details section
                bidDetails.append(bidderName, bidAmount);
            
                // Create and style bid comment section
                const bidComment = document.createElement("div");
                bidComment.className = "bid-comment";
                bidComment.textContent = bid.comment || "";
            
                // Assemble the bid box
                bidBox.append(bidDetails, bidComment);
            
                // Append to the bid list
                bidList.appendChild(bidBox);
            });
        }
    }
        
    function typesetDollars(number) {
        return `$${number.toFixed(2)}`;
    }
    

    function clearForm() {
        document.getElementById("bidder_name").value = "";
        document.getElementById("bid_amount").value = "";
        document.getElementById("bid_comment").value = "";
        document.getElementById('bid_amount').style.border = ''; 
    }
});
