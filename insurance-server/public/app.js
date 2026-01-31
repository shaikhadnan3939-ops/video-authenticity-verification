const form = document.getElementById("verifyForm");
const loading = document.getElementById("loading");
const result = document.getElementById("result");
const badge = document.getElementById("badge");
const verdictText = document.getElementById("verdict");
const percentageText = document.getElementById("percentage");

form.addEventListener("submit", async (e) => {
  e.preventDefault();

  loading.classList.remove("hidden");
  result.classList.add("hidden");

  const formData = new FormData();
  formData.append("session_id", document.getElementById("sessionId").value);
  formData.append("video", document.getElementById("videoFile").files[0]);

  const response = await fetch("/validate-video", {
    method: "POST",
    body: formData,
  });

  const data = await response.json();

  loading.classList.add("hidden");
  result.classList.remove("hidden");

  verdictText.innerText = data.verdict;
  percentageText.innerText = `Match Accuracy: ${data.match_percentage}%`;

  if (data.verdict === "ORIGINAL") {
    badge.innerText = "AUTHENTIC";
    badge.className = "badge original";
  } else {
    badge.innerText = "TAMPERED";
    badge.className = "badge fabricated";
  }
});
