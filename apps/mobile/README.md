# Kinara Care — Mobile App (Plus & Care)

Parent ke phone ke liye app. **Plus ($79/₹1,799) aur Care ($129/₹3,499)
plan mein included.** Basic ($49/₹999) mein normal phone call chalti hai,
app nahi — taaki bina smartphone wale parent bhi jud sakein.

## Parent home screen (`app/index.tsx`)
- Ek **bada Tovia button** — dabao, Tovia se baat karo, sawal poochho
  ("Kal doctor ke paas kab jana hai?", "Meri dawai kaun si hai?")
- **Reminder list** — tap karne par Tovia bolkar sunati hai (expo-speech stub;
  production mein LiveKit voice agent)
- **Laal emergency button** — dabate hi family ko alert (wiring pending)
- Bada text, koi menu/login jhanjhat nahi — setup Family Admin karta hai

## Family / Admin view (`app/family.tsx`)
Pay karne wala beta/beti hi **Admin** hai: plan choose, parent add/edit,
app on/off, call time — sab admin ke haath mein. Parent kuch manage nahi karta.

## Chalana (local, bina store account)
```bash
cd apps/mobile
npm install
npx expo start        # QR scan karke Expo Go mein kholo
npm run typecheck
```

## Pending (store/production)
- Apple Developer ($99/yr) + Google Play ($25) accounts — Shivam ke naam par
- LiveKit voice session wiring (`lib/tovia.ts` stub ki jagah)
- Push notifications (reminder), emergency alert API
- Auth: admin login + parent device pairing (OTP/QR by admin)
