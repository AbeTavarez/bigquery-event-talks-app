// Application State
let releaseItems = [];
let filteredItems = [];
let selectedItem = null;
let currentFilter = 'all';
let searchQuery = '';

// DOM Elements
const refreshBtn = document.getElementById('refresh-btn');
const refreshIcon = refreshBtn.querySelector('.btn-icon');
const searchInput = document.getElementById('search-input');
const filterBtns = document.querySelectorAll('.filter-btn');
const loader = document.getElementById('loader');
const errorMessage = document.getElementById('error-message');
const errorText = document.getElementById('error-text');
const retryBtn = document.getElementById('retry-btn');
const feedContainer = document.getElementById('feed-container');
const statCount = document.getElementById('stat-count');

// Share Pane Elements
const sharePlaceholder = document.getElementById('share-placeholder');
const shareContent = document.getElementById('share-content');
const shareBadge = document.getElementById('share-badge');
const shareDate = document.getElementById('share-date');
const shareTitle = document.getElementById('share-title');
const shareBody = document.getElementById('share-body');
const tweetTextarea = document.getElementById('tweet-textarea');
const charCount = document.getElementById('char-count');
const tweetBtn = document.getElementById('tweet-btn');

// Initialize
document.addEventListener('DOMContentLoaded', () => {
    fetchReleaseNotes();
    setupEventListeners();
});

// Setup Event Listeners
function setupEventListeners() {
    refreshBtn.addEventListener('click', () => fetchReleaseNotes());
    retryBtn.addEventListener('click', () => fetchReleaseNotes());
    
    // Search input
    searchInput.addEventListener('input', (e) => {
        searchQuery = e.target.value.toLowerCase().trim();
        applyFiltersAndSearch();
    });

    // Category filters
    filterBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            filterBtns.forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            currentFilter = btn.dataset.filter;
            applyFiltersAndSearch();
        });
    });

    // Tweet textarea character count tracking
    tweetTextarea.addEventListener('input', () => {
        updateCharCount();
    });

    // Tweet action
    tweetBtn.addEventListener('click', () => {
        if (!selectedItem) return;
        const tweetText = tweetTextarea.value;
        const twitterUrl = `https://twitter.com/intent/tweet?text=${encodeURIComponent(tweetText)}`;
        window.open(twitterUrl, '_blank', 'width=550,height=420');
    });
}

// Fetch notes from the Flask API
async function fetchReleaseNotes() {
    showLoader(true);
    showError(false);
    showFeed(false);
    refreshIcon.classList.add('spinning');
    
    try {
        const response = await fetch('/api/notes');
        const data = await response.json();
        
        if (data.status === 'success') {
            processReleaseNotes(data.entries);
            applyFiltersAndSearch();
            showLoader(false);
            showFeed(true);
        } else {
            throw new Error(data.message || 'Unknown backend error');
        }
    } catch (err) {
        console.error(err);
        errorText.textContent = err.message || 'Failed to fetch release notes from server.';
        showLoader(false);
        showError(true);
    } finally {
        refreshIcon.classList.remove('spinning');
    }
}

// Parse and normalize release notes from XML entries
function processReleaseNotes(entries) {
    releaseItems = [];
    const parser = new DOMParser();

    entries.forEach((entry, entryIdx) => {
        const doc = parser.parseFromString(entry.content, 'text/html');
        const children = Array.from(doc.body.children);
        const date = entry.title; // e.g., "June 17, 2026"

        if (children.length === 0) {
            // Fallback for simple/unstructured entries
            const plainText = doc.body.textContent.trim();
            releaseItems.push({
                id: `entry-${entryIdx}-fallback`,
                date: date,
                type: 'general',
                html: entry.content,
                text: plainText,
                link: entry.link
            });
            return;
        }

        let currentType = 'general';
        let currentHTML = [];
        let currentText = '';
        let itemIndex = 0;

        children.forEach(child => {
            const tagName = child.tagName.toLowerCase();
            if (tagName === 'h3' || tagName === 'h2' || tagName === 'h4') {
                // If we already accumulated content, push the previous item
                if (currentHTML.length > 0 || currentText.trim()) {
                    releaseItems.push({
                        id: `entry-${entryIdx}-item-${itemIndex++}`,
                        date: date,
                        type: currentType.toLowerCase(),
                        html: currentHTML.join(''),
                        text: currentText.trim(),
                        link: entry.link
                    });
                }
                currentType = child.textContent.trim();
                currentHTML = [];
                currentText = '';
            } else {
                currentHTML.push(child.outerHTML);
                currentText += (currentText ? ' ' : '') + child.textContent.trim();
            }
        });

        // Push the last item in the entry
        if (currentHTML.length > 0 || currentText.trim()) {
            releaseItems.push({
                id: `entry-${entryIdx}-item-${itemIndex}`,
                date: date,
                type: currentType.toLowerCase(),
                html: currentHTML.join(''),
                text: currentText.trim(),
                link: entry.link
            });
        }
    });
}

