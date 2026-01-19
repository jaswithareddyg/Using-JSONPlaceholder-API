let apiCallCount = 0;
let currentQuery = "";
let currentResults = [];
let currentView = "card";
let searchHistory = JSON.parse(localStorage.getItem("searchHistory") || "[]");

// Language colors (GitHub style)
const languageColors = {
  JavaScript: "#f1e05a",
  TypeScript: "#3178c6",
  Python: "#3572A5",
  Java: "#b07219",
  Go: "#00ADD8",
  Rust: "#dea584",
  "C++": "#f34b7d",
  Ruby: "#701516",
  PHP: "#4F5D95",
  Swift: "#F05138",
  Kotlin: "#A97BFF",
  "C#": "#178600",
  Shell: "#89e051",
  C: "#555555",
  HTML: "#e34c26",
  CSS: "#563d7c",
};

// Topic suggestions map
const topicSuggestions = {
  react: ["hooks", "nextjs", "redux", "react-native", "typescript"],
  vue: ["vuex", "nuxt", "vue3", "composition-api", "vite"],
  angular: ["typescript", "rxjs", "ngrx", "angular-material"],
  python: ["django", "flask", "fastapi", "machine-learning", "data-science"],
  javascript: ["nodejs", "typescript", "webpack", "babel", "eslint"],
  "machine-learning": [
    "tensorflow",
    "pytorch",
    "keras",
    "deep-learning",
    "neural-network",
  ],
  nodejs: ["express", "nestjs", "typescript", "mongodb", "graphql"],
  typescript: ["javascript", "nodejs", "react", "angular", "vue"],
  docker: ["kubernetes", "containers", "devops", "microservices"],
  kubernetes: ["docker", "devops", "cloud", "helm", "monitoring"],
};

// Initialize
renderSearchHistory();

async function searchRepos() {
  const query = document.getElementById("searchInput").value.trim();
  if (!query) return;

  currentQuery = query;
  addToSearchHistory(query);
  showRelatedTopics(query);

  const sortBy = document.getElementById("sortBy").value;
  const perPage = document.getElementById("perPage").value;
  const dateRange = document.getElementById("dateRange").value;

  const btn = document.getElementById("searchBtn");
  const btnText = document.getElementById("searchBtnText");
  btn.disabled = true;
  btnText.textContent = "🔄 Searching...";

  document.getElementById("reposGrid").innerHTML = `
                <div class="loading">
                    <div class="spinner"></div>
                    <div>Searching GitHub for "${query}"...</div>
                </div>
            `;

  const startTime = performance.now();

  try {
    let searchQuery = query;

    // Add date range filter
    if (dateRange) {
      const dates = {
        day: new Date(Date.now() - 86400000),
        week: new Date(Date.now() - 604800000),
        month: new Date(Date.now() - 2592000000),
        year: new Date(Date.now() - 31536000000),
      };
      const date = dates[dateRange];
      searchQuery += `+created:>${date.toISOString().split("T")[0]}`;
    }

    let url = `https://api.github.com/search/repositories?q=${encodeURIComponent(searchQuery)}`;
    if (sortBy) url += `&sort=${sortBy}`;
    url += `&per_page=${perPage}`;

    const response = await fetch(url);

    if (!response.ok) {
      throw new Error(`GitHub API error: ${response.status}`);
    }

    const data = await response.json();
    apiCallCount++;

    const endTime = performance.now();
    document.getElementById("loadTime").textContent =
      `${(endTime - startTime).toFixed(0)}ms`;
    document.getElementById("totalResults").textContent =
      data.total_count.toLocaleString();
    document.getElementById("showingCount").textContent = data.items.length;
    document.getElementById("apiCalls").textContent = apiCallCount;
    document.getElementById("statsBar").style.display = "flex";

    currentResults = data.items;

    // Fetch language data for each repo
    await enrichReposWithLanguages(data.items);

    renderRepos(data.items);
  } catch (error) {
    document.getElementById("reposGrid").innerHTML = `
                    <div class="error-state">
                        <h3>⚠️ Error</h3>
                        <p>${error.message}</p>
                        <p style="margin-top: 1rem; font-size: 0.875rem; color: var(--text-secondary);">
                            ${error.message.includes("403") ? "Rate limit reached. Try again in a minute." : "Please try again."}
                        </p>
                    </div>
                `;
  }

  btn.disabled = false;
  btnText.textContent = "🔍 Search";
}

