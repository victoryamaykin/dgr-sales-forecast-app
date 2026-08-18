# Store Sales Forecast & DOW Planning Portal

Interactive retail forecasting and day-of-week (DOW) calendar planning application built with React, TypeScript, Tailwind CSS, and ExcelJS.

## Features
- **Store Baseline Model**: Master store network based on FY 2025 actual sales ($139,135,449.81).
- **Proportional Re-allocation**: Dynamic redistribution across stores and monthly calendars.
- **Day-of-Week (DOW) Weight Profiles**: Auto ETS statistical baseline, Databricks ML Actuals, and COO custom weight adjustments.
- **Excel Export**: Multi-tab professional financial models with formulas and summary dashboards.
- **Client-Side SPA**: Zero-backend requirement for static hosting.

---

## 🚀 GitHub Pages Deployment (Automatic)

This repository includes a preconfigured GitHub Actions workflow in `.github/workflows/deploy.yml`.

### How to Deploy:
1. **Push this code to GitHub**:
   ```bash
   git init
   git add .
   git commit -m "Initial commit of Store Planning Portal"
   git branch -M main
   git remote add origin https://github.com/<your-username>/<your-repo-name>.git
   git push -u origin main
   ```
2. **Enable GitHub Pages**:
   - Go to your repository on GitHub.
   - Navigate to **Settings** → **Pages** (under Code and automation).
   - Under **Build and deployment > Source**, select **GitHub Actions**.
3. **Done!** The workflow will automatically build and publish your site at `https://<your-username>.github.io/<your-repo-name>/`.

---

## 💻 Local Development

```bash
# 1. Install dependencies
npm install

# 2. Run local development server
npm run dev

# 3. Build production HTML/JS distribution
npm run build

# 4. Preview the built static production site
npm run preview
```

The compiled static HTML distribution is output directly to the `/dist` directory.
