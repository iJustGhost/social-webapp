<script>
    import { goto } from '$app/navigation';
    import { onMount, onDestroy } from 'svelte';
    import { contactsService, authService, messagesService } from '$lib/api';

    // --- State ---
    let contacts = $state([]);
    let messages = $state([]);
    let loading = $state(true);
    
    // Chat State
    let selectedContact = $state(null);
    let newMessageText = $state("");
    
    // User Info
    let currentUsername = $state("");
    let myUserId = $state("");

    // Intervals
    let messageInterval;

    // Refs for scrolling
    let messageContainer;

    onMount(async () => {
        if (!authService.isAuthenticated()) {
            goto('/');
            return;
        }

        // Load User Info safely
        currentUsername = authService.getCurrentUser();
        myUserId = authService.getCurrentUserId();

        // Load Initial Contacts
        await fetchContacts();

        // Start Polling
        messageInterval = setInterval(checkForNewMessages, 2000);
    });

    onDestroy(() => {
        clearInterval(messageInterval);
    });

    async function fetchContacts() {
        try {
            contacts = await contactsService.getContacts();
        } catch (err) {
            console.error("Failed to load contacts", err);
        }
    }

	async function selectContact(contact) {
        if (selectedContact?.id === contact.id) return;

        selectedContact = contact;
        messages = []; 
        await loadMessagesForContact(contact.userId);
    }

    async function loadMessagesForContact(contactId) {
        try {
            messages = await messagesService.getConversation(contactId);
            scrollToBottom();
        } catch (err) {
            console.error("Failed to load messages", err);
        }
    }

    async function checkForNewMessages() {
        if (selectedContact) {
            try {
                // FIX: Use selectedContact.userId, not .id
                const freshMessages = await messagesService.getConversation(selectedContact.userId); 
                
                // Only update if there are actually new messages (prevents UI jumping)
                if (freshMessages.length !== messages.length) {
                    messages = freshMessages;
                    scrollToBottom();
                }
            } catch (err) {
                // Ignore network errors during polling
            }
        }
    }

    async function addContactPrompt() {
        const usernameToAdd = window.prompt("Enter username to add:");
        if (!usernameToAdd) return; // User cancelled

        try {
            await contactsService.addContact(usernameToAdd);
            alert("Contact added!");
            await fetchContacts();
        } catch (err) {
            alert("Error adding contact: " + err.message);
        }
    }

    async function deleteContact(e, contact) {
        e.stopPropagation(); 

        if (!confirm(`Remove ${contact.username} from contacts?`)) return;

        try {
            // FIX: Use contact.id (lowercase) to delete the database row
            await contactsService.removeContact(contact.id); // <--- lowercase 'i'
            
            if (selectedContact?.id === contact.id) {
                selectedContact = null;
                messages = [];
            }

            await fetchContacts();
        } catch (err) {
            alert("Could not delete contact. Error: " + err.message);
            console.error(err);
        }
    }

    async function handleSend() {
        if (!newMessageText.trim() || !selectedContact) return;

        const textToSend = newMessageText;
        newMessageText = ""; 

        try {
            // FIX: Use selectedContact.userId (lowercase)
            await messagesService.send(selectedContact.userId, textToSend); 
            
            // Refresh to show our message
            await loadMessagesForContact(selectedContact.userId);
        } catch (err) {
            alert("Failed to send message");
            newMessageText = textToSend; // Restore text on error
        }
    }

    function scrollToBottom() {
        setTimeout(() => {
            if (messageContainer) {
                messageContainer.scrollTop = messageContainer.scrollHeight;
            }
        }, 50);
    }

    function handleLogout() {
        authService.logout();
        goto("/");
    }

    function microblog() {
        goto('/microblog');
    }
</script>

