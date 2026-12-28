
const STORAGE_KEY = "voting_demo_chain";
const VOTED_KEY = "voting_demo_already_voted";

const candidates = [
    "Candidate A",
    "Candidate B",
    "Candidate C"
];

let blockchain = [];
let votingInProgress = false;

// Generate SHA-256 hash
async function generateHash(data) {
    const encoded = new TextEncoder().encode(
        JSON.stringify(data)
    );

    const hashBuffer = await crypto.subtle.digest(
        "SHA-256",
        encoded
    );

    return Array.from(new Uint8Array(hashBuffer))
        .map(byte => byte.toString(16).padStart(2, "0"))
        .join("");
}

// Create genesis block
async function createGenesisBlock() {
    const block = {
        index: 0,
        timestamp: new Date().toISOString(),
        candidate: "Genesis Block",
        previousHash: "0"
    };

    block.hash = await generateHash(block);

    return block;
}

// Initialize blockchain
async function initializeBlockchain() {
    const savedChain = localStorage.getItem(STORAGE_KEY);

    if (savedChain) {
        try {
            blockchain = JSON.parse(savedChain);

            if (!Array.isArray(blockchain) ||
                blockchain.length === 0) {
                throw new Error("Invalid chain");
            }
        } catch {
            blockchain = [await createGenesisBlock()];
            saveBlockchain();
        }
    } else {
        blockchain = [await createGenesisBlock()];
        saveBlockchain();
    }

    updateDashboard();
}

// Save blockchain
function saveBlockchain() {
    localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify(blockchain)
    );
}

// Add a new voting block
async function addBlock(candidate) {

    const previousBlock = blockchain[blockchain.length - 1];

    const block = {
        index: blockchain.length,
        timestamp: new Date().toISOString(),
        candidate: candidate,
        previousHash: previousBlock.hash
    };

    block.hash = await generateHash(block);

    blockchain.push(block);

    saveBlockchain();
}

// Cast vote
async function castVote(candidate) {

    if (!candidates.includes(candidate)) {
        return;
    }

    if (votingInProgress) return;

    if (localStorage.getItem(VOTED_KEY) === "true") {
        document.getElementById("voteMessage").textContent =
            "⚠️ You have already voted in this browser demo.";

        return;
    }

    votingInProgress = true;

    try {
        await addBlock(candidate);

        // Browser-level demo restriction only
        localStorage.setItem(VOTED_KEY, "true");

        document.getElementById("voteMessage").textContent =
            "✅ Your demo vote has been recorded successfully!";

        updateDashboard();

    } catch (error) {
        document.getElementById("voteMessage").textContent =
            "❌ Could not record vote. Please try again.";
    } finally {
        votingInProgress = false;
    }
}

// Update voting results
function updateResults() {

    const votes = {};

    candidates.forEach(candidate => {
        votes[candidate] = 0;
    });

    blockchain.slice(1).forEach(block => {
        if (Object.hasOwn(votes, block.candidate)) {
            votes[block.candidate]++;
        }
    });

    const totalVotes = blockchain.length - 1;

    const results = document.getElementById("results");

    results.innerHTML = "";

    candidates.forEach(candidate => {

        const count = votes[candidate];

        const percentage = totalVotes > 0
            ? Math.round((count / totalVotes) * 100)
            : 0;

        const item = document.createElement("div");
        item.className = "result-item";

        const info = document.createElement("div");
        info.className = "result-info";

        const name = document.createElement("span");
        name.textContent = candidate;

        const value = document.createElement("span");
        value.textContent = `${count} votes (${percentage}%)`;

        info.append(name, value);

        const progress = document.createElement("div");
        progress.className = "progress";

        const bar = document.createElement("div");
        bar.className = "progress-bar";
        bar.style.width = percentage + "%";

        progress.appendChild(bar);
        item.append(info, progress);

        results.appendChild(item);
    });
}

// Display blockchain blocks
function displayBlockchain() {

    const blockList = document.getElementById("blockList");

    blockList.innerHTML = "";

    [...blockchain].reverse().forEach(block => {

        const div = document.createElement("div");
        div.className = "block";

        const heading = document.createElement("h3");
        heading.textContent = `Block #${block.index}`;

        const time = document.createElement("p");
        time.textContent =
            "Timestamp: " + new Date(block.timestamp).toLocaleString();

        const candidate = document.createElement("p");
        candidate.textContent =
            "Candidate: " + block.candidate;

        const previousHash = document.createElement("p");
        previousHash.textContent =
            "Previous Hash: " + block.previousHash;

        const hash = document.createElement("p");
        hash.className = "hash";
        hash.textContent = "Block Hash: " + block.hash;

        div.append(
            heading,
            time,
            candidate,
            previousHash,
            hash
        );

        blockList.appendChild(div);
    });
}

// Update dashboard statistics
function updateDashboard() {

    const totalVotes = blockchain.length - 1;

    document.getElementById("totalVotes").textContent =
        totalVotes;

    document.getElementById("totalBlocks").textContent =
        blockchain.length;

    updateResults();
    displayBlockchain();
}

// Verify blockchain integrity
async function verifyBlockchain() {

    const message =
        document.getElementById("verificationMessage");

    message.textContent = "Verifying blockchain...";

    try {
        for (let i = 0; i < blockchain.length; i++) {

            const block = blockchain[i];

            const originalHash = block.hash;

            const data = {
                index: block.index,
                timestamp: block.timestamp,
                candidate: block.candidate,
                previousHash: block.previousHash
            };

            const calculatedHash = await generateHash(data);

            if (originalHash !== calculatedHash) {
                throw new Error(`Block ${i} hash mismatch`);
            }

            if (i > 0) {
                if (block.previousHash !== blockchain[i - 1].hash) {
                    throw new Error(`Block ${i} previous hash mismatch`);
                }
            } else if (block.previousHash !== "0") {
                throw new Error("Invalid genesis block");
            }
        }

        message.textContent =
            "✅ Blockchain integrity verified successfully!";

        message.style.color = "#009b72";

    } catch (error) {

        message.textContent =
            "❌ Blockchain verification failed: " + error.message;

        message.style.color = "#d63031";
    }
}

// Initialize application
initializeBlockchain();
