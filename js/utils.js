// utils.js

function saveToStorage(key, value) {
    localStorage.setItem(key, JSON.stringify(value));
  }
  function getFromStorage(key) {
    return JSON.parse(localStorage.getItem(key)) || [];
  }
  function removeFromStorage(key) {
    localStorage.removeItem(key);
  }
  function qs(selector) {
    return document.querySelector(selector);
  }
  function qsa(selector) {
    return document.querySelectorAll(selector);
  }
  