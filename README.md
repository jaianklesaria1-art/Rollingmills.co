# Rolling Mills Taphouse website

Static site: open `index.html` through any web server. Pages: `index.html`, `menu.html`, `book.html`, `journal.html`.

- **Bookings:** `js/book.js` opens WhatsApp with the request filled in. The Rista connection is ready but off (`RISTA_ON`).
- **Rista keys** never go in this repo. They belong in the private settings of the hosting.
- **Journal:** write in `journal/*.md`, then run `python build-journal.py`.
- **Prices and dishes:** `js/menu-data.js`. Beer names, ABV and notes: `js/beer-print.js`.
