/* Desenho da lista de grupos e exercícios na tela. */

const listElement =
    document.getElementById(
        "list"
    );

function createGoalProgress(completed, goal, label) {
    const percentage = Math.min(100, Math.floor(completed / goal * 100));
    const wrapper = document.createElement("div");
    wrapper.classList.add("goalProgress");

    const summary = document.createElement("div");
    summary.classList.add("goalSummary");
    summary.textContent = `${completed}/${goal} • ${percentage}%`;

    const bar = document.createElement("progress");
    bar.max = goal;
    bar.value = Math.min(completed, goal);
    bar.setAttribute("aria-label", label);
    bar.setAttribute("aria-valuetext", `${completed} de ${goal} séries — ${percentage}%`);
    bar.textContent = `${percentage}%`;

    wrapper.appendChild(summary);
    wrapper.appendChild(bar);
    return wrapper;
}

function createGroupMoveButtons(group, groupIndex) {

    const wrapper = document.createElement("div");
    wrapper.classList.add("groupMove");

    [
        [-1, "↑", "Subir"],
        [1, "↓", "Descer"]
    ].forEach(([direction, symbol, label]) => {

        const button = document.createElement("button");
        button.classList.add("moveBtn");
        button.textContent = symbol;
        button.setAttribute("aria-label", `${label} grupo ${group.name}`);
        button.disabled = !groups[groupIndex + direction];
        button.addEventListener("click", () => moveGroup(groupIndex, direction));
        wrapper.appendChild(button);
    });

    /* tocar nas setas não abre nem fecha o grupo */
    wrapper.addEventListener("click", event => event.stopPropagation());

    return wrapper;
}

/* cronômetros na tela, para atualizar só o texto a cada segundo:
   refazer a lista inteira engolia o toque em andamento */
const timerElements = new Map();

function updateTimerText(exercise) {

    const element = timerElements.get(exercise);

    if (element) {

        element.textContent = formatTime(exercise.remaining);
    }
}

/* Excluir: o primeiro toque no ✕ só pede confirmação,
   que expira sozinha em 4 segundos. */

const deleteButtons = new Map();

let pendingDelete = null;

function updateDeleteButton(exercise) {

    const button = deleteButtons.get(exercise);

    if (!button) return;

    const confirming = pendingDelete?.exercise === exercise;

    button.textContent = confirming ? "Excluir?" : "✕";
    button.classList.toggle("confirming", confirming);
    button.setAttribute(
        "aria-label",
        `${confirming ? "Confirmar exclusão de" : "Excluir"} ${exercise.name}`
    );
}

function cancelPendingDelete() {

    if (!pendingDelete) return;

    const { exercise, timeout } = pendingDelete;

    clearTimeout(timeout);

    pendingDelete = null;

    updateDeleteButton(exercise);
}

function handleDeleteClick(groupIndex, exerciseIndex) {

    const exercise = groups[groupIndex].exercises[exerciseIndex];

    if (exercise.running || exercise.paused) return;

    if (pendingDelete?.exercise !== exercise) {

        cancelPendingDelete();

        pendingDelete = {
            exercise,
            since: Date.now(),
            timeout: setTimeout(cancelPendingDelete, 4000)
        };

        updateDeleteButton(exercise);

        return;
    }

    /* toque duplo acidental não confirma */
    if (Date.now() - pendingDelete.since < 600) return;

    cancelPendingDelete();

    deleteExercise(groupIndex, exerciseIndex);
}