async function enrichReposWithLanguages(repos) {
  // Fetch language data for top 10 repos (to avoid rate limits)
  const promises = repos.slice(0, 10).map(async (repo) => {
    try {
      const response = await fetch(repo.languages_url);
      if (response.ok) {
        repo.languages = await response.json();
      }
    } catch (e) {
      // Silently fail for language data
    }
  });
  await Promise.all(promises);
}

function renderRepos(repos) {
  const startTime = performance.now();
  const grid = document.getElementById("reposGrid");
  grid.className = `repos-grid ${currentView}-view`;

  if (repos.length === 0) {
    grid.innerHTML = `
                    <div class="empty-state">
                        <div class="empty-icon">😕</div>
                        <h2>No repositories found</h2>
                        <p style="color: var(--text-secondary); margin-top: 0.5rem;">
                            Try a different search term or adjust your filters
                        </p>
                    </div>
                `;
    return;
  }

  grid.innerHTML = repos
    .map((repo) => {
      const languageColor = languageColors[repo.language] || "#858585";
      const topics = (repo.topics || []).slice(0, 5);
      const updatedDate = new Date(repo.updated_at);
      const timeAgo = getTimeAgo(updatedDate);

      const languageBreakdown = renderLanguageBreakdown(repo.languages);

      return `
                    <div class="repo-card ${currentView === "list" ? "list-mode" : ""}">
                        <div class="repo-header">
                            <div class="repo-title">
                                <img src="${repo.owner.avatar_url}" alt="${repo.owner.login}" class="owner-avatar">
                                <div>
                                    <a href="${repo.html_url}" target="_blank" class="repo-name">
                                        ${repo.name}
                                    </a>
                                    <span class="owner-name">by ${repo.owner.login}</span>
                                </div>
                            </div>
                        </div>

                        ${repo.description ? `<div class="repo-description">${repo.description}</div>` : ""}

                        <div class="repo-stats">
                            <div class="stat-item">
                                <span class="stat-icon">⭐</span>
                                <span class="stat-number">${repo.stargazers_count.toLocaleString()}</span>
                            </div>
                            <div class="stat-item">
                                <span class="stat-icon">🍴</span>
                                <span class="stat-number">${repo.forks_count.toLocaleString()}</span>
                            </div>
                            ${
                              repo.open_issues_count > 0
                                ? `
                                <div class="stat-item">
                                    <span class="stat-icon">🐛</span>
                                    <span class="stat-number">${repo.open_issues_count.toLocaleString()}</span>
                                </div>
                            `
                                : ""
                            }
                            ${
                              repo.watchers_count > 0
                                ? `
                                <div class="stat-item">
                                    <span class="stat-icon">👁️</span>
                                    <span class="stat-number">${repo.watchers_count.toLocaleString()}</span>
                                </div>
                            `
                                : ""
                            }
                        </div>

                        ${
                          topics.length > 0
                            ? `
                            <div class="repo-topics">
                                ${topics.map((topic) => `<span class="topic-tag">${topic}</span>`).join("")}
                            </div>
                        `
                            : ""
                        }

                        ${languageBreakdown}

                        <div class="repo-meta">
                            ${
                              repo.language
                                ? `
                                <div class="language">
                                    <span class="language-dot" style="background-color: ${languageColor};"></span>
                                    <span>${repo.language}</span>
                                </div>
                            `
                                : ""
                            }
                            ${
                              repo.license
                                ? `
                                <div class="license-badge">${repo.license.spdx_id}</div>
                            `
                                : ""
                            }
                            <div class="updated">Updated ${timeAgo}</div>
                        </div>
                    </div>
                `;
    })
    .join("");

  const endTime = performance.now();
  document.getElementById("renderTime").textContent =
    `${(endTime - startTime).toFixed(2)}ms`;
  document.getElementById("reposLoaded").textContent = repos.length;
}

function renderLanguageBreakdown(languages) {
  if (!languages || Object.keys(languages).length === 0) {
    return "";
  }

  const total = Object.values(languages).reduce((a, b) => a + b, 0);
  const topLanguages = Object.entries(languages)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5);

  const segments = topLanguages
    .map(([lang, bytes]) => {
      const percentage = ((bytes / total) * 100).toFixed(1);
      const color = languageColors[lang] || "#858585";
      return `<div class="language-segment" style="width: ${percentage}%; background-color: ${color};" title="${lang}: ${percentage}%"></div>`;
    })
    .join("");

  const items = topLanguages
    .map(([lang, bytes]) => {
      const percentage = ((bytes / total) * 100).toFixed(1);
      const color = languageColors[lang] || "#858585";
      return `
                    <div class="language-item">
                        <span class="language-dot" style="background-color: ${color};"></span>
                        <span>${lang} ${percentage}%</span>
                    </div>
                `;
    })
    .join("");

  return `
                <div class="language-breakdown">
                    <div class="language-bar">${segments}</div>
                    <div class="language-list">${items}</div>
                </div>
            `;
}

