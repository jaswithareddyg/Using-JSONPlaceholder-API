# 🐙 GitHub Repository Explorer

A modern, feature-rich web app for searching and exploring GitHub repositories using the **GitHub Search API**.  
Built with **vanilla HTML, CSS, and JavaScript**, focused on performance, usability, and a clean GitHub-inspired UI.

---

## ✨ Features

- 🔍 **Advanced Repository Search**
  - Search millions of public GitHub repositories
  - Supports keywords, topics, and GitHub search operators

- ⚡ **Quick Actions**
  - 🔥 Trending repositories
  - ⭐ Random *Awesome* lists
  - One-click searches for React, Vue, ML, Node.js, and more

- 🎛 **Powerful Filters**
  - Sort by ⭐ Stars, 🍴 Forks, 🕐 Last Updated, or Best Match
  - Filter by creation date (today, week, month, year)
  - Control results per page (10–100)

- 🧭 **View Modes**
  - 📄 Card View (default)
  - ☰ Compact List View

- 📊 **Repository Insights**
  - Stars, forks, issues, watchers
  - Primary language with GitHub-style colors
  - Language breakdown bar (top repositories)
  - Topics, license, last updated time

- 🕐 **Search History**
  - Stores recent searches in `localStorage`
  - One-click re-run or remove past searches

- 💡 **Related Topic Suggestions**
  - Smart topic hints based on popular ecosystems

- 💾 **Export Results**
  - Export search results as **JSON** or **CSV**

- 📈 **Performance Monitoring**
  - API call counter
  - Load time and render time tracking
  - Repositories loaded count


## 🧱 Tech Stack

- **HTML5**
- **CSS3** (custom properties, animations, responsive layout)
- **Vanilla JavaScript (ES6+)**
- **GitHub REST API v3**

## 📁 Project Structure
    ├── index.html
    ├── LICENSE
    ├── README.md
    ├── script.js
    └── style.css

## 🔑 GitHub API Notes

 - Uses unauthenticated requests

 - GitHub rate limit: 60 requests/hour

 - Language breakdown is fetched only for the top 10 repositories per search to avoid rate limits

    ⚠️ If you hit a 403 error, wait a minute or add authentication.