function updateDOM() {

    timerElements.clear();

    deleteButtons.clear();

    renderGroupChips();

    listElement.innerHTML =
        "";

    groups.forEach(
        (
            group,
            groupIndex
        ) => {

            const groupBox =
                document.createElement(
                    "div"
                );

            groupBox.classList.add(
                "groupBox"
            );

            /* =========================
               TÍTULO
            ========================= */

            const groupTitle =
                document.createElement(
                    "div"
                );

            groupTitle.classList.add(
                "groupTitle"
            );

            const totalGoal = group.exercises.reduce(
                (total, exercise) => total + getDailyGoal(exercise), 0
            );
            // Séries extras não compensam a meta de outro exercício.
            const completedGoal = group.exercises.reduce(
                (total, exercise) => total + Math.min(
                    exercise.repeats || 0, getDailyGoal(exercise)
                ), 0
            );
            const groupHeader = document.createElement("div");
            groupHeader.classList.add("groupHeader");
            groupHeader.textContent =
                `${group.collapsed ? "▶" : "▼"} ${group.name}`;
            groupTitle.appendChild(groupHeader);
            groupTitle.appendChild(createGoalProgress(
                completedGoal, totalGoal, "Meta diária do grupo"
            ));

            if (groups.length > 1) {

                groupTitle.appendChild(
                    createGroupMoveButtons(group, groupIndex)
                );
            }

            groupTitle
                .addEventListener(
                    "click",
                    () => toggleGroup(
                        groupIndex
                    )
                );

            groupBox.appendChild(
                groupTitle
            );

            /* =========================
               COLAPSADO
            ========================= */

            if (
                group.collapsed
            ) {

                listElement
                    .appendChild(
                        groupBox
                    );

                return;
            }

            /* =========================
               EXERCÍCIOS
            ========================= */

            group.exercises.forEach(
                (
                    exercise,
                    exerciseIndex
                ) => {

                    const box =
                        document.createElement(
                            "div"
                        );

                    box.classList.add(
                        "box"
                    );

                    if (
                        exercise.running
                    ) {

                        box.classList.add(
                            "running"
                        );
                    }

                    if (
                        exercise.paused
                    ) {

                        box.classList.add(
                            "paused"
                        );
                    }

                    if (
                        exercise.done
                    ) {

                        box.classList.add(
                            "done"
                        );
                    }

                    /* INFO */

                    const info =
                        document.createElement(
                            "div"
                        );

                    info.classList.add(
                        "info"
                    );

                    /* TÍTULO */

                    const title =
                        document.createElement(
                            "div"
                        );

                    title.classList.add(
                        "title"
                    );

                    title.textContent =
                        exercise.name;

                    /* TIMER */

                    const timer =
                        document.createElement(
                            "div"
                        );

                    timer.classList.add(
                        "timer"
                    );

                    if (
                        exercise.type ===
                        "repetitions"
                    ) {

                        timer.classList.add(
                            "repetitions"
                        );

                        timer.textContent =
                            exercise.targetRepetitions +
                            (
                                exercise.targetRepetitions === 1
                                    ? " repetição"
                                    : " repetições"
                            );

                    } else {

                        timer.textContent =
                            formatTime(
                                exercise.remaining
                            );

                        timerElements.set(exercise, timer);
                    }

                    info.appendChild(
                        title
                    );

                    info.appendChild(createGoalProgress(
                        exercise.repeats || 0,
                        getDailyGoal(exercise),
                        "Meta diária"
                    ));

                    info.appendChild(
                        timer
                    );

                    /* ACTIONS */

                    const actions =
                        document.createElement(
                            "div"
                        );

                    actions.classList.add(
                        "actions"
                    );

                    /* PLAY */

                    const playBtn =
                        document.createElement(
                            "button"
                        );

                    playBtn.classList.add(
                        "playBtn"
                    );

                    if (
                        exercise.type ===
                        "repetitions" &&
                        !exercise.done
                    ) {

                        playBtn.textContent =
                            "✓";

                    } else if (
                        exercise.done
                    ) {

                        playBtn.textContent =
                            "↻";

                    } else if (
                        exercise.paused
                    ) {

                        playBtn.textContent =
                            "▶";

                    } else if (
                        exercise.running
                    ) {

                        playBtn.textContent =
                            "⏸";

                    } else {

                        playBtn.textContent =
                            "▶";
                    }

                    playBtn
                        .addEventListener(
                            "click",
                            () => {

                                if (
                                    exercise.type ===
                                    "repetitions" &&
                                    !exercise.done
                                ) {

                                    completeRepetitionExercise(
                                        groupIndex,
                                        exerciseIndex
                                    );

                                } else if (
                                    exercise.done
                                ) {

                                    repeatExercise(
                                        groupIndex,
                                        exerciseIndex
                                    );

                                } else if (
                                    exercise.paused
                                ) {

                                    resumeTimer(
                                        groupIndex,
                                        exerciseIndex
                                    );

                                } else if (
                                    exercise.running
                                ) {

                                    pauseTimer(
                                        groupIndex,
                                        exerciseIndex
                                    );

                                } else {

                                    startTimer(
                                        groupIndex,
                                        exerciseIndex
                                    );
                                }
                            });

                    /* DELETE */

                    const deleteBtn =
                        document.createElement(
                            "button"
                        );

                    deleteBtn.classList.add(
                        "deleteBtn"
                    );

                    deleteButtons.set(exercise, deleteBtn);

                    updateDeleteButton(exercise);

                    if (

                        exercise.running ||

                        exercise.paused

                    ) {

                        deleteBtn.disabled =
                            true;
                    }

                    deleteBtn
                        .addEventListener(
                            "click",
                            () => handleDeleteClick(
                                groupIndex,
                                exerciseIndex
                            )
                        );

                    actions.appendChild(
                        playBtn
                    );

                    const editBtn =
                        document.createElement(
                            "button"
                        );

                    editBtn.classList.add(
                        "editBtn"
                    );

                    editBtn.textContent = "✎";

                    editBtn.setAttribute(
                        "aria-label",
                        "Editar exercício"
                    );

                    editBtn.disabled =
                        exercise.running ||
                        exercise.paused;

                    editBtn.addEventListener(
                        "click",
                        () => startEditingExercise(
                            groupIndex,
                            exerciseIndex
                        )
                    );

                    actions.appendChild(
                        editBtn
                    );

                    actions.appendChild(
                        deleteBtn
                    );

                    box.appendChild(
                        info
                    );

                    box.appendChild(
                        actions
                    );

                    groupBox.appendChild(
                        box
                    );
                });

            listElement.appendChild(
                groupBox
            );
        });
}
