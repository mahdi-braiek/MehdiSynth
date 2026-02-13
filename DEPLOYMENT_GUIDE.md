# Deployment Guide: Cloudflare Pages (Free)

This application is configured to be deployed on **Cloudflare Pages**, which offers free hosting for both the static frontend and the backend serverless functions (in the `functions` directory).

## Prerequisites

1.  A **GitHub** account (free).
2.  A **Cloudflare** account (free).
3.  **Git** installed on your computer.

## Step 1: Initialize Git and Push to GitHub

1.  **Initialize Git** in your project folder (if not already done):
    ```bash
    git init
    git add .
    git commit -m "Initial commit"
    ```

2.  **Create a new repository** on GitHub:
    *   Go to [github.com/new](https://github.com/new).
    *   Name it `my-app` (or whatever you like).
    *   Make it **Public** or **Private** (Private is fine).
    *   Click **Create repository**.

3.  **Push your code**:
    *   Copy the commands shown on GitHub under "…or push an existing repository from the command line".
    *   They typically look like this (replace `USER` and `REPO`):
        ```bash
        git remote add origin https://github.com/USER/REPO.git
        git branch -M main
        git push -u origin main
        ```

## Step 2: Deploy on Cloudflare Pages

1.  **Log in** to the [Cloudflare Dashboard](https://dash.cloudflare.com/).
2.  Go to **Workers & Pages** in the sidebar.
3.  Click **Create Application** > **Pages** > **Connect to Git**.
4.  Select your **GitHub account** and the **repository** you just created.
5.  **Configure the build**:
    *   **Project Name**: Leave as is or change it.
    *   **Production branch**: `main`.
    *   **Framework preset**: Select **Vite**.
    *   **Build command**: `npm run build` (should be auto-filled).
    *   **Build output directory**: `dist` (should be auto-filled).

## Step 3: Add Environment Variables

**Crucial Step:** Your app needs the API key to work!

1.  In the same deployment screen (or under "Settings" > "Environment variables" later), add your variables.
2.  Add the following variable:
    *   **Variable name**: `GROQ_API_KEY`
    *   **Value**: (Paste your Groq API key from your `.env` file)
3.  You can also add `GROQ_SUMMARY_MODELS` and `GROQ_QUIZ_MODELS` if you customized them, otherwise the defaults will be used.

## Step 4: Finish Deployment

1.  Click **Save and Deploy**.
2.  Wait for the build to complete.
3.  Once done, Cloudflare will give you a unique URL (e.g., `https://my-app.pages.dev`).

Your site is now online and totally free!
