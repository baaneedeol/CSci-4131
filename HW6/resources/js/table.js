// Auction End Time 
document.addEventListener("DOMContentLoaded", function() {
    // Function to update the auction time every second
    function updateAuctionTimes() {
        const now = new Date().getTime();  // Current time in milliseconds
        const auctionRows = document.querySelectorAll('.end-time'); // Select elements with 'end-time'

        // Loop through the auctionRows
        auctionRows.forEach(row => {

            // Get the auction end time from the 'data-end-time' of each row
            const endTime = new Date(row.getAttribute('data-end-time')).getTime();  // Auction end time in milliseconds
            const timeDiff = endTime - now; 

            if (timeDiff <= 0) {
                // If auction has ended
                row.textContent = "Auction ended";
            } else {
                // Calculate remaining time in days, hours, minutes, seconds
                const days = Math.floor(timeDiff / (1000 * 60 * 60 * 24));
                const hours = Math.floor((timeDiff % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
                const minutes = Math.floor((timeDiff % (1000 * 60 * 60)) / (1000 * 60));
                const seconds = Math.floor((timeDiff % (1000 * 60)) / 1000);

                row.textContent = `${days}d, ${hours}h, ${minutes}m, ${seconds}s`;
            }
        });
    }
    // Call the function every 1000 milliseconds
    setInterval(updateAuctionTimes, 1000);
});

// Preview Box for Gallery 
document.addEventListener("DOMContentLoaded", function () {
    const rows = document.querySelectorAll(".listings-table tbody tr"); // Select table rows

    // Get the elements 
    const previewImage = document.getElementById("preview-image");
    const previewDescription = document.getElementById("preview-description");
    const previewArea = document.getElementById("preview-area");

    // Loop through each row
    rows.forEach(row => {

        // Event listener for mouse entering the row
        row.addEventListener("mouseenter", function () {

            // Get the image and description
            const image = this.getAttribute("data-image");
            const description = this.getAttribute("data-description")
            
            // Set the preview image source to the row's image
            previewImage.src = image;
            // Set the preview description text to the row's description
            previewDescription.textContent = description;
            
            // Make the preview visible
            previewImage.style.display = "block";
            previewDescription.style.display = "block";
        });

        // Event listener for mouse leaving the row
        row.addEventListener("mouseleave", function () {
            // Hide the preview
            previewImage.style.display = "none";
            previewDescription.style.display = "none";
        });
    });
});

function deleteListing(button) {
    // Get the listing ID from the closest table row
    const listingId = button.closest('tr').getAttribute('data-listing-id');

    // Send a DELETE request to the server
    fetch('/api/delete_listing', {
        method: 'DELETE',
        headers: {
            'Content-Type': 'application/json'
        },
        body: JSON.stringify({ listing_id: parseInt(listingId) }) // Send the listing_id as JSON
    })
    .then(response => {
        if (response.status === 204) {
            // Successfully deleted, remove the row from the table
            button.closest('tr').remove();
        } else if (response.status === 404) {
            alert('Listing not found.');
        } else {
            alert('An error occurred while trying to delete the listing.');
        }
    })
    .catch(error => {
        alert('An unexpected error occurred: ' + error.message);
    });
}

