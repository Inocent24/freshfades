const retry = document.getElementById("retry");
if (retry) retry.addEventListener("click", () => location.reload());

// Recover on its own as soon as the connection returns.
window.addEventListener("online", () => location.reload());
