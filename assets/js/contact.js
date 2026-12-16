const contactForm = document.getElementById("contact-form");
const contactStatus = document.getElementById("contact-status");
const contactSubmit = contactForm.querySelector('[type="submit"]');

contactForm.addEventListener("submit", async event => {
    event.preventDefault();
    const configuration = window.PORTFOLIO_CONFIG || {};
    if (!configuration.supabaseUrl || !configuration.supabaseAnonKey || configuration.contactFunctionEnabled !== true) {
        const values = new FormData(contactForm);
        const subject = `Message du portfolio — ${values.get("name")}`;
        const body = [
            `Nom : ${values.get("name")}`,
            `Email : ${values.get("email")}`,
            "",
            values.get("message")
        ].join("\n");
        contactStatus.textContent = "Ton application de messagerie va s’ouvrir avec le message prérempli. Il ne te restera qu’à l’envoyer.";
        window.location.href = `mailto:ivantonfack53@gmail.com?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
        return;
    }

    const formData = new FormData(contactForm);
    const endpoint = `${configuration.supabaseUrl.replace(/\/$/, "")}/functions/v1/send-contact`;
    contactSubmit.disabled = true;
    contactStatus.classList.remove("is-error");
    contactStatus.textContent = "Envoi du message…";

    try {
        const response = await fetch(endpoint, {
            method: "POST",
            headers: {
                "apikey": configuration.supabaseAnonKey,
                "authorization": `Bearer ${configuration.supabaseAnonKey}`,
                "content-type": "application/json"
            },
            body: JSON.stringify({
                name: formData.get("name"),
                email: formData.get("email"),
                message: formData.get("message"),
                website: formData.get("website")
            })
        });
        const result = await response.json();
        if (!response.ok) throw new Error(result.error || `Erreur d’envoi (${response.status}).`);

        contactForm.reset();
        contactStatus.textContent = "Message transmis avec succès. Merci, je te répondrai dès que possible.";
    } catch (error) {
        console.error("Erreur lors de l’envoi du formulaire :", error);
        contactStatus.textContent = error.message || "Le message n’a pas pu être envoyé. Réessaie plus tard.";
        contactStatus.classList.add("is-error");
    } finally {
        contactSubmit.disabled = false;
    }
});
