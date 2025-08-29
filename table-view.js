// Table View for AWS Tag Library
class TableView {
  constructor() {
    this.tags = [];
    this.filteredTags = [];
    this.sortColumn = "id";
    this.sortDirection = "asc";

    this.initializeElements();
    this.bindEvents();
    this.loadTags();
    this.render();
  }

  initializeElements() {
    this.tableBody = document.getElementById("table-body");
    this.tableSearch = document.getElementById("table-search");
    this.categoryFilter = document.getElementById("category-filter");
    this.clearFiltersBtn = document.getElementById("clear-filters");
    this.tableCountEl = document.getElementById("table-count");
    this.tableFilteredCountEl = document.getElementById("table-filtered-count");
    this.tableEmptyState = document.getElementById("table-empty-state");
    this.categorySummary = document.getElementById("category-summary");
    this.sortableHeaders = document.querySelectorAll(".sortable");
  }

  bindEvents() {
    // Search and filter
    this.tableSearch.addEventListener("input", (e) =>
      this.handleSearch(e.target.value)
    );
    this.categoryFilter.addEventListener("change", (e) =>
      this.handleCategoryFilter(e.target.value)
    );
    this.clearFiltersBtn.addEventListener("click", () => this.clearFilters());

    // Sortable headers
    this.sortableHeaders.forEach((header) => {
      header.addEventListener("click", () =>
        this.handleSort(header.dataset.column)
      );
    });

    // Keyboard shortcuts
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape") {
        this.clearFilters();
      }
    });
  }

  loadTags() {
    try {
      const data = localStorage.getItem("tagLibrary");
      if (data) {
        const parsed = JSON.parse(data);
        this.tags = parsed.tags || [];

        // Add created date if not present (for existing tags)
        this.tags = this.tags.map((tag) => ({
          ...tag,
          created: tag.created || new Date().toISOString(),
        }));

        this.filteredTags = [...this.tags];
      }
    } catch (error) {
      console.warn("Could not load tags from localStorage:", error);
      this.tags = [];
      this.filteredTags = [];
    }
  }

  handleSearch(query) {
    this.applyFilters();
  }

  handleCategoryFilter(category) {
    this.applyFilters();
  }

  applyFilters() {
    const searchTerm = this.tableSearch.value.toLowerCase().trim();
    const selectedCategory = this.categoryFilter.value;

    this.filteredTags = this.tags.filter((tag) => {
      const matchesSearch =
        !searchTerm ||
        tag.label.toLowerCase().includes(searchTerm) ||
        tag.category.toLowerCase().includes(searchTerm) ||
        this.getTagKey(tag.label).toLowerCase().includes(searchTerm) ||
        this.getTagValue(tag.label).toLowerCase().includes(searchTerm);

      const matchesCategory =
        !selectedCategory || tag.category === selectedCategory;

      return matchesSearch && matchesCategory;
    });

    this.updateFilteredCount();
    this.renderTable();
  }

  clearFilters() {
    this.tableSearch.value = "";
    this.categoryFilter.value = "";
    this.filteredTags = [...this.tags];
    this.updateFilteredCount();
    this.renderTable();
  }

  updateFilteredCount() {
    const totalCount = this.tags.length;
    const filteredCount = this.filteredTags.length;

    this.tableCountEl.textContent = `${totalCount} tag${
      totalCount !== 1 ? "s" : ""
    }`;

    if (filteredCount !== totalCount) {
      this.tableFilteredCountEl.style.display = "inline";
      this.tableFilteredCountEl.textContent = `(${filteredCount} shown)`;
    } else {
      this.tableFilteredCountEl.style.display = "none";
    }
  }

  handleSort(column) {
    if (this.sortColumn === column) {
      this.sortDirection = this.sortDirection === "asc" ? "desc" : "asc";
    } else {
      this.sortColumn = column;
      this.sortDirection = "asc";
    }

    this.updateSortIndicators();
    this.sortTags();
    this.renderTable();
  }

  updateSortIndicators() {
    // Clear all indicators
    this.sortableHeaders.forEach((header) => {
      const indicator = header.querySelector(".sort-indicator");
      indicator.className = "sort-indicator";
    });

    // Set active indicator
    const activeHeader = document.querySelector(
      `[data-column="${this.sortColumn}"]`
    );
    if (activeHeader) {
      const indicator = activeHeader.querySelector(".sort-indicator");
      indicator.className = `sort-indicator ${this.sortDirection}`;
    }
  }

  sortTags() {
    this.filteredTags.sort((a, b) => {
      let valueA, valueB;

      switch (this.sortColumn) {
        case "id":
          valueA = a.id;
          valueB = b.id;
          break;
        case "label":
          valueA = a.label.toLowerCase();
          valueB = b.label.toLowerCase();
          break;
        case "key":
          valueA = this.getTagKey(a.label).toLowerCase();
          valueB = this.getTagKey(b.label).toLowerCase();
          break;
        case "value":
          valueA = this.getTagValue(a.label).toLowerCase();
          valueB = this.getTagValue(b.label).toLowerCase();
          break;
        case "category":
          valueA = a.category.toLowerCase();
          valueB = b.category.toLowerCase();
          break;
        case "created":
          valueA = new Date(a.created || 0);
          valueB = new Date(b.created || 0);
          break;
        default:
          return 0;
      }

      if (valueA < valueB) return this.sortDirection === "asc" ? -1 : 1;
      if (valueA > valueB) return this.sortDirection === "asc" ? 1 : -1;
      return 0;
    });
  }

  getTagKey(label) {
    const parts = label.split(":");
    return parts[0] || "";
  }

  getTagValue(label) {
    const parts = label.split(":");
    return parts.slice(1).join(":") || "";
  }

  formatDate(dateString) {
    if (!dateString) return "Unknown";
    const date = new Date(dateString);
    return (
      date.toLocaleDateString() +
      " " +
      date.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })
    );
  }

  render() {
    this.renderTable();
    this.renderCategorySummary();
    this.updateFilteredCount();
    this.updateSortIndicators();
  }

  renderTable() {
    this.tableBody.innerHTML = "";

    if (this.filteredTags.length === 0) {
      this.tableEmptyState.style.display = "block";
      document.querySelector(".table-container").style.display = "none";
      return;
    }

    this.tableEmptyState.style.display = "none";
    document.querySelector(".table-container").style.display = "block";

    this.filteredTags.forEach((tag) => {
      const row = document.createElement("tr");
      const key = this.getTagKey(tag.label);
      const value = this.getTagValue(tag.label);

      row.innerHTML = `
        <td>${tag.id}</td>
        <td class="tag-cell">${this.escapeHtml(tag.label)}</td>
        <td class="key-cell">${this.escapeHtml(key)}</td>
        <td class="value-cell">${this.escapeHtml(value)}</td>
        <td>
          <span class="category-cell category-${tag.category.toLowerCase()}">
            ${this.escapeHtml(tag.category)}
          </span>
        </td>
        <td class="date-cell">${this.formatDate(tag.created)}</td>
        <td>
          <div class="table-actions">
            <button class="table-action-btn copy-action" 
                    onclick="tableView.copyTag('${this.escapeHtml(
                      tag.label
                    )}')" 
                    title="Copy tag">
              📋
            </button>
            <button class="table-action-btn edit-action" 
                    onclick="tableView.editTag(${tag.id})" 
                    title="Edit tag">
              ✏️
            </button>
            <button class="table-action-btn delete-action" 
                    onclick="tableView.deleteTag(${tag.id})" 
                    title="Delete tag">
              🗑️
            </button>
          </div>
        </td>
      `;

      this.tableBody.appendChild(row);
    });
  }

  renderCategorySummary() {
    const categoryCounts = {};

    this.tags.forEach((tag) => {
      categoryCounts[tag.category] = (categoryCounts[tag.category] || 0) + 1;
    });

    this.categorySummary.innerHTML = "";

    Object.entries(categoryCounts).forEach(([category, count]) => {
      const statEl = document.createElement("div");
      statEl.className = `category-stat category-${category.toLowerCase()}`;
      statEl.innerHTML = `
        <div class="category-stat-name">${this.escapeHtml(category)}</div>
        <div class="category-stat-count">${count}</div>
      `;
      this.categorySummary.appendChild(statEl);
    });
  }

  copyTag(tagLabel) {
    navigator.clipboard
      .writeText(tagLabel)
      .then(() => {
        this.showNotification(`Copied "${tagLabel}" to clipboard!`, "success");
      })
      .catch(() => {
        this.showNotification("Failed to copy to clipboard", "error");
      });
  }

  editTag(id) {
    // Redirect to main page with edit mode
    window.location.href = `index.html?edit=${id}`;
  }

  deleteTag(id) {
    const tag = this.tags.find((t) => t.id === id);
    if (!tag) return;

    if (confirm(`Are you sure you want to delete the tag "${tag.label}"?`)) {
      // Update localStorage
      this.tags = this.tags.filter((t) => t.id !== id);
      this.filteredTags = this.filteredTags.filter((t) => t.id !== id);

      this.saveToStorage();
      this.render();
      this.showNotification(
        `Tag "${tag.label}" deleted successfully!`,
        "success"
      );
    }
  }

  saveToStorage() {
    try {
      const nextId = Math.max(...this.tags.map((t) => t.id), 0) + 1;
      localStorage.setItem(
        "tagLibrary",
        JSON.stringify({
          tags: this.tags,
          nextId: nextId,
        })
      );
    } catch (error) {
      console.warn("Could not save to localStorage:", error);
    }
  }

  exportTableAsCSV() {
    const headers = ["ID", "Tag Name", "Key", "Value", "Category", "Created"];
    const csvData = [headers];

    this.filteredTags.forEach((tag) => {
      const row = [
        tag.id,
        tag.label,
        this.getTagKey(tag.label),
        this.getTagValue(tag.label),
        tag.category,
        this.formatDate(tag.created),
      ];
      csvData.push(row);
    });

    const csvContent = csvData
      .map((row) => row.map((cell) => `"${cell}"`).join(","))
      .join("\n");

    const blob = new Blob([csvContent], { type: "text/csv" });
    const url = URL.createObjectURL(blob);

    const link = document.createElement("a");
    link.href = url;
    link.download = `aws-tags-${new Date().toISOString().split("T")[0]}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);

    this.showNotification("CSV exported successfully!", "success");
  }

  escapeHtml(text) {
    const div = document.createElement("div");
    div.textContent = text;
    return div.innerHTML;
  }

  showNotification(message, type) {
    // Remove existing notifications
    const existing = document.querySelector(".notification");
    if (existing) existing.remove();

    const notification = document.createElement("div");
    notification.className = `notification notification-${type}`;
    notification.textContent = message;

    // Add styles
    Object.assign(notification.style, {
      position: "fixed",
      top: "20px",
      right: "20px",
      padding: "1rem 1.5rem",
      borderRadius: "0.5rem",
      color: "white",
      fontWeight: "500",
      zIndex: "1000",
      transform: "translateX(100%)",
      transition: "transform 0.3s ease",
      backgroundColor: type === "success" ? "#27ae60" : "#e74c3c",
    });

    document.body.appendChild(notification);

    // Animate in
    setTimeout(() => (notification.style.transform = "translateX(0)"), 10);

    // Remove after delay
    setTimeout(() => {
      notification.style.transform = "translateX(100%)";
      setTimeout(() => notification.remove(), 300);
    }, 3000);
  }
}

// Initialize the table view
const tableView = new TableView();
