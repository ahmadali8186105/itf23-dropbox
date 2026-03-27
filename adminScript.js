// Firebase Configuration
const firebaseConfig = {
    apiKey: "AIzaSyDsCsjx2XxeiUnv2cunx-SGdD5onaiICrk",
    authDomain: "itf23-dropbox.firebaseapp.com",
    projectId: "itf23-dropbox",
    storageBucket: "itf23-dropbox.firebasestorage.app",
    messagingSenderId: "528067392578",
    appId: "1:528067392578:web:7101fd7bf1f858daf829db"
};

// Authorized Admin Emails
const authorizedEmails = [
    "ahmadchaudhary335@gmail.com",
    "rubinazulfiqar350@gmail.com"
];

// Initialize Firebase
firebase.initializeApp(firebaseConfig);
const auth = firebase.auth();
const db = firebase.database();

// DOM Elements
const loginScreen = document.getElementById("loginScreen");
const dashboardContent = document.getElementById("dashboardContent");
const googleLoginButton = document.getElementById("googleLoginButton");
const logoutButton = document.getElementById("logoutButton");
const adminEmailDisplay = document.getElementById("adminEmailDisplay");
const loginError = document.getElementById("loginError");

const navItems = document.querySelectorAll(".navItem");
const tabContents = document.querySelectorAll(".tabContent");

const messagesList = document.getElementById("messagesList");
const noMessages = document.getElementById("noMessages");
const searchInput = document.getElementById("searchInput");
const sortSelect = document.getElementById("sortSelect");
const selectAllCheckbox = document.getElementById("selectAllCheckbox");
const deleteSelectedButton = document.getElementById("deleteSelectedButton");
const selectedCount = document.getElementById("selectedCount");

const siteTitleInput = document.getElementById("siteTitleInput");
const siteDescriptionInput = document.getElementById("siteDescriptionInput");
const cooldownInput = document.getElementById("cooldownInput");
const saveSettingsButton = document.getElementById("saveSettingsButton");

// Global State
let allMessages = [];
let filteredMessages = [];
let selectedMessages = new Set();

// --- Auth Handling ---
googleLoginButton.addEventListener("click", () => {
    const provider = new firebase.auth.GoogleAuthProvider();
    auth.signInWithPopup(provider).catch((error) => {
        loginError.textContent = "Login failed: " + error.message;
        loginError.classList.remove("hidden");
    });
});

logoutButton.addEventListener("click", () => {
    auth.signOut();
});

auth.onAuthStateChanged((user) => {
    if (user) {
        if (authorizedEmails.includes(user.email)) {
            loginScreen.classList.add("hidden");
            dashboardContent.classList.remove("hidden");
            adminEmailDisplay.textContent = "Logged in as: " + user.email;
            loadMessages();
            loadSettings();
        } else {
            auth.signOut();
            loginError.textContent = "Access Denied: " + user.email + " is not an authorized admin.";
            loginError.classList.remove("hidden");
        }
    } else {
        loginScreen.classList.remove("hidden");
        dashboardContent.classList.add("hidden");
    }
});

// --- Tab Handling ---
navItems.forEach((btn) => {
    btn.addEventListener("click", () => {
        const tabId = btn.getAttribute("data-tab");
        
        navItems.forEach((b) => b.classList.remove("active"));
        btn.classList.add("active");

        tabContents.forEach((tab) => {
            if (tab.id === tabId) {
                tab.classList.remove("hidden");
            } else {
                tab.classList.add("hidden");
            }
        });
    });
});

// --- Settings Handling ---
const loadSettings = () => {
    db.ref("settings/configs").get().then((snapshot) => {
        if (snapshot.exists()) {
            const data = snapshot.val();
            siteTitleInput.value = data.siteTitle || "";
            siteDescriptionInput.value = data.siteDescription || "";
            cooldownInput.value = data.cooldownTimer || 30;
        }
    });
};

saveSettingsButton.addEventListener("click", async () => {
    saveSettingsButton.disabled = true;
    saveSettingsButton.textContent = "Updating...";

    try {
        await db.ref("settings/configs").update({
            siteTitle: siteTitleInput.value,
            siteDescription: siteDescriptionInput.value,
            cooldownTimer: parseInt(cooldownInput.value)
        });
        alert("Settings updated successfully!");
    } catch (error) {
        console.error("Error updating settings: ", error);
        alert("Failed to update settings.");
    } finally {
        saveSettingsButton.textContent = "Update Settings";
        saveSettingsButton.disabled = false;
    }
});

