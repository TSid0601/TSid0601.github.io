(function () {
  "use strict";

  const form = document.querySelector("#contact-form");
  initializeSkillsProgress();
  if (!form) return;

  const fields = Array.from(form.querySelectorAll("[data-validate]"));
  const submitButton = form.querySelector("#submit-contact-form");
  const results = document.querySelector("#form-results");
  const resultsList = document.querySelector("#form-results-list");
  const averageOutput = document.querySelector("#rating-average");
  const namePattern = /^\p{L}+$/u;
  const phonePattern = /^\+370 6\d{2} \d{5}$/;

  const errorMessages = {
    required: "Šis laukas yra privalomas.",
    name: "Vardą ir pavardę gali sudaryti tik raidės.",
    email: "Įveskite taisyklingą el. pašto adresą.",
    phone: "Įveskite numerį formatu +370 6xx xxxxx.",
    rating: "Įvertinimas turi būti sveikasis skaičius nuo 1 iki 10."
  };

  function formatPhone(field) {
    let digits = field.value.replace(/\D/g, "");

    if (digits.startsWith("370")) digits = digits.slice(3);
    if (digits.startsWith("8") || digits.startsWith("0")) digits = digits.slice(1);
    digits = digits.slice(0, 8);

    if (!digits) {
      field.value = "";
      return;
    }

    const prefix = digits.slice(0, 3);
    const remainder = digits.slice(3);
    field.value = `+370 ${prefix}${remainder ? ` ${remainder}` : ""}`;
  }

  function fieldIsValid(field) {
    const value = field.value.trim();
    const type = field.dataset.validate;

    if (!value) return false;
    if (type === "name") return namePattern.test(value);
    if (type === "email") return field.validity.valid;
    if (type === "phone") return phonePattern.test(value);
    if (type === "rating") {
      const rating = Number(value);
      return Number.isInteger(rating) && rating >= 1 && rating <= 10;
    }
    return true;
  }

  function updateFieldState(field) {
    const valid = fieldIsValid(field);
    const showError = field.dataset.touched === "true" && !valid;
    const errorElement = document.querySelector(`#${field.id}-error`);

    field.classList.toggle("is-invalid", showError);
    field.classList.toggle("is-valid", field.dataset.touched === "true" && valid);
    field.setAttribute("aria-invalid", String(showError));

    if (errorElement) {
      errorElement.textContent = showError
        ? errorMessages[field.dataset.validate]
        : "";
    }

    return valid;
  }

  function updateSubmitState() {
    const validity = fields.map(updateFieldState);
    submitButton.disabled = !validity.every(Boolean);
  }

  function addResult(label, value) {
    const term = document.createElement("dt");
    const description = document.createElement("dd");
    term.textContent = label;
    description.textContent = value;
    resultsList.append(term, description);
  }

  fields.forEach((field) => {
    field.addEventListener("input", () => {
      if (field.dataset.validate === "phone") formatPhone(field);
      field.dataset.touched = "true";
      updateSubmitState();
    });

    field.addEventListener("blur", () => {
      field.dataset.touched = "true";
      updateSubmitState();
    });
  });

  form.addEventListener("submit", (event) => {
    event.preventDefault();
    fields.forEach((field) => {
      field.dataset.touched = "true";
    });
    updateSubmitState();

    if (submitButton.disabled) {
      const firstInvalidField = fields.find((field) => !fieldIsValid(field));
      if (firstInvalidField) firstInvalidField.focus();
      return;
    }

    const formData = {
      firstName: form.elements.firstName.value.trim(),
      lastName: form.elements.lastName.value.trim(),
      email: form.elements.email.value.trim(),
      phone: form.elements.phone.value.trim(),
      address: form.elements.address.value.trim(),
      ratings: {
        design: Number(form.elements.ratingDesign.value),
        content: Number(form.elements.ratingContent.value),
        usability: Number(form.elements.ratingUsability.value)
      }
    };

    console.log("Kontaktų formos duomenys:", formData);

    resultsList.replaceChildren();
    addResult("Vardas", formData.firstName);
    addResult("Pavardė", formData.lastName);
    addResult("El. paštas", formData.email);
    addResult("Telefono numeris", formData.phone);
    addResult("Adresas", formData.address);
    addResult("Svetainės dizaino įvertinimas", String(formData.ratings.design));
    addResult("Turinio aiškumo įvertinimas", String(formData.ratings.content));
    addResult("Naudojimo patogumo įvertinimas", String(formData.ratings.usability));

    const average = (
      (formData.ratings.design + formData.ratings.content + formData.ratings.usability) / 3
    ).toFixed(2);
    averageOutput.textContent = `${formData.firstName} ${formData.lastName}: ${average}/10`;
    results.hidden = false;
  });

  form.addEventListener("reset", () => {
    window.setTimeout(() => {
      fields.forEach((field) => {
        delete field.dataset.touched;
        field.classList.remove("is-invalid", "is-valid");
        field.setAttribute("aria-invalid", "false");
        const errorElement = document.querySelector(`#${field.id}-error`);
        if (errorElement) errorElement.textContent = "";
      });

      resultsList.replaceChildren();
      averageOutput.textContent = "";
      results.hidden = true;
      updateSubmitState();
    }, 0);
  });

  updateSubmitState();

  function initializeSkillsProgress() {
    const section = document.querySelector("#paanga");
    if (!section) return;

    const storageKey = "portfolioSkillsProgress";
    const statusLabels = {
      planned: "Planuojama",
      learning: "Mokomasi",
      completed: "Atlikta"
    };
    const skills = [
      { id: "altium", name: "Altium Designer", status: "planned", xp: 40 },
      { id: "emi", name: "EMI tyrimai", status: "planned", xp: 40 },
      { id: "html-css", name: "HTML ir CSS", status: "learning", xp: 30 },
      { id: "microcontrollers", name: "Mikrovaldikliai C", status: "learning", xp: 30 },
      { id: "matlab", name: "MATLAB", status: "learning", xp: 40 },
      { id: "diagnostics", name: "Elektronikos diagnostika", status: "completed", xp: 40 },
      { id: "pcb", name: "PCB projektavimas", status: "completed", xp: 40 },
      { id: "embedded-testing", name: "Įterptinių sistemų testavimas", status: "completed", xp: 40 }
    ];
    const columns = {
      planned: section.querySelector("#planned-column"),
      learning: section.querySelector("#learning-column"),
      completed: section.querySelector("#completed-column")
    };
    const storageMessage = section.querySelector("#skills-storage-message");
    const kanban = section.querySelector(".skill-kanban");

    function setStorageMessage(message, isError) {
      storageMessage.textContent = message;
      storageMessage.classList.toggle("error", isError);
    }

    function loadSavedStatuses() {
      const saved = window.localStorage.getItem(storageKey);
      if (saved === null) return null;

      const parsed = JSON.parse(saved);
      if (!Array.isArray(parsed)) {
        throw new TypeError("Išsaugotas įgūdžių būsenų formatas netinkamas.");
      }

      const skillIds = new Set(skills.map((skill) => skill.id));
      const savedStatuses = new Map();
      parsed.forEach((entry) => {
        if (
          !entry
          || !skillIds.has(entry.id)
          || !Object.prototype.hasOwnProperty.call(statusLabels, entry.status)
        ) {
          throw new TypeError("Išsaugota nežinoma įgūdžio būsena.");
        }
        savedStatuses.set(entry.id, entry.status);
      });

      return savedStatuses;
    }

    function saveStatuses() {
      const savedStatuses = skills.map(({ id, status }) => ({ id, status }));
      try {
        window.localStorage.setItem(storageKey, JSON.stringify(savedStatuses));
        setStorageMessage("Įgūdžių būsenos išsaugotos šioje naršyklėje.", false);
      } catch (error) {
        console.error("Nepavyko išsaugoti įgūdžių būsenų naršyklės saugykloje.", error);
        setStorageMessage("Nepavyko išsaugoti būsenų naršyklėje.", true);
      }
    }

    function renderSkillCards() {
      Object.values(columns).forEach((column) => {
        column.querySelectorAll(".skill-card").forEach((card) => card.remove());
      });

      skills.forEach((skill) => {
        const card = document.createElement("article");
        card.className = "skill-card";

        const title = document.createElement("h4");
        title.textContent = skill.name;

        const statusLine = document.createElement("p");
        const statusBadge = document.createElement("span");
        statusBadge.className = `status ${skill.status}-status`;
        statusBadge.textContent = statusLabels[skill.status];
        statusLine.append(statusBadge);

        const xp = document.createElement("strong");
        xp.className = "xp";
        xp.textContent = `XP ${skill.xp}`;

        const selectId = `skill-status-${skill.id}`;
        const statusLabel = document.createElement("label");
        statusLabel.className = "skill-status-label";
        statusLabel.htmlFor = selectId;
        statusLabel.textContent = "Keisti būseną";

        const statusSelect = document.createElement("select");
        statusSelect.className = "skill-status-select";
        statusSelect.id = selectId;
        statusSelect.dataset.skillId = skill.id;
        statusSelect.setAttribute("aria-label", `Pasirinkite ${skill.name} būseną`);
        Object.entries(statusLabels).forEach(([value, label]) => {
          const option = document.createElement("option");
          option.value = value;
          option.textContent = label;
          option.selected = value === skill.status;
          statusSelect.append(option);
        });

        card.append(title, statusLine, xp, statusLabel, statusSelect);
        columns[skill.status].append(card);
      });
    }

    function updateProgressSummary() {
      const completedSkills = skills.filter((skill) => skill.status === "completed");
      const totalXp = completedSkills.reduce((sum, skill) => sum + skill.xp, 0);
      const levels = [
        { level: 1, minimumXp: 0, nextLevelXp: 50, rank: "Pradedantysis" },
        { level: 2, minimumXp: 50, nextLevelXp: 150, rank: "Praktikantas" },
        { level: 3, minimumXp: 150, nextLevelXp: 300, rank: "Specialistas" },
        { level: 4, minimumXp: 300, nextLevelXp: null, rank: "Profesionalas" }
      ];
      let currentLevel = levels[0];
      levels.forEach((level) => {
        if (totalXp >= level.minimumXp) currentLevel = level;
      });

      const progressPercent = currentLevel.nextLevelXp === null
        ? 100
        : Math.round(
          ((totalXp - currentLevel.minimumXp)
            / (currentLevel.nextLevelXp - currentLevel.minimumXp)) * 100
        );

      section.querySelector("#total-xp").textContent = `${totalXp} XP`;
      section.querySelector("#current-level").textContent = String(currentLevel.level);
      section.querySelector("#current-rank").textContent = currentLevel.rank;
      section.querySelector("#level-progress-percent").textContent = `${progressPercent}%`;
      section.querySelector("#level-progress").setAttribute("aria-valuenow", String(progressPercent));
      section.querySelector("#level-progress-fill").style.width = `${progressPercent}%`;
      section.querySelector("#skill-count").textContent = String(skills.length);
      section.querySelector("#completed-skill-count").textContent = String(completedSkills.length);

      const completedPercent = skills.length
        ? Math.round((completedSkills.length / skills.length) * 100)
        : 0;
      section.querySelector("#completed-skill-percent").textContent = `${completedPercent}%`;
    }

    try {
      const savedStatuses = loadSavedStatuses();
      if (savedStatuses) {
        skills.forEach((skill) => {
          if (savedStatuses.has(skill.id)) skill.status = savedStatuses.get(skill.id);
        });
      }
    } catch (error) {
      console.error("Nepavyko atkurti įgūdžių būsenų iš naršyklės saugyklos.", error);
      setStorageMessage("Išsaugotų būsenų atkurti nepavyko; naudojamos pradinės būsenos.", true);
    }

    kanban.addEventListener("change", (event) => {
      const select = event.target;
      if (!(select instanceof HTMLSelectElement)) return;

      const skill = skills.find((item) => item.id === select.dataset.skillId);
      if (!skill || !Object.prototype.hasOwnProperty.call(statusLabels, select.value)) return;

      skill.status = select.value;
      saveStatuses();
      renderSkillCards();
      updateProgressSummary();
      section.querySelector(`#skill-status-${skill.id}`).focus();
    });

    renderSkillCards();
    updateProgressSummary();
  }
})();
