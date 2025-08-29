// AWS Tag Library - Full CRUD Implementation
class TagLibrary {
  constructor() {
    this.tags = [
      // Start fresh - no pre-populated tags
      // Users can add their own AWS tags or use quick templates
    ];
    this.nextId = 1;
    this.filteredTags = [...this.tags];
    this.editingTag = null;

    this.initializeElements();
    this.bindEvents();
    this.loadFromStorage();
    this.render();
  }

  initializeElements() {
    this.tagListEl = document.getElementById("tag-list");
    this.searchInput = document.getElementById("search-input");
    this.clearSearchBtn = document.getElementById("clear-search");
    this.tagForm = document.getElementById("tag-form");
    this.formTitle = document.getElementById("form-title");
    this.tagLabelInput = document.getElementById("tag-label");
    this.tagCategorySelect = document.getElementById("tag-category");
    this.submitBtn = document.getElementById("submit-btn");
    this.cancelBtn = document.getElementById("cancel-btn");
    this.tagCountEl = document.getElementById("tag-count");
    this.filteredCountEl = document.getElementById("filtered-count");
    this.emptyStateEl = document.getElementById("empty-state");
  }

  bindEvents() {
    // Search functionality
    this.searchInput.addEventListener("input", (e) =>
      this.handleSearch(e.target.value)
    );
    this.clearSearchBtn.addEventListener("click", () => this.clearSearch());

    // Form submission
    this.tagForm.addEventListener("submit", (e) => this.handleSubmit(e));
    this.cancelBtn.addEventListener("click", () => this.cancelEdit());

    // Keyboard shortcuts
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape") {
        this.cancelEdit();
        this.clearSearch();
      }
    });
  }

  handleSearch(query) {
    const searchTerm = query.toLowerCase().trim();

    if (searchTerm === "") {
      this.filteredTags = [...this.tags];
      this.filteredCountEl.style.display = "none";
    } else {
      this.filteredTags = this.tags.filter(
        (tag) =>
          tag.label.toLowerCase().includes(searchTerm) ||
          tag.category.toLowerCase().includes(searchTerm)
      );
      this.filteredCountEl.style.display = "inline";
      this.filteredCountEl.textContent = `${this.filteredTags.length} of ${this.tags.length} tags shown`;
    }

    this.renderTags();
  }

  clearSearch() {
    this.searchInput.value = "";
    this.filteredTags = [...this.tags];
    this.filteredCountEl.style.display = "none";
    this.renderTags();
  }

  handleSubmit(e) {
    e.preventDefault();

    const label = this.tagLabelInput.value.trim();
    const category = this.tagCategorySelect.value;

    if (!label || !category) {
      this.showError("Please fill in all fields");
      return;
    }

    // Validate tag format and restrictions
    const validationError = this.getValidationError(label);
    if (validationError) {
      this.showError(validationError);
      return;
    }

    // Check for duplicates (case-insensitive)
    const isDuplicate = this.tags.some(
      (tag) =>
        tag.label.toLowerCase() === label.toLowerCase() &&
        tag.id !== (this.editingTag?.id || null)
    );

    if (isDuplicate) {
      this.showError("A tag with this name already exists");
      return;
    }

    if (this.editingTag) {
      this.updateTag(this.editingTag.id, { label, category });
    } else {
      this.createTag({ label, category });
    }

    this.resetForm();
    this.saveToStorage();
    this.render();
  }

  isValidAWSTag(tag) {
    // Check if tag follows key:value format
    const parts = tag.split(":");
    if (parts.length !== 2 || !parts[0].trim() || !parts[1].trim()) {
      return false;
    }

    const key = parts[0].trim().toLowerCase();
    const value = parts[1].trim().toLowerCase();

    // Restrict env tags to only allowed values
    if (key === "env") {
      const allowedEnvValues = ["dvm", "tsm", "tsr", "prd"];
      if (!allowedEnvValues.includes(value)) {
        return false;
      }
    }

    return true;
  }

  getValidationError(tag) {
    const parts = tag.split(":");
    if (parts.length !== 2 || !parts[0].trim() || !parts[1].trim()) {
      return "Please use tag format: key:value (e.g., env:prd)";
    }

    const key = parts[0].trim().toLowerCase();
    const value = parts[1].trim().toLowerCase();

    // Check for restricted env values
    if (key === "env") {
      const allowedEnvValues = ["dvm", "tsm", "tsr", "prd"];
      if (!allowedEnvValues.includes(value)) {
        return `Environment value "${parts[1].trim()}" is not allowed. Use: dvm, tsm, tsr, or prd`;
      }
    }

    // Check for restricted vertical:company-name values
    if (key === "vertical" && value.startsWith("company-")) {
      const companyName = value.substring(8); // Remove "company-" prefix
      const allowedCompanies = ["apartment", "loopnet", "homes", "costar"];
      if (!allowedCompanies.includes(companyName)) {
        return `Company name "${companyName}" is not allowed. Use: apartment, loopnet, homes, or costar`;
      }
    }

    return null;
  }

  applyTemplate(category, label) {
    this.tagLabelInput.value = label;
    this.tagCategorySelect.value = category;
    this.tagLabelInput.focus();
  }

  createTag(tagData) {
    const newTag = {
      id: this.nextId++,
      label: tagData.label,
      category: tagData.category,
    };

    this.tags.push(newTag);
    this.filteredTags = [...this.tags];
    this.showSuccess(`Tag "${newTag.label}" created successfully!`);
  }

  updateTag(id, updates) {
    const tagIndex = this.tags.findIndex((tag) => tag.id === id);
    if (tagIndex !== -1) {
      this.tags[tagIndex] = { ...this.tags[tagIndex], ...updates };
      this.filteredTags = [...this.tags];
      this.showSuccess(`Tag "${updates.label}" updated successfully!`);
    }
  }

  deleteTag(id) {
    const tag = this.tags.find((t) => t.id === id);
    if (!tag) return;

    if (confirm(`Are you sure you want to delete the tag "${tag.label}"?`)) {
      this.tags = this.tags.filter((tag) => tag.id !== id);
      this.filteredTags = this.filteredTags.filter((tag) => tag.id !== id);
      this.saveToStorage();
      this.render();
      this.showSuccess(`Tag "${tag.label}" deleted successfully!`);
    }
  }

  editTag(id) {
    const tag = this.tags.find((t) => t.id === id);
    if (!tag) return;

    this.editingTag = tag;
    this.tagLabelInput.value = tag.label;
    this.tagCategorySelect.value = tag.category;
    this.formTitle.textContent = "Edit Tag";
    this.submitBtn.textContent = "Update Tag";
    this.cancelBtn.style.display = "inline-block";

    // Scroll to form and focus
    this.tagLabelInput.focus();
    this.tagLabelInput.select();
  }

  cancelEdit() {
    this.editingTag = null;
    this.resetForm();
  }

  resetForm() {
    this.tagForm.reset();
    this.formTitle.textContent = "Add New Tag";
    this.submitBtn.textContent = "Add Tag";
    this.cancelBtn.style.display = "none";
    this.editingTag = null;
  }

  render() {
    this.renderTags();
    this.renderStats();
  }

  renderTags() {
    this.tagListEl.innerHTML = "";

    if (this.filteredTags.length === 0) {
      this.emptyStateEl.style.display = "block";
      this.emptyStateEl.innerHTML =
        this.tags.length === 0
          ? "<p>No tags yet. Create your first tag above!</p>"
          : "<p>No tags found matching your search.</p>";
      return;
    }

    this.emptyStateEl.style.display = "none";

    // Sort tags by category first, then by label within each category
    const sortedTags = [...this.filteredTags].sort((a, b) => {
      // First sort by category
      if (a.category !== b.category) {
        return a.category.localeCompare(b.category);
      }
      // Then sort by label within the same category
      return a.label.localeCompare(b.label);
    });

    sortedTags.forEach((tag) => {
      const tagEl = document.createElement("div");
      tagEl.className = `tag tag-${tag.category.toLowerCase()}`;
      tagEl.setAttribute("role", "listitem");

      tagEl.innerHTML = `
        <span class="tag-label">${this.escapeHtml(tag.label)}</span>
        <div class="tag-actions">
          <button class="tag-btn edit-btn" onclick="tagLibrary.editTag(${
            tag.id
          })" 
                  title="Edit tag" aria-label="Edit ${tag.label}">
            ✏️
          </button>
          <button class="tag-btn delete-btn" onclick="tagLibrary.deleteTag(${
            tag.id
          })" 
                  title="Delete tag" aria-label="Delete ${tag.label}">
            🗑️
          </button>
        </div>
      `;

      this.tagListEl.appendChild(tagEl);
    });
  }

  renderStats() {
    const totalCount = this.tags.length;
    this.tagCountEl.textContent = `${totalCount} tag${
      totalCount !== 1 ? "s" : ""
    }`;
  }

  escapeHtml(text) {
    const div = document.createElement("div");
    div.textContent = text;
    return div.innerHTML;
  }

  showSuccess(message) {
    this.showNotification(message, "success");
  }

  showError(message) {
    this.showNotification(message, "error");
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

  // Local Storage functionality
  saveToStorage() {
    try {
      localStorage.setItem(
        "tagLibrary",
        JSON.stringify({
          tags: this.tags,
          nextId: this.nextId,
        })
      );
    } catch (error) {
      console.warn("Could not save to localStorage:", error);
    }
  }

  loadFromStorage() {
    try {
      const data = localStorage.getItem("tagLibrary");
      if (data) {
        const parsed = JSON.parse(data);
        this.tags = parsed.tags || this.tags;
        this.nextId = parsed.nextId || this.nextId;
        this.filteredTags = [...this.tags];
      }
    } catch (error) {
      console.warn("Could not load from localStorage:", error);
    }
  }

  // Export functionality
  exportTags() {
    const dataStr = JSON.stringify(this.tags, null, 2);
    const dataBlob = new Blob([dataStr], { type: "application/json" });
    const url = URL.createObjectURL(dataBlob);

    const link = document.createElement("a");
    link.href = url;
    link.download = "tag-library.json";
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);

    this.showSuccess("Tags exported successfully!");
  }

  // Import functionality
  importTags(file) {
    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const importedTags = JSON.parse(e.target.result);
        if (
          Array.isArray(importedTags) &&
          importedTags.every((tag) => tag.id && tag.label && tag.category)
        ) {
          // Merge with existing tags, avoiding duplicates
          const existingLabels = new Set(
            this.tags.map((t) => t.label.toLowerCase())
          );
          const newTags = importedTags.filter(
            (tag) => !existingLabels.has(tag.label.toLowerCase())
          );

          this.tags.push(...newTags);
          this.filteredTags = [...this.tags];
          this.nextId =
            Math.max(this.nextId, ...this.tags.map((t) => t.id)) + 1;

          this.saveToStorage();
          this.render();
          this.showSuccess(`Imported ${newTags.length} new tags!`);
        } else {
          this.showError("Invalid file format");
        }
      } catch (error) {
        this.showError("Error reading file");
      }
    };
    reader.readAsText(file);
  }
}

// Initialize the tag library
const tagLibrary = new TagLibrary();
