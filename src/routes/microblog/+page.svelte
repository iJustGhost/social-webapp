<script>
    import { goto } from '$app/navigation';
    import { onMount } from 'svelte';
    import { blogService, authService } from '$lib/api.js';

    let posts = $state([]);
    let newPostContent = $state("");
    let currentUsername = $state("");
    let isLoading = false;

    onMount(async () => {
        if (!authService.isAuthenticated()) {
            goto('/');
            return;
        }
        
        currentUsername = authService.getCurrentUser();
        await loadFeed();
    });

    async function loadFeed() {
        try {
            posts = await blogService.getFeed();
        } catch (err) {
            console.error("Failed to load feed", err);
        }
    }

    async function handlePost() {
        if (!newPostContent.trim()) return;

        isLoading = true;
        try {
            await blogService.createPost(newPostContent);
            newPostContent = "";
            await loadFeed(); // Refresh feed to show new post
        } catch (err) {
            alert("Failed to post: " + err.message);
        } finally {
            isLoading = false;
        }
    }

    function goToChat() {
        goto('/');
    }

    function formatDate(dateString) {
        const options = { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' };
        return new Date(dateString).toLocaleDateString('en-US', options);
    }
</script>

<div class="min-h-screen bg-mist-950 text-white flex flex-col items-center pb-20">
    
    <!-- Header -->
    <div class="w-full max-w-2xl p-4 border-b border-mist-800 flex items-center justify-between sticky top-0 bg-mist-950/95 backdrop-blur z-10">
        <div>
            <p class="text-2xl font-bold">Ghost Network</p>
            <p class="text-sm text-gray-400">Microblog</p>
        </div>
        <button 
            onclick={goToChat}
            class="bg-gray-600 hover:bg-gray-500 text-white px-6 py-2 rounded-3xl cursor-pointer transition"
        >
            Back to Chat
        </button>
    </div>

    <!-- Create Post Section -->
    <div class="w-full max-w-2xl p-4 mt-4">
        <div class="bg-mist-900 rounded-2xl p-4 border border-mist-800">
            <p class="text-xl mb-2 text-blue-400">{currentUsername}</p>
            <textarea 
                bind:value={newPostContent}
                placeholder="What's on your mind?" 
                class="w-full bg-mist-950 text-white text-lg outline-none resize-none placeholder-gray-500 p-2 rounded-lg focus:ring-1 focus:ring-blue-500"
                rows="3"
            ></textarea>
            
            <div class="flex justify-end mt-2">
                <button 
                    onclick={handlePost}
                    disabled={!newPostContent.trim() || isLoading}
                    class="bg-blue-600 hover:bg-blue-500 disabled:opacity-50 disabled:cursor-not-allowed text-white px-6 py-2 rounded-3xl cursor-pointer transition"
                >
                    {isLoading ? "Posting..." : "Post"}
                </button>
            </div>
        </div>
    </div>

    <!-- Feed Section -->
    <div class="w-full max-w-2xl p-4">
        {#if posts.length === 0}
            <div class="text-center text-gray-500 mt-10">
                <p>No posts yet.</p>
                <p class="text-sm">Add a friend and post something to get started!</p>
            </div>
        {:else}
            {#each posts as post (post.id)}
                <div class="bg-mist-900 rounded-2xl p-4 mb-4 hover:bg-mist-800 transition border border-mist-800">
                    
                    <!-- Author Header -->
                    <div class="flex justify-between items-start mb-2">
                        <div class="flex flex-col">
                            <p class="text-xl font-bold text-gray-100">
                                {post.authorName}
                            </p>
                            <p class="text-xs text-gray-400">
                                {formatDate(post.postedAt)}
                            </p>
                        </div>
                        
                        {#if post.isMyPost}
                            <span class="bg-blue-900/30 text-blue-400 text-xs px-2 py-1 rounded">You</span>
                        {/if}
                    </div>

                    <!-- Content -->
                    <p class="text-gray-200 text-lg leading-relaxed break-words">
                        {post.content}
                    </p>
                </div>
            {/each}
        {/if}
    </div>

</div>