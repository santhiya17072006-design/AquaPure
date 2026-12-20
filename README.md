# AquaPure Starter Project

This is a fresh starter scaffold for the Califnco Round 1 assignment.

## Included
- Expo / React Native Android starter app (`App.js`)
- 50+ sample product catalog (`src/products.js`)
- Demo customer/dealer mode, cart, demo checkout, order history and service request UI
- Firebase Firestore order-save integration placeholder (`src/firebase.js`)
- Admin dashboard starter (`admin/index.html`) that listens to Firestore orders after Firebase config is supplied
- n8n daily Instagram workflow template (`automation/n8n-workflow.json`)

## Important status
This is a starter implementation, NOT a completed or verified submission. Demo checkout is not Razorpay. Dealer switching is a demo and is not secure role-based access. Firebase credentials, authentication, security rules, FCM, payments, maps, email/SMS, AI image generation and real Instagram publishing still require setup and testing.

## Run mobile app (on a computer)
1. Install Node.js LTS and VS Code.
2. Extract this ZIP.
3. In this folder run `npm install`.
4. Run `npx expo start`.
5. Scan QR using Expo Go (check Expo SDK compatibility) or run an Android emulator.

## Firebase setup
1. Create a Firebase project and keep it on Spark free plan.
2. Add a Web App and copy its config into `src/firebase.js`.
3. Enable Firestore Database.
4. Create `orders` collection by placing a test order.
5. Configure Authentication and secure Firestore rules before any real use.
6. Paste the same Firebase config JSON in the Admin page and open it via a local/static web server.

## Product data
Products use generated placeholder artwork with matching product/category text. Replace with licensed, product-accurate images before final submission.

## n8n workflow
Import `automation/n8n-workflow.json` into n8n. Configure Google Sheets credentials, Meta Instagram Graph API credentials, Instagram Business/Creator account and public image URLs. The workflow is a template and will not publish until configured and tested. The sample caption step is templated text; connect a Gemini/Groq API node and an image-generation/hosting step to meet the full AI-generated image + caption requirement.

## Before submission
- Implement real customer/dealer authentication and admin authorization.
- Add dealer approval flow and role-based Firestore rules.
- Add FCM push notifications, Razorpay test checkout, maps/address picker, EmailJS/SMS, service desk.
- Deploy admin dashboard to Vercel.
- Test end-to-end mobile -> Firestore -> admin live sync.
- Record the required live screen recording (max 3 minutes).
