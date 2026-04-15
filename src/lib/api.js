const safeLocalStorage = {
    getItem: (key) => {
        // Check if window (browser) exists
        if (typeof window !== 'undefined') {
            return window.localStorage.getItem(key);
        }
        return null;
    },
    setItem: (key, value) => {
        if (typeof window !== 'undefined') {
            window.localStorage.setItem(key, value);
        }
    },
    removeItem: (key) => {
        if (typeof window !== 'undefined') {
            window.localStorage.removeItem(key);
        }
    }
};

const API_URL = "https://localhost:7250/api"; 

// 2. Updated Token Logic to use Safe Storage
const getToken = () => safeLocalStorage.getItem('token');

const apiCall = async (endpoint, method = 'GET', body = null) => {
    const headers = {
        'Content-Type': 'application/json'
    };

    const token = getToken();
    if (token) {
        headers['Authorization'] = `Bearer ${token}`;
    }

    const config = {
        method,
        headers,
    };

    if (body) {
        config.body = JSON.stringify(body);
    }

    try {
        const response = await fetch(`${API_URL}${endpoint}`, config);
        
        if (!response.ok) {
            let errorMessage = "API Error";
            
            // --- FIX STARTS HERE ---
            let text = "";
            
            try {
                // 1. Read as Text first (this consumes the body)
                text = await response.text();
                
                // 2. Try to parse that text into JSON
                const json = JSON.parse(text);
                errorMessage = json.message || json.title || text;
            } catch (e) {
                // 3. If parsing fails, use the text we already read
                if (text) errorMessage = text;
            }
            // --- FIX ENDS HERE ---
            
            throw new Error(errorMessage);
        }

        if (response.status === 204) return null;

        return await response.json();
    } catch (error) {
        console.error("API Call Failed:", error);
        throw error;
    }
};

export const authService = {
    login: async (username, password) => {
        const data = await apiCall('/auth/login', 'POST', { username, password });
        
        if (data.token) {
            safeLocalStorage.setItem('token', data.token);
            safeLocalStorage.setItem('username', data.username);
            safeLocalStorage.setItem('userId', data.userId);
        }
        return data;
    },
    
    register: async (username, password) => {
        return await apiCall('/auth/register', 'POST', { username, password });
    },
    
    logout: () => {
        safeLocalStorage.removeItem('token');
        safeLocalStorage.removeItem('username');
        safeLocalStorage.removeItem('userId');
    },

    // Helper to get username for display
    getCurrentUser: () => {
        return safeLocalStorage.getItem('username');
    },

    // Helper to get ID for chat logic
    getCurrentUserId: () => {
        return safeLocalStorage.getItem('userId');
    },

    // Moved this INSIDE authService so your component works correctly
    isAuthenticated: () => {
        const token = safeLocalStorage.getItem('token');
        return !!token;
    }
};

export const contactsService = {
    getContacts: () => apiCall('/contacts'),
    addContact: (username) => apiCall(`/contacts/add?username=${username}`, 'POST'),
    removeContact: (id) => apiCall(`/contacts/${id}`, 'DELETE')
};

export const messagesService = {
    send: (recipientId, content) => apiCall('/messages/send', 'POST', { recipientId, content }),
    getConversation: (userId) => apiCall(`/messages/conversation/${userId}`)
};

export const blogService = {
    getFeed: () => apiCall('/blog/feed'),
    createPost: (content) => apiCall('/blog', 'POST', { content })
};