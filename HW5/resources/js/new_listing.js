document.addEventListener('DOMContentLoaded', function () {
    // Get references to the dropdown and the "Other Category" field
    const categorySelect = document.getElementById('category');
    const otherCategoryField = document.getElementById('other-category-field');

    // Add an event listener for when the category dropdown value changes
    categorySelect.addEventListener('change', function () {
        // Check if the selected value is 'other'
        if (this.value === 'Other') {
            otherCategoryField.style.display = 'block';
        } else {
            otherCategoryField.style.display = 'none';
        }
    });

});

