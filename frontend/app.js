const API_BASE_URL = (
    window.location.hostname === 'localhost' ||
    window.location.hostname === '127.0.0.1' ||
    window.location.hostname === '[::]' ||
    window.location.hostname === '::1' ||
    window.location.hostname.startsWith('192.168.') ||
    window.location.hostname.startsWith('10.') ||
    window.location.protocol === 'file:'
) ? 'http://localhost:8787' : 'https://feedback-aggregation.chidinmaigwegbe.workers.dev';

// DOM Elements
const uploadZone = document.getElementById('uploadZone');
const fileInput = document.getElementById('fileInput');
const uploadStatus = document.getElementById('uploadStatus');
const statsSection = document.getElementById('statsSection');
const chartsSection = document.getElementById('chartsSection');
const filtersSection = document.getElementById('filtersSection');
const feedbackSection = document.getElementById('feedbackSection');

// Chart instances
let sentimentChart = null;
let categoryChart = null;
let timelineChart = null;

// Upload Zone Event Listeners
uploadZone.addEventListener('click', () => fileInput.click());

uploadZone.addEventListener('dragover', (e) => {
    e.preventDefault();
    uploadZone.classList.add('drag-over');
});

uploadZone.addEventListener('dragleave', () => {
    uploadZone.classList.remove('drag-over');
});

uploadZone.addEventListener('drop', (e) => {
    e.preventDefault();
    uploadZone.classList.remove('drag-over');
    const file = e.dataTransfer.files[0];
    if (file) handleFileUpload(file);
});

fileInput.addEventListener('change', (e) => {
    const file = e.target.files[0];
    if (file) handleFileUpload(file);
});

// Load Sample Data Button
const loadSampleDataBtn = document.getElementById('loadSampleData');
loadSampleDataBtn.addEventListener('click', async () => {
    showStatus('loading', 'Clearing database... <span class="spinner"></span>');
    loadSampleDataBtn.disabled = true;

    try {
        // Clear existing data first
        await fetch(`${API_BASE_URL}/api/feedback`, {
            method: 'DELETE'
        });

        showStatus('loading', 'Loading sample data... <span class="spinner"></span>');

        // Fetch the comprehensive feedback data file
        const fileResponse = await fetch('./comprehensive-feedback-data.json');
        if (!fileResponse.ok) {
            throw new Error('Sample data file not found');
        }

        const sampleData = await fileResponse.json();

        // Upload sample data to API
        const uploadResponse = await fetch(`${API_BASE_URL}/api/upload`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify(sampleData),
        });

        const result = await uploadResponse.json();

        if (result.success) {
            showStatus('success',
                `✓ Successfully loaded ${result.processed} sample feedback entries!`
            );

            // Refresh dashboard data
            setTimeout(() => {
                loadDashboardData();
            }, 1000);
        } else {
            const processed = result.processed || 0;
            const failed = result.failed || 0;
            const total = result.total_records || 0;
            const errorMsg = result.error || 'Unknown error';

            showStatus('error',
                `✗ Load failed: ${errorMsg}${total > 0 ? ` (Processed: ${processed}/${total}, Failed: ${failed})` : ''}`
            );
        }
    } catch (error) {
        showStatus('error', `✗ Failed to load sample data: ${error.message}`);
    } finally {
        loadSampleDataBtn.disabled = false;
    }
});

// File Upload Handler
async function handleFileUpload(file) {
    if (!file.name.endsWith('.json')) {
        showStatus('error', 'Please upload a JSON file');
        return;
    }

    showStatus('loading', 'Processing file... <span class="spinner"></span>');

    const formData = new FormData();
    formData.append('file', file);

    try {
        const response = await fetch(`${API_BASE_URL}/api/upload`, {
            method: 'POST',
            body: formData,
        });

        const result = await response.json();

        if (result.success) {
            showStatus('success',
                `✓ Successfully processed ${result.processed} of ${result.total_records} records!`
            );

            // Refresh dashboard data
            setTimeout(() => {
                loadDashboardData();
            }, 1000);
        } else {
            const processed = result.processed || 0;
            const failed = result.failed || 0;
            const total = result.total_records || 0;
            const errorMsg = result.error || 'Unknown error';

            showStatus('error',
                `✗ Upload failed: ${errorMsg}${total > 0 ? ` (Processed: ${processed}/${total}, Failed: ${failed})` : ''}`
            );
        }
    } catch (error) {
        showStatus('error', `✗ Upload failed: ${error.message || 'Network error or invalid JSON'}`);
    }
}

