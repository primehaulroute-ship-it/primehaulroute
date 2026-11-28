document.addEventListener('DOMContentLoaded', () => {
  const cards = Array.from(document.querySelectorAll('.service-card'));

  cards.forEach((card) => {
    const detail = card.querySelector('.service-detail');
    const readMore = card.querySelector('.service-card-more');
    const heading = card.querySelector('.service-number');
    const serviceTitle = heading?.textContent.trim().replace(/^\d+\s*\/\s*/, '') || 'Service';
    if (!detail || !readMore) return;

    const updateToggle = () => {
      const wasExpanded = card.classList.contains('is-expanded');
      card.classList.remove('is-expanded');
      const truncated = detail.scrollHeight > detail.clientHeight + 1;
      if (wasExpanded) card.classList.remove('is-expanded');
      readMore.hidden = !truncated;
      readMore.textContent = 'Read more';
    };

    readMore.addEventListener('click', (event) => {
      event.stopPropagation();
      window.DeliveryApp?.openContentModal({
        modalLabel: serviceTitle,
        title: 'Service',
        content: detail.textContent.trim()
      });
    });

    card.addEventListener('click', (event) => {
      if (event.target.closest('.service-card-more') || readMore.hidden) return;
      window.DeliveryApp?.openContentModal({
        modalLabel: serviceTitle,
        title: 'Service',
        content: detail.textContent.trim()
      });
    });

    updateToggle();
    window.addEventListener('resize', updateToggle);
  });
});
