/* Formulário de cadastro e edição. */

const FORM_VISIBLE_KEY =
    "exercise_form_visible";

let formVisible =

    localStorage.getItem(
        FORM_VISIBLE_KEY
    ) !== "false";

const groupName =
    document.getElementById(
        "groupName"
    );

const exerciseName =
    document.getElementById(
        "exerciseName"
    );

const exerciseType =
    document.getElementById(
        "exerciseType"
    );

const exerciseValue =
    document.getElementById(
        "exerciseValue"
    );

const exerciseDailyGoal =
    document.getElementById("exerciseDailyGoal");

const addBtn =
    document.getElementById(
        "addBtn"
    );

const cancelEditBtn =
    document.getElementById(
        "cancelEditBtn"
    );

const toggleFormBtn =
    document.getElementById(
        "toggleFormBtn"
    );

const formArea =
    document.getElementById(
        "formArea"
    );

const formTitle =
    document.getElementById("formTitle");

const formError =
    document.getElementById("formError");

const groupChips =
    document.getElementById("groupChips");

const typeTimeBtn =
    document.getElementById("typeTimeBtn");

const typeRepsBtn =
    document.getElementById("typeRepsBtn");

const exerciseValueLabel =
    document.getElementById("exerciseValueLabel");

let groupChipsKey = null;

function updateFormVisibility() {

    if (formVisible) {

        formArea.style.display =
            "flex";

        toggleFormBtn.textContent =
            "Fechar cadastro";

    } else {

        formArea.style.display =
            "none";

        toggleFormBtn.textContent =
            "+ Novo exercício";
    }

    localStorage.setItem(
        FORM_VISIBLE_KEY,
        formVisible
    );
}

function showFormError(message) {

    formError.textContent = message;
}

function updateTypeSwitch() {

    const isTime = exerciseType.value === "time";

    exerciseValueLabel.textContent =
        isTime ? "Segundos" : "Repetições";

    typeTimeBtn.setAttribute("aria-pressed", String(isTime));
    typeRepsBtn.setAttribute("aria-pressed", String(!isTime));
}

function setExerciseType(type) {

    exerciseType.value = type;

    updateTypeSwitch();
}

function stepInput(input, amount) {

    const current = parseInt(input.value, 10) || 0;

    input.value = String(Math.max(1, current + amount));

    showFormError("");
}

/* Só redesenha quando algo mudou: o cronômetro chama
   updateDOM a cada segundo e isso não pode engolir toques. */

function renderGroupChips() {

    const selected = groupName.value.trim();

    const key = JSON.stringify([selected, groups.map(group => group.name)]);

    if (key === groupChipsKey) return;

    groupChipsKey = key;

    groupChips.innerHTML = "";

    groups.forEach(group => {

        const chip = document.createElement("button");
        chip.type = "button";
        chip.textContent = group.name;
        chip.setAttribute("aria-pressed", String(group.name === selected));
        chip.addEventListener("click", () => {
            groupName.value = group.name;
            showFormError("");
            renderGroupChips();
        });
        groupChips.appendChild(chip);
    });
}

function resetExerciseForm() {

    editingExercise = null;

    groupName.value = "";

    exerciseName.value = "";

    exerciseType.value = "time";

    exerciseValue.value = "";

    exerciseDailyGoal.value = "1";

    formTitle.textContent = "Novo exercício";

    addBtn.textContent = "Adicionar exercício";

    showFormError("");

    updateTypeSwitch();

    renderGroupChips();

    cancelEditBtn.hidden = true;
}

function startEditingExercise(
    groupIndex,
    exerciseIndex
) {

    const exercise =
        groups[groupIndex]
            .exercises[exerciseIndex];

    if (exercise.running || exercise.paused) return;

    editingExercise = {
        groupIndex,
        exerciseIndex
    };

    groupName.value =
        groups[groupIndex].name;

    exerciseName.value =
        exercise.name;

    exerciseDailyGoal.value =
        getDailyGoal(exercise);

    exerciseType.value =
        exercise.type;

    exerciseValue.value =
        exercise.type === "repetitions"
            ? exercise.targetRepetitions
            : exercise.seconds;

    exerciseType.dispatchEvent(
        new Event("change")
    );

    formTitle.textContent = "Editar exercício";

    addBtn.textContent = "Salvar";

    showFormError("");

    renderGroupChips();

    cancelEditBtn.hidden = false;

    if (!formVisible) {

        formVisible = true;

        updateFormVisibility();
    }

    formArea.scrollIntoView({
        behavior: "smooth",
        block: "start"
    });

    exerciseName.focus();
}
