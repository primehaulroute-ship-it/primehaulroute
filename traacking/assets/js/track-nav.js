document.querySelectorAll('.logistics-track-nav a').forEach((link) => {
  link.addEventListener('click', () => {
    document.querySelectorAll('.logistics-track-nav a').forEach((item) => item.classList.remove('active'));
    link.classList.add('active');
  });
});
