# Project Setup & Git Workflow

This document details the environment configuration and Git branching workflow for development.

## Vercel deployment

Use the repository root. Vercel builds the React frontend with `npm run build`, serves `dist`, and routes API requests to `api/index.js`. Keep `VITE_API_URL` unset for same-origin requests.

Set the production variables in Vercel and keep local values in the ignored `backend/.env`. Never commit credentials or uploads. Use [backend/.env.example](backend/.env.example) for variable names.

- Set `MONGODB_URI` to the Atlas connection string including the database name. Set a strong `JWT_SECRET`.
- Set `EMAIL_USER`, `EMAIL_HOST`, `EMAIL_PORT`, and `EMAIL_PASS`. Use a [Gmail App Password](https://myaccount.google.com/apppasswords) for the sending account. Gmail uses the same address for authentication and the From field.
- Set `GEMINI_API_KEY`, `GEMINI_MODEL`, and `GOOGLE_CLIENT_ID`. Add the production origin to the OAuth client's authorized JavaScript origins.
- Redeploy after changing variables. Check `/api/health` for Atlas connectivity and `/api/auth/smtp-status` for SMTP authentication. Test registration and password recovery with an inbox you control.

New Vercel scan and report uploads are stored with their private Atlas records. Files must fit within 4 MiB before and after processing. Local development uses disk storage and a 10 MiB request limit. Existing local originals stay on disk until separately migrated.

## 🌿 Git & Pull Request Workflow

Follow these steps to pull the latest changes, make edits, push to the `setup` branch, and create a pull request:

1. **Pull Latest from Setup**:
   ```bash
   git checkout setup
   git pull origin setup
   ```
   *Note: If the pull does not work properly or fails due to local changes/conflicts, you can hard reset your local state to match the remote and clean any untracked files by running:*
   ```bash
   git reset --hard origin/setup
   git clean -fd
   ```

2. **After Update in Code (For push code to GitHub)**:
   ```bash
   git checkout -b setup
   ```

3. **Stage and Commit Edits**:
   ```bash
   git init
   git add .
   git commit -m "merge"
   ```

4. **Push to the Remote Repository**:
   ```bash
   git push origin setup
   ```

5. **Create a Pull Request**:
   - Go to your repository on GitHub.
   - Click the **Compare & pull request** button for the `setup` branch.
   - Submit the pull request to merge the `setup` branch into `main`.