// Apply Category Filter and Search Query
function applyFiltersAndSearch() {
    filteredItems = releaseItems.filter(item => {
        // Filter by category
        const matchesCategory = currentFilter === 'all' || item.type === currentFilter;
        // Filter by search query
        const matchesSearch = !searchQuery || 
                              item.text.toLowerCase().includes(searchQuery) || 
                              item.type.toLowerCase().includes(searchQuery) ||
                              item.date.toLowerCase().includes(searchQuery);
        return matchesCategory && matchesSearch;
    });

    statCount.textContent = filteredItems.length;
    renderFeed();
}

// Render the feed cards
function renderFeed() {
    feedContainer.innerHTML = '';
    
    if (filteredItems.length === 0) {
        feedContainer.innerHTML = `
            <div class="share-pane-placeholder" style="margin-top: 4rem;">
                <i class="fa-solid fa-folder-open" style="font-size: 3rem; opacity: 0.2;"></i>
                <h3>No updates found</h3>
                <p>Try clearing your filters or search terms.</p>
            </div>
        `;
        return;
    }

    filteredItems.forEach(item => {
        const card = document.createElement('div');
        card.className = `release-card ${selectedItem && selectedItem.id === item.id ? 'selected' : ''}`;
        card.dataset.id = item.id;
        
        // Truncate text for preview excerpt
        const excerpt = item.text.length > 180 ? item.text.substring(0, 180) + '...' : item.text;
        
        // Clean up badge type display
        const displayType = item.type.charAt(0).toUpperCase() + item.type.slice(1);
        
        // Determine badge color class
        let badgeClass = 'general';
        if (['feature', 'announcement', 'issue', 'deprecation'].includes(item.type)) {
            badgeClass = item.type;
        }

        card.innerHTML = `
            <div class="card-header">
                <span class="badge ${badgeClass}">${displayType}</span>
                <span class="card-date">${item.date}</span>
            </div>
            <p class="card-excerpt">${excerpt}</p>
        `;

        card.addEventListener('click', () => selectCard(item));
        feedContainer.appendChild(card);
    });
}

// Select a release card
function selectCard(item) {
    selectedItem = item;
    
    // Highlight the clicked card
    document.querySelectorAll('.release-card').forEach(card => {
        card.classList.remove('selected');
        if (card.dataset.id === item.id) {
            card.classList.add('selected');
        }
    });

    // Show share pane content
    sharePlaceholder.classList.add('hidden');
    shareContent.classList.remove('hidden');

    // Populate pane
    const displayType = item.type.charAt(0).toUpperCase() + item.type.slice(1);
    shareBadge.textContent = displayType;
    shareBadge.className = `badge ${['feature', 'announcement', 'issue', 'deprecation'].includes(item.type) ? item.type : 'general'}`;
    shareDate.textContent = item.date;
    shareTitle.textContent = `${displayType} Release`;
    shareBody.innerHTML = item.html;

    // Generate and set default tweet
    const tweetText = generateTweetText(item);
    tweetTextarea.value = tweetText;
    updateCharCount();
}

// Auto-generate Tweet Text under 280 characters
function generateTweetText(item) {
    const hashtags = " #BigQuery #GCP";
    const link = item.link ? ` ${item.link}` : "";
    const typeLabel = item.type.charAt(0).toUpperCase() + item.type.slice(1);
    const prefix = `[BigQuery] ${typeLabel} (${item.date}): `;
    
    // Max description length = 280 - prefix - link - hashtags - extra breathing room
    // Note: Twitter counts any URL as exactly 23 characters
    const urlCountLength = item.link ? 23 : 0;
    const maxDescLength = 280 - prefix.length - (item.link ? urlCountLength + 1 : 0) - hashtags.length - 10;
    
    let desc = item.text;
    if (desc.length > maxDescLength) {
        desc = desc.substring(0, maxDescLength).trim() + "...";
    }
    
    return `${prefix}${desc}${link}${hashtags}`;
}

// Update Tweet character counter UI
function updateCharCount() {
    // Twitter URLs count as 23 characters regardless of actual length
    const rawText = tweetTextarea.value;
    
    // Simple regex to find URLs in text to count them as 23 chars
    const urlRegex = /https?:\/\/[^\s]+/g;
    const urls = rawText.match(urlRegex) || [];
    
    let length = rawText.replace(urlRegex, '').length;
    length += urls.length * 23;

    charCount.textContent = length;
    
    if (length > 280) {
        charCount.classList.add('warning');
        tweetBtn.disabled = true;
        tweetBtn.style.opacity = 0.5;
        tweetBtn.style.pointerEvents = 'none';
    } else {
        charCount.classList.remove('warning');
        tweetBtn.disabled = false;
        tweetBtn.style.opacity = 1;
        tweetBtn.style.pointerEvents = 'auto';
    }
}

// Toggle Visibility Helpers
function showLoader(show) {
    loader.classList.toggle('hidden', !show);
}

function showError(show) {
    errorMessage.classList.toggle('hidden', !show);
}

function showFeed(show) {
    feedContainer.classList.toggle('hidden', !show);
}