// Show Status Message
function showStatus(type, message) {
    uploadStatus.style.display = 'block';
    uploadStatus.className = `upload-status ${type}`;
    uploadStatus.innerHTML = message;
}

// Load Dashboard Data
async function loadDashboardData() {
    try {
        // Fetch analytics
        const analyticsResponse = await fetch(`${API_BASE_URL}/api/analytics`);
        const analyticsData = await analyticsResponse.json();

        if (analyticsData.success) {
            updateStats(analyticsData.data);
            updateCharts(analyticsData.data);
        }

        // Fetch feedback list
        await loadFeedbackList();
    } catch (error) {
        console.error('Failed to load dashboard data:', error);
    }
}

// Update Stats Cards
function updateStats(data) {
    document.getElementById('totalFeedback').textContent = data.total_feedback;
    document.getElementById('positiveFeedback').textContent = data.sentiment_breakdown.positive;
    document.getElementById('negativeFeedback').textContent = data.sentiment_breakdown.negative;
    document.getElementById('neutralFeedback').textContent = data.sentiment_breakdown.neutral;
}

// Update Charts
function updateCharts(data) {
    // Sentiment Distribution Chart
    if (sentimentChart) sentimentChart.destroy();

    const sentimentCtx = document.getElementById('sentimentChart').getContext('2d');
    sentimentChart = new Chart(sentimentCtx, {
        type: 'doughnut',
        data: {
            labels: ['Positive', 'Negative', 'Neutral'],
            datasets: [{
                data: [
                    data.sentiment_breakdown.positive,
                    data.sentiment_breakdown.negative,
                    data.sentiment_breakdown.neutral
                ],
                backgroundColor: ['#10b981', '#ef4444', '#64748b'],
                borderWidth: 3,
                borderColor: '#151b2e'
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: true,
            plugins: {
                legend: {
                    position: 'bottom',
                    labels: {
                        padding: 15,
                        font: { size: 13 },
                        color: '#94a3b8'
                    }
                }
            }
        }
    });

    // Category Breakdown Chart
    if (categoryChart) categoryChart.destroy();

    const categoryCtx = document.getElementById('categoryChart').getContext('2d');
    const categories = Object.keys(data.category_breakdown);
    const categoryCounts = Object.values(data.category_breakdown);

    // Define colors for each category
    const categoryColors = {
        'bug': '#ef4444',
        'feature': '#3b82f6',
        'ux': '#10b981',
        'performance': '#f59e0b',
        'docs': '#06b6d4'
    };

    // Map colors based on category names
    const barColors = categories.map(cat => categoryColors[cat] || '#64748b');

    categoryChart = new Chart(categoryCtx, {
        type: 'bar',
        data: {
            labels: categories.map(c => c.toUpperCase()),
            datasets: [{
                label: 'Count',
                data: categoryCounts,
                backgroundColor: barColors,
                borderRadius: 6
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: true,
            plugins: {
                legend: { display: false }
            },
            scales: {
                x: {
                    ticks: { color: '#94a3b8' },
                    grid: { display: false }
                },
                y: {
                    beginAtZero: true,
                    ticks: { stepSize: 1, color: '#94a3b8' },
                    grid: { color: 'rgba(148, 163, 184, 0.1)' }
                }
            }
        }
    });

    // Timeline Chart
    if (timelineChart) timelineChart.destroy();

    const timelineCtx = document.getElementById('timelineChart').getContext('2d');
    // Sort by date ascending (oldest first)
    const timelineData = [...data.feedback_over_time].sort((a, b) =>
        new Date(a.date) - new Date(b.date)
    );

    // Only create chart if we have data
    if (timelineData.length > 0) {
        timelineChart = new Chart(timelineCtx, {
            type: 'line',
            data: {
                labels: timelineData.map(d => {
                    // Format date nicely
                    const date = new Date(d.date);
                    return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
                }),
                datasets: [{
                    label: 'Feedback',
                    data: timelineData.map(d => d.count),
                    borderColor: '#3b82f6',
                    backgroundColor: 'rgba(59, 130, 246, 0.15)',
                    fill: true,
                    tension: 0.3,
                    borderWidth: 2.5,
                    pointBackgroundColor: '#3b82f6',
                    pointBorderColor: '#151b2e',
                    pointBorderWidth: 2,
                    pointRadius: 5,
                    pointHoverRadius: 7,
                    pointHoverBackgroundColor: '#3b82f6',
                    pointHoverBorderColor: '#fff',
                    pointHoverBorderWidth: 2
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: true,
                interaction: {
                    intersect: false,
                    mode: 'index'
                },
                plugins: {
                    legend: {
                        display: false
                    },
                    tooltip: {
                        backgroundColor: '#151b2e',
                        titleColor: '#e2e8f0',
                        bodyColor: '#94a3b8',
                        borderColor: 'rgba(148, 163, 184, 0.2)',
                        borderWidth: 1,
                        padding: 12,
                        displayColors: false
                    }
                },
                scales: {
                    x: {
                        ticks: {
                            color: '#94a3b8',
                            font: { size: 11 }
                        },
                        grid: {
                            color: 'rgba(148, 163, 184, 0.05)',
                            drawBorder: false
                        }
                    },
                    y: {
                        beginAtZero: true,
                        ticks: {
                            stepSize: 1,
                            color: '#94a3b8',
                            font: { size: 11 }
                        },
                        grid: {
                            color: 'rgba(148, 163, 184, 0.1)',
                            drawBorder: false
                        }
                    }
                }
            }
        });
    }
}

// Load Feedback List
async function loadFeedbackList(filters = {}) {
    try {
        let url = `${API_BASE_URL}/api/feedback?limit=50`;

        if (filters.sentiment) url += `&sentiment=${filters.sentiment}`;
        if (filters.category) url += `&category=${filters.category}`;

        const response = await fetch(url);
        const data = await response.json();

        if (data.success) {
            displayFeedbackTable(data.data);
        }
    } catch (error) {
        console.error('Failed to load feedback list:', error);
    }
}

// Display Feedback Table
function displayFeedbackTable(feedbackList) {
    const tbody = document.getElementById('feedbackTableBody');

    if (feedbackList.length === 0) {
        tbody.innerHTML = '<tr><td colspan="6" class="empty-state">No feedback matches your filters</td></tr>';
        return;
    }

    tbody.innerHTML = feedbackList.map(feedback => `
        <tr>
            <td>${feedback.id}</td>
            <td>${feedback.user_name || 'Anonymous'}</td>
            <td>${truncateText(feedback.feedback_text, 100)}</td>
            <td>
                <span class="sentiment-badge ${feedback.sentiment || 'neutral'}">
                    ${feedback.sentiment || 'N/A'}
                </span>
            </td>
            <td>
                ${feedback.category ? `<span class="category-badge ${feedback.category}">${feedback.category}</span>` : 'N/A'}
            </td>
            <td>${formatDate(feedback.created_at)}</td>
        </tr>
    `).join('');
}

// Utility Functions
function truncateText(text, maxLength) {
    if (text.length <= maxLength) return text;
    return text.substring(0, maxLength) + '...';
}

function formatDate(dateString) {
    if (!dateString) return 'N/A';
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'short',
        day: 'numeric'
    });
}

// Filter Event Listeners
document.getElementById('sentimentFilter').addEventListener('change', applyFilters);
document.getElementById('categoryFilter').addEventListener('change', applyFilters);

document.getElementById('clearFilters').addEventListener('click', () => {
    document.getElementById('sentimentFilter').value = '';
    document.getElementById('categoryFilter').value = '';
    applyFilters();
});

document.getElementById('refreshData').addEventListener('click', loadDashboardData);

function applyFilters() {
    const filters = {
        sentiment: document.getElementById('sentimentFilter').value,
        category: document.getElementById('categoryFilter').value
    };
    loadFeedbackList(filters);
}

// Initialize - Dashboard starts empty, waiting for user action
async function initialize() {
    // Dashboard starts with empty/zero state visible
    // User must click "Load Sample Data" or upload a file to populate
    console.log('Dashboard ready. Load sample data or upload a JSON file to begin.');
}

// Chat functionality
const chatInput = document.getElementById('chatInput');
const chatSend = document.getElementById('chatSend');
const chatMessages = document.getElementById('chatMessages');

// Handle suggestion clicks
document.addEventListener('click', (e) => {
    if (e.target.closest('.suggestions li')) {
        const suggestion = e.target.closest('.suggestions li').textContent;
        chatInput.value = suggestion;
        chatInput.focus();
    }
});

// Send message on Enter key
chatInput.addEventListener('keypress', (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
        e.preventDefault();
        sendChatMessage();
    }
});

// Send message on button click
chatSend.addEventListener('click', sendChatMessage);

async function sendChatMessage() {
    const message = chatInput.value.trim();
    if (!message) return;

    // Add user message to chat
    addMessageToChat('user', message);
    chatInput.value = '';
    chatSend.disabled = true;

    // Add loading indicator
    const loadingId = addMessageToChat('assistant', '⏳ Analyzing data...');

    try {
        // Fetch current feedback data
        const feedbackResponse = await fetch(`${API_BASE_URL}/api/feedback?limit=100`);
        const feedbackData = await feedbackResponse.json();

        const analyticsResponse = await fetch(`${API_BASE_URL}/api/analytics`);
        const analyticsData = await analyticsResponse.json();

        // Call Workers AI chat endpoint
        const chatResponse = await fetch(`${API_BASE_URL}/api/chat`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({
                query: message,
                feedbackData: feedbackData.data || [],
                analytics: analyticsData.data || {}
            })
        });

        if (!chatResponse.ok) {
            throw new Error('Chat API request failed');
        }

        const result = await chatResponse.json();

        // Remove loading indicator
        removeMessage(loadingId);

        // Add AI response to chat
        addMessageToChat('assistant', result.answer || 'No response generated.');
    } catch (error) {
        console.error('Chat error:', error);
        // Remove loading indicator
        removeMessage(loadingId);
        addMessageToChat('assistant', 'Sorry, I encountered an error processing your request. Please try again.');
    } finally {
        chatSend.disabled = false;
    }
}

function addMessageToChat(role, content) {
    const messageDiv = document.createElement('div');
    const messageId = `msg-${Date.now()}-${Math.random()}`;
    messageDiv.id = messageId;
    messageDiv.className = `chat-message ${role}`;

    const avatar = document.createElement('div');
    avatar.className = 'message-avatar';
    avatar.textContent = role === 'user' ? 'You' : 'AI';

    const messageContent = document.createElement('div');
    messageContent.className = 'message-content';

    // Parse content as HTML if it contains HTML tags
    if (content.includes('<')) {
        messageContent.innerHTML = content;
    } else {
        const p = document.createElement('p');
        p.textContent = content;
        messageContent.appendChild(p);
    }

    messageDiv.appendChild(avatar);
    messageDiv.appendChild(messageContent);

    chatMessages.appendChild(messageDiv);
    chatMessages.scrollTop = chatMessages.scrollHeight;

    return messageId;
}

function removeMessage(messageId) {
    const messageElement = document.getElementById(messageId);
    if (messageElement) {
        messageElement.remove();
    }
}


// Chat sidebar toggle
const chatToggleBtn = document.getElementById('chatToggle');
const chatSidebar = document.getElementById('chatSection');
const chatCloseBtn = document.getElementById('chatClose');

function toggleChat(open) {
    if (open === undefined) {
        open = !chatSidebar.classList.contains('open');
    }

    chatSidebar.classList.toggle('open', open);
    chatToggleBtn.classList.toggle('active', open);

    // Auto-focus input when opening
    if (open) {
        setTimeout(() => {
            chatInput.focus();
        }, 300);
    }
}

chatToggleBtn.addEventListener('click', () => toggleChat());
chatCloseBtn.addEventListener('click', () => toggleChat(false));

// Close chat when clicking outside
document.addEventListener('click', (e) => {
    const isOpen = chatSidebar.classList.contains('open');
    if (isOpen &&
        !chatSidebar.contains(e.target) &&
        !chatToggleBtn.contains(e.target)) {
        toggleChat(false);
    }
});

// Run on page load
initialize();