// --- Message Handling ---
const loadMessages = () => {
    db.ref("messages").on("value", (snapshot) => {
        const data = snapshot.val();
        if (data) {
            allMessages = Object.keys(data).map((key) => ({
                id: key,
                ...data[key]
            }));
        } else {
            allMessages = [];
        }
        applyFilters();
    });
};

const renderMessages = () => {
    messagesList.innerHTML = "";
    
    if (filteredMessages.length === 0) {
        noMessages.classList.remove("hidden");
    } else {
        noMessages.classList.add("hidden");
        filteredMessages.forEach((msg) => {
            const tr = document.createElement("tr");
            
            const date = msg.timestamp ? new Date(msg.timestamp).toLocaleString() : "Just now";
            
            tr.innerHTML = "<td><input type='checkbox' class='msgCheckbox' data-id='" + msg.id + "'></td>" +
                         "<td>" + date + "</td>" +
                         "<td class='msgContent'>" + msg.messageContent + "</td>" +
                         "<td>" + msg.pin + "</td>" +
                         "<td><button class='textButton deleteBtn' data-id='" + msg.id + "'>Delete</button></td>";
            
            const checkbox = tr.querySelector(".msgCheckbox");
            if (selectedMessages.has(msg.id)) checkbox.checked = true;
            
            checkbox.addEventListener("change", (e) => {
                if (e.target.checked) {
                    selectedMessages.add(msg.id);
                } else {
                    selectedMessages.delete(msg.id);
                }
                updateBulkActions();
            });

            tr.querySelector(".deleteBtn").addEventListener("click", () => {
                if (confirm("Delete this message?")) {
                    deleteMessage(msg.id);
                }
            });

            messagesList.appendChild(tr);
        });
    }
    updateBulkActions();
};

const deleteMessage = (id) => {
    db.ref("messages").child(id).remove();
};

const applyFilters = () => {
    const searchTerm = searchInput.value.toLowerCase();
    const sortBy = sortSelect.value;

    filteredMessages = allMessages.filter((msg) => {
        const content = (msg.messageContent || "").toLowerCase();
        const pin = (msg.pin || "").toLowerCase();
        return content.includes(searchTerm) || pin.includes(searchTerm);
    });

    if (sortBy === "newest") {
        filteredMessages.sort((a, b) => (b.timestamp || 0) - (a.timestamp || 0));
    } else if (sortBy === "oldest") {
        filteredMessages.sort((a, b) => (a.timestamp || 0) - (b.timestamp || 0));
    } else if (sortBy === "length") {
        filteredMessages.sort((a, b) => (b.messageContent?.length || 0) - (a.messageContent?.length || 0));
    } else if (sortBy === "pin") {
        filteredMessages.sort((a, b) => (a.pin || "").localeCompare(b.pin || ""));
    }

    renderMessages();
};

searchInput.addEventListener("input", applyFilters);
sortSelect.addEventListener("change", applyFilters);

// --- Bulk Actions ---
selectAllCheckbox.addEventListener("change", (e) => {
    if (e.target.checked) {
        filteredMessages.forEach((msg) => selectedMessages.add(msg.id));
    } else {
        selectedMessages.clear();
    }
    renderMessages();
});

const updateBulkActions = () => {
    const count = selectedMessages.size;
    selectedCount.textContent = count;
    if (count > 0) {
        deleteSelectedButton.classList.remove("hidden");
    } else {
        deleteSelectedButton.classList.add("hidden");
    }
};

deleteSelectedButton.addEventListener("click", async () => {
    if (confirm("Delete " + selectedMessages.size + " selected messages?")) {
        deleteSelectedButton.disabled = true;
        deleteSelectedButton.textContent = "Deleting...";
        
        const updates = {};
        selectedMessages.forEach((id) => {
            updates["/messages/" + id] = null;
        });

        try {
            await db.ref().update(updates);
            selectedMessages.clear();
            selectAllCheckbox.checked = false;
        } catch (error) {
            console.error("Bulk delete error:", error);
            alert("Error deleting messages.");
        } finally {
            deleteSelectedButton.disabled = false;
            deleteSelectedButton.textContent = "Delete Selected (" + selectedMessages.size + ")";
        }
    }
});

