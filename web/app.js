
// Contadores de solicitudes
let totalRequests = 0;
let successfulRequests = 0;
let failedRequests = 0;

// Elementos del HTML
const totalElement = document.getElementById("total");
const successElement = document.getElementById("success");
const failedElement = document.getElementById("failed");
const resultElement = document.getElementById("result");
const historyElement = document.getElementById("history");
const sendButton = document.getElementById("sendRequest");

// Actualizar estadísticas
function updateStatistics() {
    totalElement.textContent = totalRequests;
    successElement.textContent = successfulRequests;
    failedElement.textContent = failedRequests;
}

// Enviar solicitud HTTP
async function sendRequest() {

    totalRequests++;
    updateStatistics();

    sendButton.disabled = true;
    sendButton.textContent = "Enviando...";

    const date = new Date().toLocaleTimeString();

    try {

        const response = await fetch("/api/", {
            method: "GET",
            cache: "no-store"
        });

        const data = await response.text();

        if (!response.ok) {
            throw new Error(`Error HTTP ${response.status}`);
        }

        successfulRequests++;

        // Identificar el contenedor que respondió
        const hostnameMatch = data.match(/Hostname:\s*(.+)/i);

        const hostname = hostnameMatch
            ? hostnameMatch[1].trim()
            : "No identificado";

        resultElement.innerHTML = `
            <strong>Solicitud exitosa</strong><br>
            Estado HTTP: ${response.status}<br>
            Réplica: ${hostname}
        `;

        addHistory(
            `${date} - Éxito - ${hostname} - HTTP ${response.status}`
        );

    } catch (error) {

        failedRequests++;

        resultElement.innerHTML = `
            <strong>Solicitud fallida</strong><br>
            Error: ${error.message}
        `;

        addHistory(
            `${date} - Fallo - ${error.message}`
        );

    } finally {

        updateStatistics();

        sendButton.disabled = false;
        sendButton.textContent = "Enviar solicitud HTTP";
    }
}

// Agregar solicitudes al historial
function addHistory(message) {

    const item = document.createElement("li");

    item.textContent = message;

    historyElement.prepend(item);

    // Mantener solamente las últimas 20 solicitudes
    while (historyElement.children.length > 20) {
        historyElement.removeChild(historyElement.lastChild);
    }
}

// Evento del botón
sendButton.addEventListener("click", sendRequest);

updateStatistics();
