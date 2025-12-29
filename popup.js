document.getElementById("startBtn").addEventListener("click", async () => {
    let [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  
    // Inject the cleaner function
    chrome.scripting.executeScript({
      target: { tabId: tab.id },
      function: runCleaner,
    });
});

document.getElementById("stopBtn").addEventListener("click", async () => {
    let [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    // Reloading the page is the cleanest way to stop the loop
    chrome.tabs.reload(tab.id);
});

// ==========================================
// THE WORKING SCRIPT LOGIC
// ==========================================
async function runCleaner() {
    console.log("Extension Started: cleanTwitterFixed logic running...");

    const delay = (ms) => new Promise(resolve => setTimeout(resolve, ms));

    while (true) {
        // 1. Find the first visible tweet
        const tweet = document.querySelector('[data-testid="tweet"]');

        if (!tweet) {
            console.log("No tweets found. Scrolling...");
            window.scrollBy(0, 300);
            await delay(4000);
            continue;
        }

        // Scroll into view
        tweet.scrollIntoView({ behavior: 'smooth', block: 'center' });
        await delay(1000);

        // --- RETWEET LOGIC (Green Button) ---
        const unretweetBtn = tweet.querySelector('[data-testid="unretweet"]');

        if (unretweetBtn) {
            console.log("Found Green Retweet Button.");
            
            // VISUAL DEBUG: Purple Border
            unretweetBtn.style.border = "4px solid purple";
            await delay(500); 

            unretweetBtn.click();
            await delay(1500); // Wait for menu

            // Find "Undo repost" (Case Insensitive)
            const menuItems = Array.from(document.querySelectorAll('[role="menuitem"]'));
            const undoOption = menuItems.find(el => el.innerText.toLowerCase().includes('undo repost'));

            if (undoOption) {
                console.log("Found 'Undo repost' option.");
                
                // VISUAL DEBUG: Yellow Highlight
                undoOption.style.backgroundColor = "yellow";
                await delay(500);

                undoOption.click();
                
                // Wait for potential confirmation or server process
                await delay(2000);
                const confirm = document.querySelector('[data-testid="confirmationSheetConfirm"]');
                if (confirm) confirm.click();

                await delay(3000); // Safety wait
            } else {
                document.body.click(); // Close menu
            }
        } 

        // --- NORMAL TWEET LOGIC (Three Dots) ---
        else {
            const moreBtn = tweet.querySelector('[data-testid="caret"]');
            if (moreBtn) {
                moreBtn.click();
                await delay(1500);

                const menuItems = Array.from(document.querySelectorAll('[role="menuitem"]'));
                const deleteOption = menuItems.find(el => el.innerText.includes('Delete'));

                if (deleteOption) {
                    deleteOption.style.backgroundColor = "red"; // Visual Debug
                    await delay(500);
                    deleteOption.click();
                    
                    await delay(1500);
                    const confirm = document.querySelector('[data-testid="confirmationSheetConfirm"]');
                    if (confirm) {
                        confirm.click();
                        await delay(5000); // Wait for server
                    }
                } else {
                    document.body.click(); // Close menu
                }
            }
        }

        // Remove from view to prevent loops
        tweet.remove();
        
        // Loop delay
        await delay(3000);
    }
}