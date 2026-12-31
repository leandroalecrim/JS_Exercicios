/* Estado e armazenamento: dados salvos no navegador e virada do dia. */

let groups = [];

const STORAGE_KEY =
    "exercise_control";

const DATE_KEY =
    "exercise_control_date";

function getDailyGoal(exercise) {
    return Number.isSafeInteger(exercise.dailyGoal) && exercise.dailyGoal > 0
        ? exercise.dailyGoal
        : 1;
}

function getToday() {

    return new Date()
        .toLocaleDateString(
            "pt-BR"
        );
}

function saveExercises() {

    localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify(groups)
    );
}

function loadExercises() {

    try {

        const data =
            localStorage.getItem(
                STORAGE_KEY
            );

        const parsed =
            data
                ? JSON.parse(data)
                : [];

        /* =========================
           NOVO FORMATO
        ========================= */

        if (

            parsed.length === 0 ||

            parsed[0].exercises

        ) {

            groups = parsed;

            /* compatibilidade */

            groups.forEach(group => {

                if (
                    group.collapsed ===
                    undefined
                ) {

                    group.collapsed =
                        false;
                }

                group.exercises.forEach(exercise => {

                    exercise.type =
                        exercise.type || "time";

                    exercise.repeats =
                        exercise.repeats ?? 0;

                    exercise.paused =
                        exercise.paused ?? false;
                });
            });

            return;
        }

        /* =========================
           MIGRAR FORMATO ANTIGO
        ========================= */

        groups = [

            {

                name: "Geral",

                collapsed: false,

                exercises:
                    parsed.map(
                        exercise => ({

                            ...exercise,

                            type:
                                exercise.type
                                ?? "time",

                            paused:
                                exercise.paused
                                ?? false,

                            repeats:
                                exercise.repeats
                                ?? 0
                        }))
            }
        ];

        saveExercises();

    } catch {

        groups = [];
    }
}

/* keepRunning: na virada do dia com o app aberto,
   o exercício em execução termina normalmente. */

function checkNewDay(keepRunning = false) {

    groups.forEach(group => {
        group.exercises.forEach(exercise => {
            exercise.dailyGoal = getDailyGoal(exercise);
        });
    });

    const savedDate =
        localStorage.getItem(
            DATE_KEY
        );

    const today =
        getToday();

    if (savedDate !== today) {

        groups.forEach(group => {

            group.exercises.forEach(
                exercise => {

                    if (keepRunning && exercise.running) {

                        exercise.repeats = 0;

                        return;
                    }

                    exercise.done =
                        false;

                    exercise.running =
                        false;

                    exercise.paused =
                        false;

                    exercise.remaining =
                        exercise.seconds;

                    exercise.repeats =
                        0;
                });
        });

        localStorage.setItem(
            DATE_KEY,
            today
        );

        saveExercises();
    }

    groups.forEach(group => {

        group.exercises.forEach(
            exercise => {

                if (
                    exercise.repeats ===
                    undefined
                ) {

                    exercise.repeats = 0;
                }

                if (
                    exercise.paused ===
                    undefined
                ) {

                    exercise.paused =
                        false;
                }
            });
    });

    saveExercises();
}

function refreshDay() {

    if (
        localStorage.getItem(DATE_KEY) === getToday()
    ) return;

    checkNewDay(true);

    updateDOM();
}
