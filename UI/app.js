// UI State & Elements
let currentMode = 'manual';
let generatedPodcasts = [];
let allHeadlines = [];
let showAllHeadlines = false;
let showAllPodcasts = false;
let bookmarkedPodcasts = [];
let currentPlayingFile = null;
let currentPlayingIndex = -1;

// Voice map matching config.py
const VOICES_MAP = {
    "English": [
        { name: "Female - Aria (Natural)", value: "en-US-AriaNeural" },
        { name: "Male - Christopher (Natural)", value: "en-US-ChristopherNeural" }
    ],
    "Telugu": [
        { name: "Female - Shruti (Natural)", value: "te-IN-ShrutiNeural" },
        { name: "Male - Mohan (Natural)", value: "te-IN-MohanNeural" }
    ],
    "Hindi": [
        { name: "Female - Swara (Natural)", value: "hi-IN-SwaraNeural" },
        { name: "Male - Madhur (Natural)", value: "hi-IN-MadhurNeural" }
    ],
    "Tamil": [
        { name: "Female - Pallavi (Natural)", value: "ta-IN-PallaviNeural" },
        { name: "Male - Valluvar (Natural)", value: "ta-IN-ValluvarNeural" }
    ]
};

function safeCreateIcons() {
    if (typeof lucide !== 'undefined' && typeof lucide.createIcons === 'function') {
        lucide.createIcons();
    }
}

