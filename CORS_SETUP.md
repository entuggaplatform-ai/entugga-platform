# Firebase Storage CORS Setup Instructions

## Quick Start - 2 Options

### Option 1: Google Cloud Console (Easiest - 2 minutes)

1. Open browser to: https://console.cloud.google.com/storage/browser

2. If prompted, select project **entugga-f42d2**

3. Click on bucket **entugga-f42d2.firebasestorage.app**

4. Click **"Permissions"** tab

5. Look for **"CORS"** link/button (may be under "Edit bucket" or similar)

6. Copy the contents of `storage-cors.json` and paste it

7. Click **Save**

---

### Option 2: Firebase Console (Recommended)

1. Open: https://console.firebase.google.com/project/entugga-f42d2/storage

2. Click the gear icon ⚙️ (bucket settings)

3. Look for CORS configuration option

4. Add the CORS settings from `storage-cors.json`

---

## Contents of storage-cors.json:

```json
[
    {
        "origin": ["*"],
        "method": ["GET", "HEAD", "PUT", "PATCH", "POST", "DELETE"],
        "maxAgeSeconds": 3600,
        "responseHeader": ["Content-Type", "Authorization", "Access-Control-Allow-Origin"]
    }
]
```

---

## Why CORS is Needed

CORS (Cross-Origin Resource Sharing) allows your Firebase Storage bucket to accept requests from your website's domain. Without it, browsers will block file access.

---

## What Was Already Done

✅ Storage rules deployed via Firebase CLI  
✅ Upload code fixed in all components  
✅ Auth checks added to all upload functions  

---

## Next Steps After CORS Setup

1. Test uploads on Accommodation page
2. Test uploads on Itinerary Builder
3. Test uploads on Reservations page
4. Verify images display correctly