async function loadTrending() {
  document.getElementById("searchInput").value =
    "stars:>10000 pushed:>2024-01-01";
  document.getElementById("sortBy").value = "stars";
  await searchRepos();
}

async function loadRandomAwesome() {
  const awesomeLists = [
    "awesome",
    "awesome-python",
    "awesome-javascript",
    "awesome-react",
    "awesome-vue",
    "awesome-machine-learning",
    "awesome-nodejs",
    "awesome-go",
    "awesome-rust",
    "awesome-typescript",
  ];
  const random = awesomeLists[Math.floor(Math.random() * awesomeLists.length)];
  document.getElementById("searchInput").value = random;
  await searchRepos();
}

function quickSearch(term) {
  document.getElementById("searchInput").value = term;
  searchRepos();
}

function addToSearchHistory(query) {
  searchHistory = searchHistory.filter((q) => q !== query);
  searchHistory.unshift(query);
  searchHistory = searchHistory.slice(0, 5);
  localStorage.setItem("searchHistory", JSON.stringify(searchHistory));
  renderSearchHistory();
}

function renderSearchHistory() {
  if (searchHistory.length === 0) {
    document.getElementById("searchHistory").style.display = "none";
    return;
  }

  document.getElementById("searchHistory").style.display = "block";
  document.getElementById("historyList").innerHTML = searchHistory
    .map(
      (query) => `
                <div class="history-pill" onclick="document.getElementById('searchInput').value='${query}'; searchRepos();">
                    <span>🕐 ${query}</span>
                    <span class="close" onclick="event.stopPropagation(); removeFromHistory('${query}')">×</span>
                </div>
            `,
    )
    .join("");
}

function removeFromHistory(query) {
  searchHistory = searchHistory.filter((q) => q !== query);
  localStorage.setItem("searchHistory", JSON.stringify(searchHistory));
  renderSearchHistory();
}

function showRelatedTopics(query) {
  const topics = topicSuggestions[query.toLowerCase()];
  if (!topics) {
    document.getElementById("relatedTopics").style.display = "none";
    return;
  }

  document.getElementById("relatedTopics").style.display = "block";
  document.getElementById("topicsList").innerHTML = topics
    .map(
      (topic) => `
                <div class="topic-suggestion" onclick="quickSearch('${topic}')">
                    ${topic}
                </div>
            `,
    )
    .join("");
}

function setView(view) {
  currentView = view;
  document
    .getElementById("cardViewBtn")
    .classList.toggle("active", view === "card");
  document
    .getElementById("listViewBtn")
    .classList.toggle("active", view === "list");
  renderRepos(currentResults);
}

function exportResults() {
  if (currentResults.length === 0) {
    alert("No results to export. Please search first!");
    return;
  }

  const format = prompt('Export as JSON or CSV? (type "json" or "csv")');

  if (format === "json") {
    const data = JSON.stringify(currentResults, null, 2);
    downloadFile(data, "github-repos.json", "application/json");
  } else if (format === "csv") {
    const csv = convertToCSV(currentResults);
    downloadFile(csv, "github-repos.csv", "text/csv");
  }
}

function convertToCSV(repos) {
  const headers = [
    "Name",
    "Owner",
    "Stars",
    "Forks",
    "Language",
    "URL",
    "Description",
  ];
  const rows = repos.map((repo) => [
    repo.name,
    repo.owner.login,
    repo.stargazers_count,
    repo.forks_count,
    repo.language || "",
    repo.html_url,
    (repo.description || "").replace(/,/g, ";"),
  ]);

  return [headers, ...rows].map((row) => row.join(",")).join("\n");
}

function downloadFile(content, filename, type) {
  const blob = new Blob([content], { type });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

function getTimeAgo(date) {
  const seconds = Math.floor((new Date() - date) / 1000);

  const intervals = {
    year: 31536000,
    month: 2592000,
    week: 604800,
    day: 86400,
    hour: 3600,
    minute: 60,
  };

  for (const [unit, secondsInUnit] of Object.entries(intervals)) {
    const interval = Math.floor(seconds / secondsInUnit);
    if (interval >= 1) {
      return `${interval} ${unit}${interval > 1 ? "s" : ""} ago`;
    }
  }

  return "just now";
}

// Auto-search "react" on load
window.addEventListener("load", () => {
  setTimeout(() => {
    document.getElementById("searchInput").value = "react";
    searchRepos();
  }, 500);
});
