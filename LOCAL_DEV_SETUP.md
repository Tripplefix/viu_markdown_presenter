# Local Development with Production PDF Export

## How It Works

When developing locally, the PDF export feature will use your **deployed Netlify function** instead of running Chromium locally. This avoids the need to install system dependencies.

## Setup Steps

### 1. Deploy to Netlify First

Follow the deployment instructions in the main README to deploy your site to Netlify.

### 2. Update Local Environment

After deployment, update your `.env.local` file with your Netlify site URL:

```bash
NEXT_PUBLIC_SITE_URL=https://your-actual-site.netlify.app
```

Replace `your-actual-site` with your actual Netlify site name.

### 3. Run Local Development

```bash
npm run dev:next
```

**Note:** Use `npm run dev:next` for local development (not `npm run dev`), which runs just Next.js without Netlify Functions.

### 4. Test Export

- Open http://localhost:3000
- Click "→ as PDF" or "→ as HTML"
- The request will be sent to your production Netlify function
- File will download automatically

## How It Works Technically

```
Local Browser
    ↓
Local Next.js (localhost:3000)
    ↓
API Route (/api/export)
    ↓
Production Netlify Function (https://your-site.netlify.app/.netlify/functions/export-pdf)
    ↓
Puppeteer generates PDF
    ↓
Returns to local browser
    ↓
File downloads
```

## Benefits

✅ **No local dependencies** - No need to install Chromium or system libraries  
✅ **Faster setup** - Just deploy and add one environment variable  
✅ **Same code** - Production and development use the same function  
✅ **Easy testing** - Test the actual production function locally  

## Troubleshooting

### PDF Export Not Working

1. **Check your site URL**: Verify `NEXT_PUBLIC_SITE_URL` in `.env.local` is correct
2. **Check deployment**: Make sure your Netlify site is deployed and accessible
3. **Check function logs**: Go to Netlify Dashboard → Functions → export-pdf to see errors
4. **Check CORS**: The function should work since it's the same origin (your deployed site)

### Environment Variable Not Loading

Restart your development server after changing `.env.local`:

```bash
# Stop the server (Ctrl+C)
npm run dev:next
```

## Alternative: Run Netlify Functions Locally

If you prefer to test locally without calling production:

1. Install system dependencies (Ubuntu/Debian):
   ```bash
   sudo apt-get install -y libnss3 libnspr4 libatk1.0-0 libatk-bridge2.0-0 \
     libcups2 libdrm2 libxkbcommon0 libxcomposite1 libxdamage1 libxfixes3 \
     libxrandr2 libgbm1 libasound2
   ```

2. Run with Netlify Dev:
   ```bash
   npm run dev  # Uses netlify dev
   ```

3. Access at http://localhost:8888
