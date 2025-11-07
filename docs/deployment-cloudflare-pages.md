# Deploying to Cloudflare Pages

Cloudflare Pages is a blazing-fast JAMstack platform with unlimited bandwidth on the free tier, global CDN, and built-in DDoS protection. Perfect for landing pages!

## Prerequisites

- A Cloudflare account (free) - Sign up at [cloudflare.com](https://www.cloudflare.com)
- Your code in a Git repository (GitHub or GitLab)

## Cost

**FREE tier includes:**
- **Unlimited bandwidth** 🎉
- Unlimited sites
- Unlimited requests
- 500 builds/month
- 1 build at a time
- Automatic SSL
- Custom domain support

**This is one of the most generous free tiers available!**

## Method 1: Deploy from Git Repository (Recommended)

Automatic deployments with CI/CD.

### Step 1: Access Cloudflare Pages

1. Log in to [Cloudflare Dashboard](https://dash.cloudflare.com)
2. Click **"Workers & Pages"** in the left sidebar
3. Click **"Create application"**
4. Select **"Pages"** tab
5. Click **"Connect to Git"**

### Step 2: Connect Your Repository

1. Choose your Git provider:
   - GitHub
   - GitLab

2. Click **"Connect GitHub"** (or GitLab)
3. Authorize Cloudflare Pages
4. Select your repository
5. Click **"Begin setup"**

### Step 3: Configure Build Settings

Fill in the build configuration:

```
Project name: my-landing-page (or your choice)
Production branch: main
Build command: npm run build
Build output directory: dist
```

**Framework preset**: None (select "None" from dropdown)

**Environment variables** (optional): Add if needed

### Step 4: Deploy

1. Click **"Save and Deploy"**
2. Cloudflare Pages will:
   - Clone your repository
   - Install dependencies
   - Run build command
   - Deploy to global network
3. First build takes 2-4 minutes

You'll get a URL like: `https://my-landing-page.pages.dev`

### Step 5: Automatic Deployments

Every push to your production branch automatically triggers deployment!

## Method 2: Direct Upload

Deploy without Git repository.

### Step 1: Build Locally

```bash
npm run build
```

### Step 2: Upload via Dashboard

1. Go to **"Workers & Pages"** → **"Create application"**
2. Select **"Pages"** tab
3. Click **"Upload assets"**
4. Enter project name
5. Drag and drop your `dist` folder (or click to browse)
6. Click **"Deploy site"**

Your site is live in 30 seconds!

**Note**: Direct uploads don't support automatic deployments. You'll need to manually upload each time.

## Method 3: Wrangler CLI

For developers who prefer command line.

### Step 1: Install Wrangler

```bash
npm install -g wrangler
```

### Step 2: Login to Cloudflare

```bash
wrangler login
```

This opens a browser window to authenticate.

### Step 3: Initialize Pages Project

```bash
wrangler pages project create my-landing-page
```

Choose:
- Production branch: `main`

### Step 4: Deploy

After building your project:

```bash
npm run build
wrangler pages publish dist --project-name=my-landing-page
```

Your site is deployed!

### Step 5: Set Up Automatic Deployments

Create a `wrangler.toml` file:

```toml
name = "my-landing-page"
pages_build_output_dir = "dist"

[env.production]
name = "my-landing-page"
route = "https://my-landing-page.pages.dev"
```

Then deploy with:
```bash
wrangler pages publish
```

## Adding a Custom Domain

### Step 1: Add Domain in Cloudflare Pages

1. Go to your Pages project
2. Click **"Custom domains"** tab
3. Click **"Set up a custom domain"**
4. Enter your domain (e.g., `yourdomain.com` or `landing.yourdomain.com`)

### Step 2: Configure DNS

**Option A: Domain Already on Cloudflare (Easiest)**

1. If your domain uses Cloudflare DNS, click **"Activate domain"**
2. Cloudflare automatically creates the DNS record
3. Done! Your domain is live with SSL in seconds

**Option B: External DNS**

Add a CNAME record at your DNS provider:

For subdomain (landing.yourdomain.com):
```
Type: CNAME
Name: landing
Value: my-landing-page.pages.dev
```

For apex domain (yourdomain.com):
```
Type: CNAME
Name: @
Value: my-landing-page.pages.dev
```

**Note**: Some DNS providers don't support CNAME for apex domains. Consider migrating your domain to Cloudflare DNS for best results.

### Step 3: SSL Certificate

- SSL certificate is automatically provisioned
- Usually active within 5-10 minutes
- Cloudflare provides Universal SSL for free

## Preview Deployments

Cloudflare automatically creates preview deployments:

### Branch Previews
- Every branch gets its own URL
- `https://branch-name.my-landing-page.pages.dev`

### Pull Request Previews
- Every PR gets a unique preview URL
- Cloudflare bot comments on GitHub PR with link
- Perfect for reviewing changes

### Production vs Preview
- **Production**: Deployments from your main branch
- **Preview**: All other branches and PRs

## Build Configuration

### Custom Build Settings

Create a `_headers` file in your `dist` folder for custom headers:

```
/*
  X-Frame-Options: DENY
  X-Content-Type-Options: nosniff
  Referrer-Policy: strict-origin-when-cross-origin
  Cache-Control: public, max-age=31536000, immutable
```

### Redirects and Rewrites

Create a `_redirects` file in your `dist` folder:

```
# SPA fallback
/*  /index.html  200

# Redirect examples
/old-page  /new-page  301
/blog/*    https://blog.yourdomain.com/:splat  301
```

This handles SPA routing and custom redirects.

### Environment Variables

Add build-time environment variables:

1. Go to **"Settings"** → **"Environment variables"**
2. Click **"Add variable"**
3. Select environment (Production, Preview, or both)
4. Enter key and value
5. Click **"Save"**

Variables are available as `process.env.VARIABLE_NAME`

## Functions (Bonus Feature)

Cloudflare Pages supports serverless functions!

Create a `functions` folder in your project:

```
functions/
  api/
    hello.js
```

Example function (`functions/api/hello.js`):
```javascript
export async function onRequest(context) {
  return new Response("Hello from Cloudflare Pages!");
}
```

Access at: `https://yourdomain.com/api/hello`

**Free tier includes:**
- 100,000 requests/day
- 10ms CPU time/invocation

Perfect for contact forms, APIs, etc.!

## Access Control

Password-protect preview deployments:

1. Go to **"Settings"** → **"Preview deployments"**
2. Enable **"Enable access policy"**
3. Choose authentication method:
   - Cloudflare Access
   - Service token
4. Configure access rules

Great for protecting staging environments!

## Build Cache

Cloudflare automatically caches:
- `node_modules`
- npm cache
- Build outputs

This makes subsequent builds much faster!

### Clear Build Cache

If you need to clear the cache:

1. Go to **"Settings"** → **"Builds & deployments"**
2. Click **"Clear build cache"**
3. Next build will be from scratch

## Rollback Deployments

Made a mistake? Easy rollback:

1. Go to **"Deployments"** tab
2. Find the previous working deployment
3. Click **"Rollback to this deployment"**
4. Confirm rollback

Previous version is live instantly!

## Analytics (Built-in!)

Cloudflare provides Web Analytics for **FREE**:

### Enable Web Analytics

1. Go to your Pages project
2. Click **"Analytics"** tab
3. View metrics:
   - Page views
   - Unique visitors
   - Top pages
   - Top referrers
   - Countries
   - Browsers

**Privacy-friendly**: No cookies, GDPR compliant!

## Performance Features

Cloudflare automatically provides:
- **Global CDN**: 275+ cities worldwide
- **DDoS Protection**: Always-on security
- **Brotli Compression**: Smaller files
- **HTTP/3 & QUIC**: Latest protocols
- **Smart routing**: Optimal path to origin
- **Automatic minification**: HTML, CSS, JS

### Additional Optimizations

Enable in Cloudflare Dashboard:

1. Go to **"Speed"** → **"Optimization"**
2. Enable:
   - Auto Minify (HTML, CSS, JS)
   - Brotli compression
   - Early Hints
   - HTTP/3 (QUIC)

## Web3 Integration (Optional)

Deploy to IPFS with Cloudflare:

1. Enable IPFS gateway
2. Your site is accessible via IPFS
3. Decentralized hosting with Cloudflare speed

Perfect for Web3 projects!

## Monitoring

### Build Logs

1. Click on any deployment
2. View detailed build logs
3. Debug build failures
4. See deployment timeline

### Metrics

View in **"Analytics"** tab:
- Requests
- Bandwidth
- Status codes
- Response times

### Alerts

Set up email notifications:
1. Go to **"Settings"** → **"Notifications"**
2. Enable deployment notifications
3. Get alerts for:
   - Build failures
   - Successful deployments

## Integration with Cloudflare Services

### Cloudflare Workers

Combine Pages with Workers for advanced logic:
- Edge computing
- A/B testing
- Geolocation redirects

### Cloudflare Images

Optimize and serve images:
1. Upload images to Cloudflare Images
2. Get optimized, responsive images
3. Automatic format selection (WebP, AVIF)

### Cloudflare R2

Store large files with R2:
- S3-compatible storage
- No egress fees
- Serve via Pages

## Troubleshooting

### Build Fails

1. Check build logs in deployment details
2. Verify build command works locally
3. Check Node.js version compatibility
4. Add `NODE_VERSION` environment variable if needed:
   ```
   Key: NODE_VERSION
   Value: 22
   ```

### 404 on Routes (SPA)

Add `_redirects` file to your `src` folder:
```
/*  /index.html  200
```

Ensure it's copied to `dist` during build.

### Custom Domain Not Working

- Check DNS records: `dig yourdomain.com`
- Wait 24-48 hours for DNS propagation
- Verify domain in Pages dashboard
- Try removing and re-adding domain

### Slow Builds

- Remove unnecessary dependencies
- Enable build cache
- Optimize build scripts
- Consider upgrading to paid plan for faster builds

## CLI Commands Cheat Sheet

```bash
# Login
wrangler login

# Create new Pages project
wrangler pages project create <name>

# Deploy
wrangler pages publish <directory>

# List projects
wrangler pages project list

# View deployment
wrangler pages deployment list

# Tail logs
wrangler pages deployment tail

# Delete project
wrangler pages project delete <name>
```

## GitHub Actions Integration

Automate deployments with GitHub Actions:

Create `.github/workflows/deploy.yml`:

```yaml
name: Deploy to Cloudflare Pages

on:
  push:
    branches:
      - main

jobs:
  deploy:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4

      - name: Setup Node.js
        uses: actions/setup-node@v4
        with:
          node-version: '22'

      - name: Install dependencies
        run: npm ci

      - name: Build
        run: npm run build

      - name: Deploy to Cloudflare Pages
        uses: cloudflare/pages-action@v1
        with:
          apiToken: ${{ secrets.CLOUDFLARE_API_TOKEN }}
          accountId: ${{ secrets.CLOUDFLARE_ACCOUNT_ID }}
          projectName: my-landing-page
          directory: dist
```

Add secrets in GitHub repository settings.

## Comparison: When to Choose Cloudflare Pages

**Choose Cloudflare Pages if you:**
- Want **unlimited bandwidth** (huge advantage!)
- Need DDoS protection
- Want best-in-class CDN performance
- Already use Cloudflare for DNS
- Need serverless functions
- Want privacy-friendly analytics

**Choose alternatives if:**
- You need more build minutes (Vercel: 6,000/month)
- You want parallel builds (paid plans)
- You need advanced team features

## Next Steps

- Set up custom domain on Cloudflare DNS
- Enable Web Analytics
- Add `_redirects` file for SPA routing
- Set up preview deployment access control
- Explore Cloudflare Functions for dynamic features

## Cost Summary

**Free tier (forever!):**
- **Bandwidth**: Unlimited 🎉
- **Build minutes**: 500/month
- **Sites**: Unlimited
- **Functions**: 100,000 requests/day
- **SSL**: Free
- **Cost**: $0/month

**Paid tier ($20/month):**
- 5,000 builds/month
- 5 concurrent builds
- Advanced preview controls

**Perfect for landing pages!** The free tier is incredibly generous.

**Deployment Time**: 2-4 minutes per deployment
**Difficulty**: Easy 🟢
**Performance**: Excellent (Cloudflare CDN) ⭐⭐⭐⭐⭐
**Best for**: High-traffic sites needing unlimited bandwidth
