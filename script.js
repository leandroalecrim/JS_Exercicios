/* Entrada do app: liga os botões às ações e faz a primeira carga. */

const resetBtn =
    document.getElementById(
        "resetBtn"
    );

const RESET_TEXT =
    "Resetar treino do dia";

const RESET_CONFIRM_TEXT =
    "Toque de novo para resetar";

let resetArmedAt = 0;

let resetTimeout = null;

function disarmReset() {

    clearTimeout(resetTimeout);

    resetArmedAt = 0;

    resetBtn.textContent =
        RESET_TEXT;

    resetBtn.classList.toggle(
        "confirming",
        false
    );
}

/* O primeiro toque só pede confirmação,
   que expira sozinha em 4 segundos. */

function handleResetClick() {

    if (!resetArmedAt) {

        resetArmedAt = Date.now();

        resetBtn.textContent =
            RESET_CONFIRM_TEXT;

        resetBtn.classList.toggle(
            "confirming",
            true
        );

        resetTimeout =
            setTimeout(
                disarmReset,
                4000
            );

        return;
    }

    /* toque duplo acidental não confirma */

    if (
        Date.now() - resetArmedAt < 600
    ) return;

    disarmReset();

    resetDay();
}

toggleFormBtn
    .addEventListener(
        "click",
        () => {

            formVisible =
                !formVisible;

            updateFormVisibility();
        });

addBtn.addEventListener(
    "click",
    () => {

        const group =
            groupName.value.trim();

        const name =
            exerciseName.value.trim();

        const value =
            parseInt(
                exerciseValue.value,
                10
            );

        const dailyGoal = Number(exerciseDailyGoal.value);
        if (!exerciseDailyGoal.reportValidity()) return;
        if (!Number.isSafeInteger(dailyGoal) || dailyGoal <= 0) return;

        const missing =
            !name ? "Dê um nome ao exercício."
                : !group ? "Escolha ou digite um grupo."
                    : !value || value <= 0
                        ? "Informe " + (exerciseType.value === "time"
                            ? "os segundos." : "as repetições.")
                        : "";

        showFormError(missing);

        if (missing) return;

        if (editingExercise) {

            updateExercise(
                group,
                name,
                exerciseType.value,
                value,
                dailyGoal
            );

        } else {

            addExercise(
                group,
                name,
                exerciseType.value,
                value,
                dailyGoal
            );

            resetExerciseForm();

            /* facilita cadastrar vários no mesmo grupo */
            groupName.value = group;

            renderGroupChips();
        }
    });

[
    groupName,
    exerciseName,
    exerciseValue,
    exerciseDailyGoal
].forEach(input => {

    input.addEventListener(
        "keydown",
        event => {

            if (
                event.key ===
                "Enter"
            ) {

                addBtn.click();
            }
    });
});

exerciseType.addEventListener(
    "change",
    updateTypeSwitch
);

typeTimeBtn.addEventListener(
    "click",
    () => setExerciseType("time")
);

typeRepsBtn.addEventListener(
    "click",
    () => setExerciseType("repetitions")
);

groupName.addEventListener(
    "input",
    renderGroupChips
);

[
    ["valueDownBtn", exerciseValue, -1],
    ["valueUpBtn", exerciseValue, 1],
    ["goalDownBtn", exerciseDailyGoal, -1],
    ["goalUpBtn", exerciseDailyGoal, 1]
].forEach(([id, input, direction]) => {

    document.getElementById(id).addEventListener(
        "click",
        () => stepInput(
            input,
            direction * (
                input === exerciseValue &&
                exerciseType.value === "time"
                    ? 5
                    : 1
            )
        )
    );
});

cancelEditBtn.addEventListener(
    "click",
    resetExerciseForm
);

resetBtn.addEventListener(
    "click",
    handleResetClick
);

/* ao voltar para o app: acerta os cronômetros e confere o dia */

document.addEventListener(
    "visibilitychange",
    () => {

        if (document.hidden) return;

        tickRunningTimers();

        refreshDay();
    }
);

setInterval(refreshDay, 30000);

loadExercises();

checkNewDay();

restoreTimers();

updateFormVisibility();

updateTypeSwitch();

updateDOM();