<div class="flex h-screen overflow-hidden">
    
    <!-- --- SIDEBAR (CONTACTS) --- -->
    <div class="flex w-1/3 flex-col border-r-2 border-mist-600 bg-mist-950 h-screen">
        
        <!-- User Overview with Add Button -->
        <div class="user-overview m-4 flex items-center justify-between">
            <div class="flex items-center">
                <!-- Your requested text-4xl size -->
                <p class="current-username ml-4 text-white font-bold text-4xl">{currentUsername || "Loading..."}</p>
            </div>
            
            <div class="flex items-center">
				<button 
                onclick={addContactPrompt}
                class="bg-gray-600 p-2 mx-2 hover:bg-gray-500 text-white rounded-full flex items-center justify-center font-bold text-2xl transition"
                title="Add Contact"
            >
                +
            </button>

			<button 
                onclick={microblog}
                class="bg-gray-600 hover:bg-gray-500 text-white p-3 rounded-2xl flex items-center justify-center font-bold text-lg transition"
                title="BLog"
            >
                Blog
            </button>
			</div>
            
        </div>
        
        <div class="contacts flex-1 overflow-y-auto px-2">
            {#each contacts as contact (contact.id)}
                <div 
                    class="contacts-btn w-full cursor-pointer mb-2 group" 
                    onclick={() => selectContact(contact)}
                >
                    <div class="contact-entry flex items-center justify-between bg-gray-900 p-2 rounded-lg group-hover:bg-gray-800 transition">
                        <p class="current-contact ml-4 text-2xl text-gray-200">{contact.username}</p>
                        <button 
                            onclick={(e) => deleteContact(e, contact)}
                            class="text-red-500 hover:text-red-400 font-bold px-2 py-1 rounded hover:bg-red-900/30"
                        >
                            ×
                        </button>
                    </div>
                </div>
            {/each}
        </div>
    </div>

    <!-- --- MAIN CHAT AREA --- -->
    <div class="flex w-2/3 flex-col h-screen bg-mist-900">
        
        <!-- Chat Header -->
        <div class="contact-entry mb-4 flex items-center justify-between bg-mist-950 p-4 border-b border-mist-800">
            <div class="flex items-center">
                <p class="current-contact ml-4 text-lg text-white">
                    {selectedContact ? selectedContact.username : "Select a contact"}
                </p>
            </div>
            <button class="bg-gray-600 px-6 py-2 rounded-3xl cursor-pointer text-white hover:bg-red-600 transition" onclick={handleLogout}>
                Logout
            </button>
        </div>

        <!-- Messages Area -->
        <div class="flex flex-1 flex-col overflow-y-auto p-4" bind:this={messageContainer}>
            
            {#if selectedContact && messages.length === 0}
                <p class="text-center text-gray-500 mt-10">No messages yet. Say hello!</p>
            {/if}
            
            {#if !selectedContact}
                <p class="text-center text-gray-500 mt-10">Select a contact to start chatting.</p>
            {/if}
            
            {#each messages as msg (msg.id)}
                <div class="flex w-full mb-4 {msg.senderId == myUserId ? 'justify-end' : 'justify-start'}">
                    
                    <div class="flex flex-col {msg.senderId == myUserId ? 'items-end' : 'items-start'} max-w-[70%]">
                        
                        <p class="text-xs text-gray-400 mb-1">
                            {msg.senderName}
                        </p>
                        
                        <!-- Bubble -->
                        <p class="p-3 break-words bg-gray-800 text-white
                            {msg.senderId == myUserId 
                                ? 'rounded-tl-2xl rounded-tr-none rounded-b-2xl' 
                                : 'rounded-tl-none rounded-tr-2xl rounded-b-2xl'}">
                            {msg.content}
                        </p>
                    </div>
                </div>
            {/each}
        </div>

        <!-- Input Area -->
        <div class="flex items-center bg-mist-950 p-4 border-t border-mist-800">
            <input
                type="text"
                bind:value={newMessageText}
                onkeydown={(e) => e.key === 'Enter' && handleSend()}
                placeholder="Type your message here..."
                class="flex-1 bg-gray-800 text-white p-3 rounded-full outline-none focus:ring-2 focus:ring-blue-500"
            />
            <button 
                onclick={handleSend} 
                disabled={!newMessageText.trim() || !selectedContact}
                class="ml-4 bg-blue-600 text-white p-3 rounded-full disabled:opacity-50 disabled:cursor-not-allowed hover:bg-blue-700 transition"
            >
                Send
            </button>
        </div>

    </div>
</div>