document.addEventListener('DOMContentLoaded', () => {
    const loginForm = document.getElementById('login-form');

    // ... (The auto-redirect logic for already logged-in users can stay the same) ...

    loginForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        
        const email = document.getElementById('email').value;
        const password = document.getElementById('password').value;
        const button = e.target.querySelector('button');
        button.disabled = true;
        button.textContent = 'Logging in...';

        // ======================= FRONTEND DEBUG LOG =======================
        console.log(`[FRONTEND] Preparing to send login request for email: "${email}"`);
        // ================================================================

        try {
            const response = await fetch('/api/auth/login', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ email, password })
            });

            const result = await response.json();

            if (!response.ok) {
                // This will catch errors like 400, 401, 500 from the server
                throw new Error(result.message || 'Login failed due to a server error.');
            }
            
            // ... (rest of the successful login logic) ...
            localStorage.setItem('authToken', result.token);
            const decodedToken = jwt_decode(result.token);
            if (decodedToken.role === 'admin') {
                window.location.href = '/dashboard.html';
            } else if (decodedToken.role === 'student') {
                window.location.href = '/student-dashboard.html';
            }

        } catch (error) {
            // This is where the "Incorrect email or password" message from the backend will be caught
            alert(error.message);
            button.disabled = false;
            button.textContent = 'Login';
        }
    });
});