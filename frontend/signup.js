document.addEventListener('DOMContentLoaded', () => {
    const form = document.getElementById('signup-form');
    const errorDiv = document.getElementById('error');
    const API_BASE_URL = 'http://localhost:5001';
    console.log(form);
    
    if (form) {
        // Listen for the form's "submit" event, not the button's "click" event
        form.addEventListener('submit', async (e) => {
            // Prevent the default form submission (which reloads the page)
            e.preventDefault();
            errorDiv.style.display = 'none';

            const email = document.getElementById('email').value;
            const password = document.getElementById('password').value;
            console.log(email, password);
            
            try {
                const res = await fetch(`${API_BASE_URL}/api/user/signup`, {
                    method: 'POST',
                    body: JSON.stringify({ email, password }),
                    headers: { 'Content-Type': 'application/json' }
                });
                const data = await res.json();

                if (!res.ok) {
                    errorDiv.textContent = data.error || 'An unknown error occurred.';
                    errorDiv.style.display = 'block';
                } else {
                    localStorage.setItem('user', JSON.stringify(data));
                    window.location.href = '/frontend/index.html';
                }
            } catch (err) {
                errorDiv.textContent = 'Network Error: Could not connect to the server.';
                errorDiv.style.display = 'block';
            }
        });
    }
});
