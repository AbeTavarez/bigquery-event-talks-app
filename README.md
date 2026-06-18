# BigQuery Release Explorer

A modern, responsive Flask web application that fetches, parses, and displays BigQuery release notes. It enables users to browse updates, filter by type (Features, Announcements, Issues, Deprecations), search, and compose/share pre-formatted updates directly to Twitter/X.

## Architecture

- **Backend (Python / Flask)**:
  - Fetches the XML/Atom feed from `https://docs.cloud.google.com/feeds/bigquery-release-notes.xml` using `requests`.
  - Parses the XML feed using `xml.etree.ElementTree`.
  - Exposes `/api/notes` to return parsed feed data.
  - Serves the frontend template at `/`.
- **Frontend (Vanilla HTML/CSS/JS)**:
  - Uses CSS Grid/Flexbox for a responsive three-column dashboard.
  - Formatted with a dark, glassmorphic UI matching modern Cloud design patterns.
  - Parses the HTML content of entries dynamically to split individual release notes by heading tags (`<h3>`).
  - Automatically calculates tweet character count based on Twitter/X guidelines (counting URLs as 23 characters).

## Setup & Running

The application is configured to run inside a virtual environment (`.venv`).

1. **Activate Environment & Run**:
   ```bash
   # Windows PowerShell
   .venv\Scripts\activate
   python app.py
   ```

2. **Access Web App**:
   Open your browser and navigate to:
   [http://127.0.0.1:5000](http://127.0.0.1:5000)

## Features

- **Live Reload & Spinner**: Click "Refresh" to fetch the latest feed live.
- **Categorization**: Automated badges and filtering for:
  - `Feature`
  - `Announcement`
  - `Issue`
  - `Deprecation`
- **Interactive Tweet Sharing**: Select any card to populate the Twitter Composer panel. Links and hashtags (`#BigQuery #GCP`) are appended automatically, and character length is validated (warning you if it exceeds 280 characters).
