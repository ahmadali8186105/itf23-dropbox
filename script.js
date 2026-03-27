// Firebase Configuration
const firebaseConfig = {
    apiKey: "AIzaSyDsCsjx2XxeiUnv2cunx-SGdD5onaiICrk",
    authDomain: "itf23-dropbox.firebaseapp.com",
    projectId: "itf23-dropbox",
    storageBucket: "itf23-dropbox.firebasestorage.app",
    messagingSenderId: "528067392578",
    appId: "1:528067392578:web:7101fd7bf1f858daf829db"
};

// Initialize Firebase
firebase.initializeApp(firebaseConfig);
const db = firebase.database();

// DOM Elements
const submissionForm = document.getElementById("submissionForm");
const messageInput = document.getElementById("messageInput");
const pinInput = document.getElementById("pinInput");
const submitButton = document.getElementById("submitButton");
const successMessage = document.getElementById("successMessage");
const sendAnotherButton = document.getElementById("sendAnotherButton");
const cooldownBanner = document.getElementById("cooldownBanner");
const cooldownTimerDisplay = document.getElementById("cooldownTimer");
const headerTitle = document.getElementById("headerTitle");
const headerDescription = document.getElementById("headerDescription");
const pageTitle = document.getElementById("pageTitle");

// Global Settings State
let globalCooldownSeconds = 30;

// Fetch Settings from Realtime Database
const fetchSettings = () => {
    db.ref("settings/configs").on("value", (snapshot) => {
        const data = snapshot.val();
        if (data) {
            if (data.cooldownTimer !== undefined) {
                globalCooldownSeconds = data.cooldownTimer;
            }
            if (data.siteTitle) {
                headerTitle.textContent = data.siteTitle;
                pageTitle.textContent = data.siteTitle;
            }
            if (data.siteDescription) {
                headerDescription.textContent = data.siteDescription;
            }
        }
    });
};

// Cooldown Logic
const checkCooldown = () => {
    const lastSubmission = localStorage.getItem("lastSubmissionTime");
    if (!lastSubmission) return false;

    const now = Date.now();
    const timePassed = (now - parseInt(lastSubmission)) / 1000;
    
    if (timePassed < globalCooldownSeconds) {
        startCooldownTimer(globalCooldownSeconds - timePassed);
        return true;
    }
    return false;
};

const startCooldownTimer = (secondsRemaining) => {
    submitButton.disabled = true;
    cooldownBanner.classList.remove("hidden");
    
    let timeLeft = Math.ceil(secondsRemaining);
    cooldownTimerDisplay.textContent = timeLeft;

    const interval = setInterval(() => {
        timeLeft = timeLeft - 1;
        cooldownTimerDisplay.textContent = timeLeft;

        if (timeLeft <= 0) {
            clearInterval(interval);
            submitButton.disabled = false;
            cooldownBanner.classList.add("hidden");
        }
    }, 1000);
};

// Handle Form Submission
submissionForm.addEventListener("submit", async (e) => {
    e.preventDefault();

    // Get Turnstile Response
    const turnstileResponse = turnstile.getResponse();
    if (!turnstileResponse) {
        alert("Please complete the CAPTCHA to prove you are human.");
        return;
    }

    const message = messageInput.value.trim();
    const pin = pinInput.value.trim() || "No PIN";

    if (!message) return;

    submitButton.disabled = true;
    submitButton.textContent = "Sending...";

    try {
        await db.ref("messages").push({
            messageContent: message,
            pin: pin,
            timestamp: firebase.database.ServerValue.TIMESTAMP
        });

        // Save last submission time
        localStorage.setItem("lastSubmissionTime", Date.now().toString());

        // UI Reset
        submissionForm.classList.add("hidden");
        successMessage.classList.remove("hidden");
        submissionForm.reset();
        
        // Reset Turnstile
        turnstile.reset();

    } catch (error) {
        console.error("Error adding message: ", error);
        alert("Something went wrong. Please try again.");
    } finally {
        submitButton.textContent = "Send Anonymously";
        submitButton.disabled = false;
    }
});

sendAnotherButton.addEventListener("click", () => {
    successMessage.classList.add("hidden");
    submissionForm.classList.remove("hidden");
    checkCooldown();
});

// Initialization
fetchSettings();
checkCooldown();

