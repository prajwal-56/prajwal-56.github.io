document.addEventListener('DOMContentLoaded', function () {

  var footer = document.querySelector('footer');

  if (footer) {

    footer.innerHTML =
      '<div class="footer-links">' +
      '<a href="https://github.com/prajwal-56" target="_blank" rel="noopener">github</a>' +
      '<a href="https://www.linkedin.com/in/prajwal-praveen/" target="_blank" rel="noopener">linkedin</a>' +
      '<a href="https://www.instagram.com/prajwalp.__" target="_blank" rel="noopener">instagram</a>' +
      '<a href="https://x.com/prajwal_p1" target="_blank" rel="noopener">x</a>' +
      '</div>';

  }

  if (!document.querySelector('script[src="diagrams.js"]')) {
    var s = document.createElement('script');
    s.src = 'diagrams.js';
    document.body.appendChild(s);
  }

});
