// main.js

const input = document.getElementById("command-input");
const button = document.getElementById("enter-command");
const output = document.getElementById("terminal-output");
const outputStatus = document.getElementById("output-status");

const statusText = document.getElementById("status-text");
const statusIndicator = document.getElementById("status-indicator");

// Terminal Output

function printOutput(content, type = "info") {
    const element = document.createElement("pre");

    element.className = `output-message ${type}`;
    element.textContent = content;

    output.appendChild(element);
    output.scrollTop = output.scrollHeight;
}

function setLoading(loading) {
    button.disabled = loading;
    button.textContent = loading ? "LOADING..." : "EXECUTE";

    outputStatus.textContent = loading ? "PROCESSING" : "READY";
}

// API Requests

async function apiRequest(endpoint) {
    const response = await fetch(endpoint);

    if (!response.ok) {
        let message = `HTTP error ${response.status}`;

        try {
            const errorData = await response.json();
            message = errorData.detail || message;
        } catch {
            // Keep the default error message
        }

        throw new Error(message);
    }

    return await response.json();
}

// Commands
async function executeCommand() {

    const rawCommand = input.value.trim();

    if (!rawCommand) {
        return;
    }

    printOutput(`> ${rawCommand}`, "command");

    const parts = rawCommand.split(/\s+/);
    const command = parts[0].toUpperCase();
    const argument = parts.slice(1).join(" ");

    input.value = "";

    try {

        setLoading(true);

        switch (command) {

            case "HELP":

                printOutput(
                    "AVAILABLE COMMANDS\n\n" +
                    "QUOTE <symbol>  - Get asset quote\n" +
                    "SEARCH <query>  - Search financial assets\n" +
                    "CHART <symbol>  - Get historical prices\n" +
                    "HELP            - Display commands",
                    "success"
                );

                break;

            case "QUOTE":

                if (!argument) {
                    throw new Error("Usage: QUOTE <symbol>");
                }

                const quote = await apiRequest(
                    `/quote?symbol=${encodeURIComponent(argument)}`
                );

                printOutput(
                    JSON.stringify(quote, null, 2),
                    "success"
                );

                break;

            case "SEARCH":

                if (!argument) {
                    throw new Error("Usage: SEARCH <query>");
                }

                const results = await apiRequest(
                    `/search?query=${encodeURIComponent(argument)}&limit=10`
                );

                printOutput(
                    JSON.stringify(results, null, 2),
                    "success"
                );

                break;

            case "CHART":

                if (!argument) {
                    throw new Error("Usage: CHART <symbol>");
                }

                const history = await apiRequest(
                    `/history?symbol=${encodeURIComponent(argument)}`
                );

                printOutput(
                    JSON.stringify(history, null, 2),
                    "success"
                );

                break;

            default:

                throw new Error(
                    `Unknown command: ${command}. Type HELP for assistance.`
                );
        }

    } catch (error) {

        printOutput(`ERROR: ${error.message}`, "error");

    } finally {

        setLoading(false);
        input.focus();

    }
}

// Event Listener

button.addEventListener("click", executeCommand);

input.addEventListener("keydown", (event) => {

    if (event.key === "Enter") {
        executeCommand();
    }

});

// Server connection check

async function checkServer() {

    try {

        await apiRequest("/health");

        statusText.textContent = "SYSTEM ONLINE";
        statusIndicator.classList.add("online");

    } catch {

        statusText.textContent = "SERVER OFFLINE";
        statusIndicator.classList.add("offline");

    }

}

checkServer();
