document.addEventListener('DOMContentLoaded', function () {
    const banner = document.getElementById('auction-banner');

    // Ensure banner stays in place while blinking (by changing opacity)
    setInterval(() => {
        if (banner.style.opacity === '0') {
            banner.style.opacity = '1';
        } else {
            banner.style.opacity = '0';
        }
    }, 1000);
});
