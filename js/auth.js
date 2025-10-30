// auth.js

document.addEventListener('DOMContentLoaded', () => {
    const form = document.querySelector('form');
    if (!form) return;
  
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const data = new FormData(form);
      const users = getFromStorage('users');
  
      if (window.location.pathname.includes('signup')) {
        const exists = users.find(u => u.email === data.get('email'));
        if (exists) return showToast('Email already registered', 'error');
        users.push({
          name: data.get('name'),
          email: data.get('email'),
          password: data.get('password')
        });
        saveToStorage('users', users);
        showToast('Account created successfully');
        window.location.href = 'login.html';
      } else {
        const user = users.find(u =>
          u.email === data.get('email') && u.password === data.get('password')
        );
        if (!user) return showToast('Invalid email or password', 'error');
        saveToStorage('loggedInUser', user);
        showToast('Welcome back!');
        window.location.href = 'index.html';
      }
    });
  });
  