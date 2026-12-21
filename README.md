# Wishlist wireframe

Unstyled React app. Data lives in your browser (localStorage).

## Setup
Needs Node.js 20 or later.

    npm install
    npm run dev     # open the address it prints
    npm test        # rule tests, no extra libraries

## Structure
    index.html, vite.config.js, package.json
    src/
      main.jsx, App.jsx    entry point and routes
      domain/rules.js      what each person can see
      domain/actions.js    what each person can change
      data/store.js        storage and mock sign-in
      components/          Form, ItemList, Activity, OwnItemActions, SignIn
      pages/               Home, Editor, Friend
    tests/rules.test.js

## Try the friend flow
Each tab has its own session. Sign in and create a list, copy the share link,
then open a NEW tab and paste it. (A duplicated tab keeps the same session.)
A guest session ends when the tab closes.

## Not real yet
- Sign-in is a mock with no passwords, and Google login is simulated.
- Privacy is only enforced in the app code. Anyone can read browser storage.
- Links only work in the same browser.
- Guests do not persist like cookies. No image compression.
- Unlock uses the device date, not a server clock or the owner's time zone.
- Comment editing uses browser prompts.

## Next step
Replace data/store.js with Supabase and enforce the rules in the database.
The store will become asynchronous, so pages will also need loading states.