function escapeHtml(str) {
    return String(str ?? '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
}

function showToast(message) {
    const existing = document.querySelector('.toast-banner');
    if (existing) existing.remove();

    const toast = document.createElement('div');
    toast.className = 'toast-banner';
    toast.innerHTML = `<i data-lucide="bell"></i><span>${escapeHtml(message)}</span>`;
    document.body.appendChild(toast);
    safeCreateIcons();

    setTimeout(() => {
        if (toast.parentNode) toast.remove();
    }, 3200);
}

document.addEventListener('DOMContentLoaded', () => {
    safeCreateIcons();

    // DOM Elements
    const navItems = document.querySelectorAll('.nav-item');
    const modeCards = document.querySelectorAll('.mode-card');
    const pageContainer = document.querySelector('.page-container');
    const manualWorkspace = document.getElementById('manual-workspace');
    const automaticWorkspace = document.getElementById('automatic-workspace');
    const prefLanguage = document.getElementById('pref-language');
    const prefVoice = document.getElementById('pref-voice');
    const prefCategory = document.getElementById('pref-category');
    const categoryCards = document.querySelectorAll('.category-card');
    const prefCategoryWrapper = document.getElementById('pref-category-wrapper');
    const btnGenerate = document.getElementById('btn-generate');
    const newsTextarea = document.getElementById('news-textarea');
    const loadingOverlay = document.getElementById('loading-overlay');
    const loadingText = loadingOverlay.querySelector('h4');
    const loadingDesc = loadingOverlay.querySelector('p');

    // Page Sections for Page Transitions
    const welcomeSection = document.getElementById('welcome-section');
    const chooseModeSection = document.getElementById('choose-mode-section');
    const workspaceSection = document.getElementById('workspace-section');
    const preferencesSection = document.getElementById('preferences-section');
    const feedGridSection = document.getElementById('feed-grid-section');
    const historySection = document.getElementById('history-section');
    const bookmarksSection = document.getElementById('bookmarks-section');
    const settingsSection = document.getElementById('settings-section');
    const aboutSection = document.getElementById('about-us-section');

    const allPageSections = [
        welcomeSection,
        chooseModeSection,
        workspaceSection,
        preferencesSection,
        feedGridSection,
        historySection,
        bookmarksSection,
        settingsSection,
        aboutSection
    ].filter(Boolean);

    // View All & Notification Controls
    const viewAllHeadlinesBtn = document.getElementById('view-all-headlines');
    const viewAllPodcastsBtn = document.getElementById('view-all-podcasts');
    const notificationBtn = document.querySelector('.notification-btn');

    // Settings Controls
    const settingDefaultMode = document.getElementById('setting-default-mode');
    const settingDefaultLanguage = document.getElementById('setting-default-language');
    const btnSaveSettings = document.getElementById('btn-save-settings');

    // Audio Player Elements
    const audioEl = document.getElementById('html5-audio');
    const btnPlayPause = document.getElementById('player-play-pause');
    const playerTitle = document.getElementById('player-title');
    const playerStatus = document.getElementById('player-status');
    const progressTrack = document.getElementById('progress-track');
    const progressFill = document.getElementById('progress-fill');
    const progressThumb = document.getElementById('progress-thumb');
    const currentTimeEl = document.getElementById('player-current-time');
    const totalTimeEl = document.getElementById('player-total-time');
    const miniVisualizer = document.getElementById('player-mini-visualizer');
    const volumeTrack = document.getElementById('volume-track');
    const volumeFill = document.getElementById('volume-fill');
    const btnMute = document.getElementById('player-mute-btn');
    const favoriteBtn = document.querySelector('.favorite-btn');

    function animateVisibleSections(sectionsToShow) {
        allPageSections.forEach(sec => {
            sec.classList.remove('page-transition-in', 'active');
            if (sectionsToShow.includes(sec)) {
                sec.classList.remove('hidden');
                void sec.offsetWidth; // trigger reflow for smooth transition
                sec.classList.add('page-transition-in');
            } else {
                sec.classList.add('hidden');
            }
        });
        if (pageContainer) {
            pageContainer.scrollTo({ top: 0, behavior: 'smooth' });
        }
    }

    function navigateToTab(tab) {
        navItems.forEach(n => {
            n.classList.toggle('active', n.getAttribute('data-tab') === tab);
        });

        if (tab === 'home') {
            animateVisibleSections([
                welcomeSection,
                chooseModeSection,
                workspaceSection,
                preferencesSection,
                feedGridSection,
                bookmarksSection,
                aboutSection
            ]);
            if (welcomeSection) welcomeSection.classList.add('active');
        } else if (tab === 'manual') {
            animateVisibleSections([chooseModeSection, workspaceSection, preferencesSection]);
            switchMode('manual');
        } else if (tab === 'automatic') {
            animateVisibleSections([chooseModeSection, workspaceSection, preferencesSection]);
            switchMode('automatic');
        } else if (tab === 'history') {
            renderHistory();
            animateVisibleSections([historySection]);
        } else if (tab === 'bookmarks') {
            renderBookmarks();
            animateVisibleSections([bookmarksSection]);
            if (bookmarksSection) bookmarksSection.classList.add('active');
        } else if (tab === 'settings') {
            animateVisibleSections([settingsSection]);
        } else if (tab === 'about') {
            animateVisibleSections([aboutSection]);
            if (aboutSection) aboutSection.classList.add('active');
        }
    }

    // 1. Navigation Tab Switching
    navItems.forEach(item => {
        item.addEventListener('click', (e) => {
            e.preventDefault();
            const tab = item.getAttribute('data-tab');
            navigateToTab(tab);
        });
    });

    // 2. Mode Cards Switching
    modeCards.forEach(card => {
        card.addEventListener('click', () => {
            const mode = card.getAttribute('data-mode');
            switchMode(mode);
        });
    });

    function switchMode(mode) {
        currentMode = mode;
        if (welcomeSection) welcomeSection.classList.remove('active');
        if (mode === 'manual') {
            manualWorkspace.classList.remove('hidden');
            automaticWorkspace.classList.add('hidden');
            if (prefCategoryWrapper) prefCategoryWrapper.style.display = 'none';
            document.querySelector('[data-mode="manual"]')?.classList.add('active');
            document.querySelector('[data-mode="automatic"]')?.classList.remove('active');
        } else {
            manualWorkspace.classList.add('hidden');
            automaticWorkspace.classList.remove('hidden');
            if (prefCategoryWrapper) prefCategoryWrapper.style.display = 'flex';
            document.querySelector('[data-mode="manual"]')?.classList.remove('active');
            document.querySelector('[data-mode="automatic"]')?.classList.add('active');
        }
    }

    // Category Card Selection & Dropdown Sync
    categoryCards.forEach(card => {
        card.addEventListener('click', () => {
            categoryCards.forEach(c => c.classList.remove('active'));
            card.classList.add('active');
            const selectedCat = card.getAttribute('data-category');
            if (prefCategory) {
                prefCategory.value = selectedCat;
            }
        });
    });

    if (prefCategory) {
        prefCategory.addEventListener('change', () => {
            const selectedCat = prefCategory.value;
            categoryCards.forEach(card => {
                card.classList.toggle('active', card.getAttribute('data-category') === selectedCat);
            });
        });
    }

    // 3. Language & Voice Dropdown Integration
    prefLanguage.addEventListener('change', () => {
        populateVoices(prefLanguage.value);
    });

    function populateVoices(language) {
        prefVoice.innerHTML = '';
        const voices = VOICES_MAP[language] || [];
        voices.forEach(voice => {
            const option = document.createElement('option');
            option.value = voice.value;
            option.textContent = voice.name;
            prefVoice.appendChild(option);
        });
    }

    // 4. Load & Render Headlines
    function renderHeadlines() {
        const container = document.getElementById('headlines-container');
        if (!allHeadlines.length) {
            container.innerHTML = '<div class="headline-skeleton">No headlines collected yet.</div>';
            return;
        }

        container.innerHTML = '';
        const itemsToShow = showAllHeadlines ? allHeadlines : allHeadlines.slice(0, 5);
        itemsToShow.forEach((art) => {
            const card = document.createElement('div');
            card.className = 'headline-card';
            const fallbackImg = 'https://images.unsplash.com/photo-1495020689067-958852a6565d?w=150';
            card.innerHTML = `
                <img class="headline-img" src="${escapeHtml(art.image || fallbackImg)}" alt="News Image">
                <div class="headline-content">
                    <div class="headline-meta">
                        <span class="headline-category">${escapeHtml(art.category)}</span>
                        <span>&bull;</span>
                        <span>${escapeHtml(art.source)}</span>
                        <span>&bull;</span>
                        <span>${escapeHtml(art.publishedAt)}</span>
                    </div>
                    <h4 class="headline-title">${escapeHtml(art.title)}</h4>
                </div>
            `;
            card.addEventListener('click', () => {
                if (currentMode !== 'manual') {
                    switchMode('manual');
                }
                newsTextarea.value = `${art.title || ''}\n\n${art.description || ''}`.trim();
                newsTextarea.focus();
            });
            container.appendChild(card);
        });
    }

    async function loadHeadlines() {
        const container = document.getElementById('headlines-container');
        try {
            const res = await fetch('/api/headlines');
            if (!res.ok) throw new Error('Failed to fetch headlines');
            allHeadlines = await res.json();
            renderHeadlines();
        } catch (e) {
            console.error(e);
            container.innerHTML = '<div class="headline-skeleton">Failed to load headlines.</div>';
        }
    }

    if (viewAllHeadlinesBtn) {
        viewAllHeadlinesBtn.addEventListener('click', (e) => {
            e.preventDefault();
            showAllHeadlines = !showAllHeadlines;
            viewAllHeadlinesBtn.textContent = showAllHeadlines ? 'Show Less' : 'View All';
            renderHeadlines();
        });
    }

    // 5. Bookmarks & Podcasts Helpers
    function buildPodcastCard(pod, isBookmarkView = false) {
        const isPlaying = currentPlayingFile === pod.filename;
        const isBookmarked = bookmarkedPodcasts.some(b => b.filename === pod.filename);
        const card = document.createElement('div');
        card.className = `podcast-card ${isPlaying ? 'playing' : ''}`;
        card.innerHTML = `
            <div class="podcast-left">
                <div class="podcast-play-btn" data-url="${escapeHtml(pod.url)}" data-filename="${escapeHtml(pod.filename)}">
                    <i data-lucide="${isPlaying && !audioEl.paused ? 'pause' : 'play'}"></i>
                </div>
                <div class="podcast-info">
                    <h4 class="podcast-title">${escapeHtml(pod.category)} News Podcast - ${escapeHtml(pod.language)}</h4>
                    <p class="podcast-meta">${escapeHtml(pod.date)}</p>
                </div>
            </div>
            <div class="podcast-actions">
                <a href="${escapeHtml(pod.url)}" download="${escapeHtml(pod.filename)}" class="podcast-action-btn" title="Download Audio">
                    <i data-lucide="download"></i>
                </a>
                <button class="podcast-action-btn favorite-podcast-btn ${isBookmarked || isBookmarkView ? 'active' : ''}" title="${isBookmarkView ? 'Remove Bookmark' : 'Bookmark'}">
                    <i data-lucide="bookmark"></i>
                </button>
            </div>
        `;

        card.querySelector('.podcast-play-btn').addEventListener('click', (e) => {
            e.stopPropagation();
            playPodcast(pod);
        });

        card.querySelector('.favorite-podcast-btn').addEventListener('click', (e) => {
            e.stopPropagation();
            toggleBookmark(pod);
        });

        return card;
    }

    function renderPodcastList(container, items, emptyMessage) {
        if (!container) return;
        if (!items.length) {
            container.innerHTML = `<div class="podcast-skeleton">${escapeHtml(emptyMessage)}</div>`;
            return;
        }
        container.innerHTML = '';
        items.forEach(pod => container.appendChild(buildPodcastCard(pod)));
        safeCreateIcons();
    }

    function renderRecentPodcasts() {
        const container = document.getElementById('podcasts-container');
        const items = showAllPodcasts ? generatedPodcasts : generatedPodcasts.slice(0, 5);
        renderPodcastList(container, items, 'No podcasts generated yet. Set preferences and click Generate!');
    }

    function renderHistory() {
        const container = document.getElementById('history-container');
        renderPodcastList(container, generatedPodcasts, 'No podcasts generated yet.');
    }

    async function loadBookmarks() {
        try {
            const res = await fetch('/api/bookmarks');
            if (res.ok) {
                bookmarkedPodcasts = await res.json();
            }
        } catch (e) {
            console.error('Failed to load bookmarks:', e);
        }
        renderBookmarks();
        updateFavoritePlayerButton();
    }

    async function loadPodcasts() {
        const container = document.getElementById('podcasts-container');
        try {
            const res = await fetch('/api/podcasts');
            if (!res.ok) throw new Error('Failed to fetch podcasts');
            generatedPodcasts = await res.json();
            renderRecentPodcasts();
            renderHistory();
            renderBookmarks();
        } catch (e) {
            console.error(e);
            container.innerHTML = '<div class="podcast-skeleton">Failed to load podcast library.</div>';
        }
    }

    if (viewAllPodcastsBtn) {
        viewAllPodcastsBtn.addEventListener('click', (e) => {
            e.preventDefault();
            showAllPodcasts = !showAllPodcasts;
            viewAllPodcastsBtn.textContent = showAllPodcasts ? 'Show Less' : 'View All';
            renderRecentPodcasts();
        });
    }

    async function toggleBookmark(pod) {
        try {
            const res = await fetch('/api/bookmarks/toggle', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ filename: pod.filename })
            });
            const data = await res.json();
            if (res.ok && data.success) {
                bookmarkedPodcasts = data.bookmarks || [];
                renderRecentPodcasts();
                renderHistory();
                renderBookmarks();
                updateFavoritePlayerButton();
                showToast(data.action === 'added' ? 'Podcast bookmarked' : 'Bookmark removed');
                return;
            }
        } catch (e) {
            console.error('Bookmark toggle failed:', e);
        }
        showToast('Could not update bookmark');
    }

    function renderBookmarks() {
        const bContainer = document.getElementById('bookmarks-container');
        if (!bContainer) return;

        if (bookmarkedPodcasts.length === 0) {
            bContainer.innerHTML = '<div class="podcast-skeleton">No bookmarked podcasts yet. Click the bookmark icon on any podcast to save it!</div>';
            return;
        }

        bContainer.innerHTML = '';
        bookmarkedPodcasts.forEach((pod) => {
            bContainer.appendChild(buildPodcastCard(pod, true));
        });
        safeCreateIcons();
    }

    function updateFavoritePlayerButton() {
        if (!favoriteBtn) return;
        const isBookmarked = currentPlayingFile && bookmarkedPodcasts.some(b => b.filename === currentPlayingFile);
        favoriteBtn.classList.toggle('active', Boolean(isBookmarked));
    }

    // Play Podcast Function
    function playPodcast(pod) {
        if (currentPlayingFile === pod.filename) {
            if (audioEl.paused) {
                audioEl.play();
            } else {
                audioEl.pause();
            }
            return;
        }

        currentPlayingFile = pod.filename;
        currentPlayingIndex = generatedPodcasts.findIndex(p => p.filename === pod.filename);
        audioEl.src = pod.url;
        audioEl.load();
        audioEl.play();

        playerTitle.textContent = `${pod.category} News Podcast`;
        playerStatus.textContent = `${pod.language} Voice | Playing`;

        updateFavoritePlayerButton();
        updatePodcastListUI();
    }

    function updatePodcastListUI() {
        document.querySelectorAll('.podcast-card').forEach(card => {
            const playBtn = card.querySelector('.podcast-play-btn');
            const file = playBtn.getAttribute('data-filename');

            if (file === currentPlayingFile) {
                card.classList.add('playing');
                playBtn.innerHTML = audioEl.paused ? '<i data-lucide="play"></i>' : '<i data-lucide="pause"></i>';
            } else {
                card.classList.remove('playing');
                playBtn.innerHTML = '<i data-lucide="play"></i>';
            }
        });

        if (audioEl.paused) {
            btnPlayPause.innerHTML = '<i data-lucide="play"></i>';
            miniVisualizer.classList.add('paused');
        } else {
            btnPlayPause.innerHTML = '<i data-lucide="pause"></i>';
            miniVisualizer.classList.remove('paused');
        }
        safeCreateIcons();
    }

    // 6. Generate Podcast Button Action
    btnGenerate.addEventListener('click', async () => {
        const language = prefLanguage.value;
        const selectedOpt = prefLanguage.options[prefLanguage.selectedIndex];
        const lang_code = selectedOpt.getAttribute('data-code');
        const selectedCategory = prefCategory ? prefCategory.value : 'General';
        const category = currentMode === 'automatic' ? selectedCategory : 'General';
        const voice = prefVoice.value;

        const bodyData = { language, lang_code, category, voice };
        let url = '';

        if (currentMode === 'manual') {
            const text = newsTextarea.value.trim();
            if (!text) {
                showToast('Please paste some news article text first.');
                return;
            }
            bodyData.text = text;
            url = '/api/generate/manual';
            loadingText.textContent = "Analyzing Article...";
            loadingDesc.textContent = "Running word frequency algorithms, category detector, and generating podcast script...";
        } else {
            url = '/api/generate/automatic';
            loadingText.textContent = `Collecting ${category} News...`;
            loadingDesc.textContent = `Fetching ${category} news updates from global headlines database, summarizing content, and rendering audio...`;
        }

        loadingOverlay.classList.remove('hidden');

        try {
            const res = await fetch(url, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(bodyData)
            });
            const data = await res.json();

            if (res.ok && data.success) {
                await loadPodcasts();
                if (currentMode === 'manual') {
                    newsTextarea.value = '';
                }
                const target = generatedPodcasts.find(p => p.filename === data.filename) || generatedPodcasts[0];
                if (target) {
                    playPodcast(target);
                }
                showToast('Podcast generated successfully!');
            } else {
                alert(`Error: ${data.detail || data.error || 'Failed to generate podcast'}`);
            }
        } catch (e) {
            console.error(e);
            alert("Connection error while communicating with generator service.");
        } finally {
            loadingOverlay.classList.add('hidden');
        }
    });

    // 7. Bottom Player Custom Handles
    btnPlayPause.addEventListener('click', () => {
        if (!audioEl.src) return;
        if (audioEl.paused) {
            audioEl.play();
        } else {
            audioEl.pause();
        }
    });

    audioEl.addEventListener('play', updatePodcastListUI);
    audioEl.addEventListener('pause', updatePodcastListUI);

    audioEl.addEventListener('timeupdate', () => {
        const cur = audioEl.currentTime;
        const dur = audioEl.duration || 0;
        const percent = dur > 0 ? (cur / dur) * 100 : 0;
        progressFill.style.width = `${percent}%`;
        progressThumb.style.left = `${percent}%`;
        currentTimeEl.textContent = formatTime(cur);
        totalTimeEl.textContent = formatTime(dur);
    });

    function formatTime(secs) {
        if (isNaN(secs)) return "00:00";
        const m = Math.floor(secs / 60).toString().padStart(2, '0');
        const s = Math.floor(secs % 60).toString().padStart(2, '0');
        return `${m}:${s}`;
    }

    progressTrack.addEventListener('click', (e) => {
        if (!audioEl.src || !audioEl.duration || isNaN(audioEl.duration)) return;
        const rect = progressTrack.getBoundingClientRect();
        const percentage = Math.min(1, Math.max(0, (e.clientX - rect.left) / rect.width));
        audioEl.currentTime = percentage * audioEl.duration;
    });

    function updateVolumeIcon(vol, muted) {
        if (muted || vol === 0) {
            btnMute.innerHTML = '<i data-lucide="volume-x"></i>';
        } else if (vol < 0.5) {
            btnMute.innerHTML = '<i data-lucide="volume-1"></i>';
        } else {
            btnMute.innerHTML = '<i data-lucide="volume-2"></i>';
        }
        safeCreateIcons();
    }

    volumeTrack.addEventListener('click', (e) => {
        const rect = volumeTrack.getBoundingClientRect();
        let percentage = (e.clientX - rect.left) / rect.width;
        percentage = Math.min(1, Math.max(0, percentage));

        audioEl.muted = false;
        audioEl.volume = percentage;
        volumeFill.style.width = `${percentage * 100}%`;
        updateVolumeIcon(percentage, false);
    });

    btnMute.addEventListener('click', () => {
        audioEl.muted = !audioEl.muted;
        volumeFill.style.width = audioEl.muted ? '0%' : `${audioEl.volume * 100}%`;
        updateVolumeIcon(audioEl.volume, audioEl.muted);
    });

    const btnPrev = document.getElementById('player-prev');
    const btnNext = document.getElementById('player-next');

    btnPrev.addEventListener('click', () => {
        if (generatedPodcasts.length === 0) return;
        let prevIndex = currentPlayingIndex - 1;
        if (prevIndex < 0) prevIndex = generatedPodcasts.length - 1;
        playPodcast(generatedPodcasts[prevIndex]);
    });

    btnNext.addEventListener('click', () => {
        if (generatedPodcasts.length === 0) return;
        let nextIndex = currentPlayingIndex + 1;
        if (nextIndex >= generatedPodcasts.length) nextIndex = 0;
        playPodcast(generatedPodcasts[nextIndex]);
    });

    audioEl.addEventListener('ended', () => {
        if (generatedPodcasts.length === 0) return;
        const nextIndex = currentPlayingIndex + 1;
        if (nextIndex < generatedPodcasts.length) {
            playPodcast(generatedPodcasts[nextIndex]);
        } else {
            playerStatus.textContent = 'Playlist ended';
            miniVisualizer.classList.add('paused');
            btnPlayPause.innerHTML = '<i data-lucide="play"></i>';
            safeCreateIcons();
        }
    });

    if (favoriteBtn) {
        favoriteBtn.addEventListener('click', () => {
            if (!currentPlayingFile) {
                showToast('Select a podcast to bookmark.');
                return;
            }
            const currentPod = generatedPodcasts.find(p => p.filename === currentPlayingFile)
                || bookmarkedPodcasts.find(p => p.filename === currentPlayingFile);
            if (currentPod) {
                toggleBookmark(currentPod);
            }
        });
    }

    if (notificationBtn) {
        notificationBtn.addEventListener('click', () => {
            showToast(`${allHeadlines.length} headlines loaded, ${generatedPodcasts.length} podcasts ready.`);
        });
    }

    // Settings Persistence
    function applySavedSettings() {
        const savedMode = localStorage.getItem('newsPodDefaultMode') || 'manual';
        const savedLang = localStorage.getItem('newsPodDefaultLanguage') || 'Telugu';

        if (settingDefaultMode) settingDefaultMode.value = savedMode;
        if (settingDefaultLanguage) settingDefaultLanguage.value = savedLang;

        prefLanguage.value = savedLang;
        populateVoices(savedLang);
        switchMode(savedMode);
    }

    if (btnSaveSettings) {
        btnSaveSettings.addEventListener('click', () => {
            const modeVal = settingDefaultMode.value;
            const langVal = settingDefaultLanguage.value;
            localStorage.setItem('newsPodDefaultMode', modeVal);
            localStorage.setItem('newsPodDefaultLanguage', langVal);

            prefLanguage.value = langVal;
            populateVoices(langVal);
            switchMode(modeVal);
            showToast('Default settings saved!');
        });
    }

    // Global Search Functionality
    const searchInput = document.getElementById('main-search-input');
    if (searchInput) {
        searchInput.addEventListener('input', (e) => {
            const term = e.target.value.trim().toLowerCase();

            document.querySelectorAll('.headline-card').forEach(card => {
                const text = card.textContent.toLowerCase();
                card.style.display = (term === '' || text.includes(term)) ? 'flex' : 'none';
            });

            document.querySelectorAll('.podcast-card').forEach(card => {
                const text = card.textContent.toLowerCase();
                card.style.display = (term === '' || text.includes(term)) ? 'flex' : 'none';
            });

            if (term.length === 1 && feedGridSection && !feedGridSection.classList.contains('hidden')) {
                feedGridSection.scrollIntoView({ behavior: 'smooth' });
            }
        });
    }

    // Startup Init
    if (welcomeSection) welcomeSection.classList.add('active');
    applySavedSettings();
    loadHeadlines();
    loadBookmarks();
    loadPodcasts();
});
