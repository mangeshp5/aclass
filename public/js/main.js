/**
 * ================================================
 *          EduManage Pro - Main Script
 *  This file contains reusable, global functions
 *  that can be used across different pages.
 * ================================================
 */

/**
 * A reusable function for showing non-blocking toast notifications on the page.
 * It looks for a div with the id 'notification-container' to place the toasts.
 * 
 * @param {string} message - The message to display inside the notification.
 * @param {string} [type='success'] - The type of notification. Can be 'success' or 'error'.
 */
function showNotification(message, type = 'success') {
    // Find the container element on the current page.
    const container = document.getElementById('notification-container');
    
    // If no container exists on the page, log an error and exit gracefully.
    if (!container) {
        console.error('Notification container not found on this page. Cannot display notification.');
        return;
    }

    // Create the main toast element and add its classes.
    const toast = document.createElement('div');
    toast.className = `notification-toast ${type}`;

    // Determine the icon based on the notification type.
    const icon = type === 'success' ? '✔' : '✖';

    // Set the inner HTML of the toast with the icon and message.
    toast.innerHTML = `
        <div class="notification-icon">${icon}</div>
        <div class="notification-message">${message}</div>
    `;
    
    // Add the new toast to the container.
    container.appendChild(toast);
    
    // Use a short timeout to allow the element to be added to the DOM before adding the 'show' class,
    // which triggers the CSS transition for a smooth slide-in animation.
    setTimeout(() => {
        toast.classList.add('show');
    }, 100);
    
    // Set a timeout to automatically remove the notification after a few seconds.
    setTimeout(() => {
        // First, remove the 'show' class to trigger the slide-out animation.
        toast.classList.remove('show');
        
        // Listen for the end of the CSS transition. Once the fade-out is complete,
        // physically remove the element from the DOM to keep it clean.
        toast.addEventListener('transitionend', () => {
            if (toast.parentElement) {
                toast.remove();
            }
        });
        
    }, 4000); // Notification stays on screen for 4 seconds.
}