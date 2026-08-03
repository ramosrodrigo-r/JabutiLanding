(function () {
    "use strict";

    const GOOGLE_FORM_ACTION = "https://docs.google.com/forms/d/e/1FAIpQLSemS7cdNogPweX_E4NOkpPFkOXk6ireCxKpgx7tgXpwIAw4vQ/formResponse";
    const ENTRY_NAME = "entry.707193936";
    const ENTRY_RELATION = "entry.832333619";
    const ENTRY_PHONE = "entry.277716684";
    const ENTRY_EMAIL = "entry.897792313";
    const FIXED_RELATION_CHOICES = ["Mãe", "Pai", "Avô/Avó"];
    // Crie no Google Form a pergunta de opt-in e cole aqui o entry.XXXX dela.
    // Vazio = o consentimento não é gravado na planilha (o e-book continua saindo normal).
    const ENTRY_OPTIN = "";

    // Micro-interaction for form inputs
    const inputs = document.querySelectorAll("input, select");
    inputs.forEach((input) => {
        input.addEventListener("focus", () => {
            input.parentElement.classList.add("scale-[1.02]");
            input.parentElement.style.transition = "transform 0.3s ease";
        });
        input.addEventListener("blur", () => {
            input.parentElement.classList.remove("scale-[1.02]");
        });
    });

    // Simple smooth scroll
    document.querySelectorAll('a[href^="#"]').forEach((anchor) => {
        anchor.addEventListener("click", function (e) {
            const targetId = this.getAttribute("href");
            const target = targetId && targetId.length > 1 ? document.querySelector(targetId) : null;
            if (!target) return;
            e.preventDefault();
            target.scrollIntoView({ behavior: "smooth" });
        });
    });

    // Política de privacidade: <dialog> nativo (Esc e clique no backdrop fecham).
    const privacyDialog = document.getElementById("privacidade");
    if (privacyDialog) {
        document.querySelectorAll("[data-privacy-open]").forEach((btn) => {
            btn.addEventListener("click", (e) => {
                e.preventDefault(); // o link vive dentro de um <label>: sem isso o clique marcaria o checkbox
                privacyDialog.showModal();
            });
        });
        privacyDialog.querySelector("[data-privacy-close]").addEventListener("click", () => privacyDialog.close());
        privacyDialog.addEventListener("click", (e) => {
            if (e.target === privacyDialog) privacyDialog.close();
        });
    }

    function showToast(success) {
        const toast = document.createElement("div");
        toast.className =
            "fixed bottom-10 right-10 bg-white border-4 p-6 rounded-3xl shadow-2xl z-[100] transform transition-all duration-500 translate-y-20 opacity-0 flex items-center gap-4 max-w-sm" +
            (success ? " border-grass-green" : " border-error");
        const icon = success ? "celebration" : "error";
        const iconColor = success ? "text-grass-green" : "text-error";
        const title = success ? "Sucesso!" : "Ops, algo deu errado";
        const message = success
            ? "O mistério agora é seu. Cheque seu e-mail! 🕵️‍♀️🐢"
            : "Não conseguimos registrar seus dados agora. Tente novamente em instantes.";
        const iconEl = document.createElement("span");
        iconEl.className = `material-symbols-outlined ${iconColor} text-4xl`;
        iconEl.textContent = icon;
        const textWrap = document.createElement("div");
        const titleEl = document.createElement("h4");
        titleEl.className = "font-bold text-ink-green";
        titleEl.textContent = title;
        const msgEl = document.createElement("p");
        msgEl.className = "text-sm text-ink-green/70";
        msgEl.textContent = message;
        textWrap.appendChild(titleEl);
        textWrap.appendChild(msgEl);
        toast.appendChild(iconEl);
        toast.appendChild(textWrap);
        document.body.appendChild(toast);

        requestAnimationFrame(() => {
            setTimeout(() => toast.classList.remove("translate-y-20", "opacity-0"), 100);
        });
        setTimeout(() => {
            toast.classList.add("translate-y-20", "opacity-0");
            setTimeout(() => toast.remove(), 500);
        }, 4000);
    }

    const form = document.querySelector("form");
    if (!form) return;

    // Trava do botão: usa a validação nativa (required), então cobre os dois checkboxes
    // e também os campos de texto. Sem JS o form continua barrado pelo próprio navegador.
    const submitBtn = form.querySelector('button[type="submit"]');
    const lockHint = document.getElementById("lock-hint");
    function syncLock() {
        const unlocked = form.checkValidity();
        submitBtn.disabled = !unlocked;
        submitBtn.classList.toggle("opacity-40", !unlocked);
        submitBtn.classList.toggle("cursor-not-allowed", !unlocked);
        if (lockHint) lockHint.hidden = unlocked;
    }
    form.addEventListener("input", syncLock);
    form.addEventListener("change", syncLock);
    syncLock();

    form.addEventListener("submit", (e) => {
        e.preventDefault();

        if (!form.checkValidity()) {
            form.reportValidity();
            return;
        }

        const btn = form.querySelector('button[type="submit"]');
        const originalContent = btn.innerHTML;
        const name = form.elements["name"].value.trim();
        const relation = form.elements["relation"].value;
        const phone = form.elements["phone"].value.trim();
        const email = form.elements["email"].value.trim();
        const optin = form.elements["optin"].checked;

        btn.disabled = true;
        btn.innerHTML = '<span class="material-symbols-outlined animate-spin">refresh</span> PROCESSANDO...';

        const payload = new URLSearchParams();
        payload.set(ENTRY_NAME, name);
        payload.set(ENTRY_PHONE, phone);
        payload.set(ENTRY_EMAIL, email);
        if (FIXED_RELATION_CHOICES.includes(relation)) {
            payload.set(ENTRY_RELATION, relation);
        } else {
            payload.set(ENTRY_RELATION, "__other_option__");
            payload.set(`${ENTRY_RELATION}.other_option_response`, relation);
        }
        if (ENTRY_OPTIN) payload.set(ENTRY_OPTIN, optin ? "Sim" : "Não");

        fetch(GOOGLE_FORM_ACTION, {
            method: "POST",
            mode: "no-cors",
            headers: { "Content-Type": "application/x-www-form-urlencoded" },
            body: payload.toString(),
        })
            .then(() => {
                btn.classList.replace("bg-tertiary", "bg-grass-green");
                btn.innerHTML = '<span class="material-symbols-outlined">check_circle</span> PRONTINHO! ENVIADO.';
                showToast(true);
                form.reset();
            })
            .catch(() => {
                showToast(false);
            })
            .finally(() => {
                setTimeout(() => {
                    syncLock(); // depois do reset os checkboxes voltam vazios, então a trava volta
                    btn.innerHTML = originalContent;
                    btn.classList.replace("bg-grass-green", "bg-tertiary");
                }, 2000);
            });
    });
})();
