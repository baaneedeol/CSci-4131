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
