<script>
    import { goto } from '$app/navigation';
    import { onMount } from 'svelte';

    /** @type {import('./$types').PageProps} */
    let { data } = $props();

    import { authService } from '../lib/api.js';

    // These are reactive variables (Svelte Magic)
    let username = $state();
    let password = $state();
    let errorMessage = $state();
    let isLoading = $state(false);

    onMount(() => {
        console.log(authService.isAuthenticated())
        if (authService.isAuthenticated()) {
            goto('/messages');
            return;
        }
    });

    async function handleLogin() {
        // Reset error message
        errorMessage = "";
        isLoading = true;

        try {
            // Call the API function we created earlier
            await authService.login(username, password);
            goto("/messages"); 
        } catch (error) {
            console.error(error);
            errorMessage = "Login failed. Please check your username and password.";
        } finally {
            isLoading = false;
        }
    }

    // --- NEW REGISTER FUNCTION ---
    async function handleRegister() {
        errorMessage = "";
        isLoading = true;

        try {
            await authService.register(username, password);
            
            // Auto-login on success
            await authService.login(username, password);
            goto("/messages");

        } catch (error) {
            console.error(error);
            // --- CHANGE THIS LINE ---
            // This will show exactly what the C# server said
            errorMessage = error.message; 
        } finally {
            isLoading = false;
        }
    }
</script>

<div
    class="login absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 rounded-2xl bg-mist-950 p-8"
>
    <p class="text-3xl">Ghost Network</p>
    <p class="text-sm">The place where you can hide, to afterlife.</p>
    <div>
        <input type="text" name="username" id="username" placeholder="Username" class="my-4" bind:value={username}/>
        <input type="password" name="password" id="password" placeholder="Password" bind:value={password}/>
    </div>
    
    <p class="text-red-500 text-sm mb-2">{errorMessage}</p>

    <!-- Login Button -->
    <input type="button" value="Login" disabled={isLoading} class="mb-2 mt-4 w-full cursor-pointer rounded-3xl bg-gray-600 hover:bg-gray-500 p-2 text-white" onclick={handleLogin}/>
    
    <!-- Register Button (Added below) -->
    <input type="button" value="Register" disabled={isLoading} class="mt-2 w-full cursor-pointer rounded-3xl bg-gray-800 hover:bg-gray-700 p-2 text-white" onclick={handleRegister}/>
</div>