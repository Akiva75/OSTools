document.addEventListener("DOMContentLoaded", () => {
  // Check if data is loaded
  if (typeof OSINT_DATA === "undefined") {
    console.error("OSINT_DATA is not defined. Make sure data.js is loaded.");
    return;
  }

  // DOM Elements
  const searchInput = document.getElementById("search-input");
  const clearSearchBtn = document.getElementById("clear-search");
  const categoryPillsContainer = document.getElementById("category-pills");
  const toolsCountEl = document.getElementById("tools-count");
  const directoryGrid = document.getElementById("directory-grid");
  const noResultsEl = document.getElementById("no-results");
  const resetAllBtn = document.getElementById("reset-all-btn");

  // State Variables
  let searchQuery = "";
  let selectedCategory = "all";

  // Initialize App
  init();

  function init() {
    renderCategoryPills();
    filterAndRender();
    setupEventListeners();
  }

  // Setup Event Listeners
  function setupEventListeners() {
    // Search input
    searchInput.addEventListener("input", (e) => {
      searchQuery = e.target.value.trim().toLowerCase();
      if (searchQuery.length > 0) {
        clearSearchBtn.style.display = "block";
      } else {
        clearSearchBtn.style.display = "none";
      }
      filterAndRender();
    });

    // Clear search button
    clearSearchBtn.addEventListener("click", () => {
      searchInput.value = "";
      searchQuery = "";
      clearSearchBtn.style.display = "none";
      filterAndRender();
      searchInput.focus();
    });

    // Reset all button (from no results state)
    resetAllBtn.addEventListener("click", resetFilters);
  }

  // Reset Filters
  function resetFilters() {
    searchInput.value = "";
    searchQuery = "";
    clearSearchBtn.style.display = "none";
    selectedCategory = "all";

    // Reset active classes on pills
    document.querySelectorAll(".pill").forEach(p => {
      if (p.getAttribute("data-category") === "all") {
        p.classList.add("active");
      } else {
        p.classList.remove("active");
      }
    });

    filterAndRender();
  }

  // Render Category Pills
  function renderCategoryPills() {
    OSINT_DATA.forEach(cat => {
      const button = document.createElement("button");
      button.className = "pill";
      button.setAttribute("data-category", cat.category);
      button.textContent = cat.category;
      
      button.addEventListener("click", () => {
        // Toggle active class
        document.querySelectorAll(".pill").forEach(p => p.classList.remove("active"));
        button.classList.add("active");
        
        selectedCategory = cat.category;
        filterAndRender();
      });
      
      categoryPillsContainer.appendChild(button);
    });

    // Handle "All" pill click
    const allPill = categoryPillsContainer.querySelector('[data-category="all"]');
    allPill.addEventListener("click", () => {
      document.querySelectorAll(".pill").forEach(p => p.classList.remove("active"));
      allPill.classList.add("active");
      selectedCategory = "all";
      filterAndRender();
    });
  }



  // Filter Data and Render HTML
  function filterAndRender() {
    let totalFound = 0;
    let htmlContent = "";

    OSINT_DATA.forEach((cat, catIdx) => {
      // Check if this category should be displayed
      if (selectedCategory !== "all" && selectedCategory !== cat.category) {
        return;
      }

      // Filter tools within this category
      const filteredTools = cat.tools.filter(tool => {

        // Search text filter
        if (searchQuery) {
          const nameMatch = tool.name.toLowerCase().includes(searchQuery);
          const descMatch = tool.desc.toLowerCase().includes(searchQuery);
          const tagsMatch = tool.tags && tool.tags.some(t => t.toLowerCase().includes(searchQuery));
          const urlMatch = tool.url.toLowerCase().includes(searchQuery);
          
          return nameMatch || descMatch || tagsMatch || urlMatch;
        }

        return true;
      });

      if (filteredTools.length > 0) {
        totalFound += filteredTools.length;

        // Build category HTML section
        htmlContent += `
          <section class="category-group">
            <h2 class="category-title">
              <i class="fa-solid fa-${cat.icon || 'circle-nodes'}"></i>
              <span>${cat.category}</span>
            </h2>
            <div class="tools-grid">
              ${filteredTools.map(tool => renderToolCard(tool)).join('')}
            </div>
          </section>
        `;
      }
    });

    // Update count display
    toolsCountEl.textContent = totalFound;

    // Render content or show "No Results"
    if (totalFound > 0) {
      directoryGrid.innerHTML = htmlContent;
      directoryGrid.style.display = "block";
      noResultsEl.style.display = "none";
    } else {
      directoryGrid.innerHTML = "";
      directoryGrid.style.display = "none";
      noResultsEl.style.display = "block";
    }
  }

  // Render Single Tool Card HTML
  function renderToolCard(tool) {
    // Extract domain name from URL
    let domain = "";
    try {
      const urlObj = new URL(tool.url);
      domain = urlObj.hostname.replace("www.", "");
    } catch (e) {
      // Fallback for custom schemas like t.me
      domain = tool.url.replace("https://", "").replace("http://", "").split("/")[0];
    }

    const tagsHtml = tool.tags 
      ? tool.tags.map(t => `<span class="card-tag">${t}</span>`).join('') 
      : '';

    let badgeHtml = "";
    let cardClassModifier = "";
    if (tool.badge === "recommended") {
      badgeHtml = `<span class="card-badge badge-recommended"><i class="fa-solid fa-star"></i> מומלץ</span>`;
      cardClassModifier = " card-recommended";
    } else if (tool.badge === "alternative") {
      badgeHtml = `<span class="card-badge badge-alternative"><i class="fa-solid fa-circle-nodes"></i> חלופה</span>`;
      cardClassModifier = " card-alternative";
    }

    return `
      <article class="tool-card${cardClassModifier}">
        <div class="card-header">
          <h3 class="tool-name">${tool.name}</h3>
          ${badgeHtml}
        </div>
        <p class="tool-desc" title="${tool.desc}">${tool.desc}</p>
        <div class="tool-tags">
          ${tagsHtml}
        </div>
        <div class="card-actions">
          <span class="tool-domain">${domain}</span>
          <a href="${tool.url}" target="_blank" rel="noopener noreferrer" class="open-link-btn">
            כניסה לאתר <i class="fa-solid fa-arrow-up-right-from-square"></i>
          </a>
        </div>
      </article>
    `;
  }
});
