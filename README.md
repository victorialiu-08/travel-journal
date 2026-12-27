# Travel Journal

A hand-drawn travel journal for the phone. Each trip is a book with one page per day, and pages turn with a swipe.

It is a plain web page with no server. Trips, words and photos are stored only in the browser of the phone that wrote them, and nothing is sent anywhere. This repository holds only the empty app.

- `index.html`, `app.js`, `store.js`, `data.js`, `style.css`: the app
- `art/`: original drawings; the sources for the country stickers are in `dev/stickers/`
- `fonts/`: Yusei Magic, Zen Maru Gothic and Klee One, under the SIL Open Font License (see `fonts/LICENSES.md`)
- After any change run `python3 dev/build.py`, which writes `sw.js`
