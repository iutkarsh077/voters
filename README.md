# Meme Vote

One-page voting site: Next.js + MongoDB, phone-first. One vote per device.

## Customize
- Names, links, image paths: `config.js`
- Photos: `public/images/left.jpg`, `public/images/right.jpg`
- Sounds: `public/audio/left.mp3`, `public/audio/right.mp3`

## Run locally
1. Copy `.env.example` to `.env.local` and fill in `MONGODB_URI`.
2. `npm install`
3. `npm run dev` → http://localhost:3000

## Deploy to Vercel
1. Push this folder to a GitHub repo and import it in Vercel.
2. Vercel → Project → Settings → Environment Variables: add `MONGODB_URI`, `MONGODB_DB`, `VOTE_SALT`.
3. MongoDB Atlas → Network Access: allow `0.0.0.0/0` (Vercel has no fixed IPs).
4. Deploy.

## How "one device, one vote" works
Checked on the server, nothing in localStorage:
- **httpOnly cookie**: page scripts can't read or delete it.
- **Device fingerprint**: hash of screen, GPU, canvas rendering, timezone, language, CPU cores, etc.
  Clearing cookies or site data gives the same fingerprint, so the vote is still blocked.
- MongoDB has **unique indexes** on both, so even two taps at once can't create a second vote.

A vote is refused if either the cookie or the fingerprint has voted before.
To reset all votes, delete the documents in the `votes` collection.
