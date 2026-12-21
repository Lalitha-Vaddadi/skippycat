# SkippyCat Attendance App

## Features
- **Email + Password + Roll Number Auth**: Students sign in or register with their email, password, and roll number (e.g. `BL.XX.U4...`) and complete profile setup before accessing the dashboard.
- **Upload Timetable & Academic Calendar**: Upload PDF, screenshot, `.ics`, `.csv`, or `.json` files to automatically update courses, weekly schedule, academic year, semester, dates, and the splash screen.
- **Ask SkippyCat**: Conversational attendance assistant powered by `gemini-3.5-flash-lite` via `/api/chat`.

## Local Development

```powershell
npm install
npm run dev
```

To test `/api/chat` and `/api/parse-schedule` locally:

```powershell
npx vercel dev
```

## Deploying to Vercel

1. Set `GEMINI_API_KEY` in Vercel Project Settings -> **Environment Variables** (used by `api/chat.js` and `api/parse-schedule.js` with `gemini-3.5-flash-lite`).
2. *(Optional)* For cross-device accounts & Firestore cloud sync, enable **Email/Password** in Firebase Authentication, create Firestore rules allowing `users/{userId}` for `request.auth.uid == userId`, and add `VITE_FIREBASE_API_KEY`, `VITE_FIREBASE_AUTH_DOMAIN`, `VITE_FIREBASE_PROJECT_ID`, and `VITE_FIREBASE_APP_ID` in Vercel Environment Variables.
3. Deploy:
   ```powershell
   npx vercel --prod
   ```
