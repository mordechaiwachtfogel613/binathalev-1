# 🚨 Railway Client Deployment - Environment Variables

## ⚠️ CRITICAL: Build-Time Variables Required

The client build **WILL FAIL** without these environment variables set in Railway.

These are **BUILD ARGUMENTS** - they must be set BEFORE deployment starts.

---

## 📋 Required Variables

### In Railway Dashboard → Service Variables:

```bash
# REQUIRED - API Server URL (no trailing slash!)
VITE_API_URL=https://binathalev-production.up.railway.app

# OPTIONAL - Cognito (if using authentication)
VITE_COGNITO_USER_POOL_ID=us-east-1_xxxxxxx
VITE_COGNITO_CLIENT_ID=your-client-id
VITE_COGNITO_REGION=us-east-1
VITE_COGNITO_DOMAIN=your-domain.auth.us-east-1.amazoncognito.com

# OPTIONAL - Development & dev-only checkout shortcut
VITE_MOCK_VIDEO_UPLOAD=false
# MUST be 'false' (or unset) in production. Enables the
# "skip iframe → mark order paid" button on the Checkout page.
VITE_ALLOW_DEV_TOOLS=false
```

> Payment credentials (`NEDARIM_MOSAD_ID`, `NEDARIM_API_VALID`,
> `NEDARIM_API_PASSWORD`, `NEDARIM_WEBHOOK_ALLOWED_IPS`) are configured on the
> **server** service, not the client. The client only needs the API URL.

---

## 🔍 Verification

During build, you should see this in the logs:

```
=== Environment Variables Check ===
VITE_API_URL: https://binathalev-production.up.railway.app
✅ All required environment variables are set
```

If you see:
```
❌ ERROR: VITE_API_URL is not set!
```

**Then the build will fail!** Go back and set the variable properly.

---

## 🚨 Common Mistakes

### ❌ WRONG: Setting variables AFTER deployment
Variables must exist BEFORE you deploy/redeploy.

### ❌ WRONG: URL with trailing slash
```bash
VITE_API_URL=https://binathalev-production.up.railway.app/  # ❌ NO!
```

### ✅ CORRECT:
```bash
VITE_API_URL=https://binathalev-production.up.railway.app   # ✅ YES!
```

### ❌ WRONG: Including /api/v1 in URL
```bash
VITE_API_URL=https://binathalev-production.up.railway.app/api/v1  # ❌ NO!
```
The client code adds `/api/v1` automatically.

---

## 🔄 After Changing Variables

1. Variables are baked into the build
2. **You MUST trigger a new build** for changes to take effect
3. Go to: Settings → Redeploy

---

## 🐛 Debugging

### Build fails with "VITE_API_URL is not set"
- Check Railway Dashboard → Variables
- Make sure it's set as a **Service Variable** (not secret/config)
- Try manual redeploy

### Build succeeds but client calls itself instead of server
This means the variable was **NOT** set during build.
- Delete the service and recreate it
- OR: Try setting variable and doing **hard redeploy**

### How to verify in production:
Open browser console on your deployed site:
```javascript
// This won't work because VITE vars are build-time only
// But you can check the compiled code
```

Check Network tab - API calls should go to:
`https://binathalev-production.up.railway.app/api/v1/...`

NOT:
`https://gallant-warmth-production.up.railway.app/api/v1/...`

---

## ✅ Checklist

Before deploying:
- [ ] VITE_API_URL is set in Railway Variables
- [ ] Value has NO trailing slash
- [ ] Value has NO /api/v1 suffix
- [ ] Variables are saved
- [ ] Triggered a new deployment

