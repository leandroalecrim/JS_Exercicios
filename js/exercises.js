/* Regras de grupos e exercícios: criar, editar, mover, concluir, excluir e zerar. */

let editingExercise = null;

function getOrCreateGroup(name) {

    let group =
        groups.find(
            g => g.name === name
        );

    if (!group) {

        group = {

            name,

            collapsed: false,

            exercises: []
        };

        groups.push(group);
    }

    return group;
}

function toggleGroup(
    groupIndex
) {

    groups[groupIndex]
        .collapsed =

        !groups[groupIndex]
            .collapsed;

    saveExercises();

    updateDOM();
}

function moveGroup(
    groupIndex,
    direction
) {

    const targetIndex =
        groupIndex + direction;

    if (!groups[targetIndex]) return;

    [groups[groupIndex], groups[targetIndex]] =
        [groups[targetIndex], groups[groupIndex]];

    /* a edição aberta acompanha o grupo que mudou de lugar */

    if (editingExercise?.groupIndex === groupIndex) {

        editingExercise.groupIndex = targetIndex;

    } else if (editingExercise?.groupIndex === targetIndex) {

        editingExercise.groupIndex = groupIndex;
    }

    saveExercises();

    updateDOM();
}

function addExercise(
    groupNameValue,
    name,
    type,
    value,
    dailyGoal
) {

    const group =
        getOrCreateGroup(
            groupNameValue
        );

    group.exercises.push({

        dailyGoal,

        name,

        type,

        seconds:
            type === "time"
                ? value
                : 0,

        targetRepetitions:
            type === "repetitions"
                ? value
                : null,

        remaining:
            type === "time"
                ? value
                : 0,

        done: false,

        running: false,

        paused: false,

        interval: null,

        repeats: 0
    });

    saveExercises();

    updateDOM();
}

function completeRepetitionExercise(
    groupIndex,
    exerciseIndex
) {

    const exercise =
        groups[groupIndex]
            .exercises[exerciseIndex];

    if (exercise.done) return;

    exercise.done = true;

    exercise.repeats++;

    saveExercises();

    updateDOM();
}

function updateExercise(
    groupNameValue,
    name,
    type,
    value,
    dailyGoal
) {

    const { groupIndex, exerciseIndex } =
        editingExercise;

    const originalGroup = groups[groupIndex];

    const exercise =
        originalGroup.exercises[exerciseIndex];

    Object.assign(exercise, {
        dailyGoal,
        name,
        type,
        seconds: type === "time" ? value : 0,
        targetRepetitions:
            type === "repetitions" ? value : null,
        remaining: type === "time" ? value : 0,
        done: false,
        running: false,
        paused: false,
        interval: null
    });

    if (originalGroup.name !== groupNameValue) {

        originalGroup.exercises.splice(
            exerciseIndex,
            1
        );

        if (originalGroup.exercises.length === 0) {

            groups.splice(groupIndex, 1);
        }

        getOrCreateGroup(groupNameValue)
            .exercises.push(exercise);
    }

    saveExercises();

    resetExerciseForm();

    updateDOM();
}

function deleteExercise(
    groupIndex,
    exerciseIndex
) {

    if (editingExercise) {

        resetExerciseForm();
    }

    const exercise =
        groups[groupIndex]
            .exercises[
        exerciseIndex
        ];

    clearInterval(
        exercise.interval
    );

    groups[groupIndex]
        .exercises
        .splice(
            exerciseIndex,
            1
        );

    /* remover grupo vazio */

    if (

        groups[groupIndex]
            .exercises
            .length === 0

    ) {

        groups.splice(
            groupIndex,
            1
        );
    }

    saveExercises();

    updateDOM();
}

function repeatExercise(
    groupIndex,
    exerciseIndex
) {

    const exercise =
        groups[groupIndex]
            .exercises[
        exerciseIndex
        ];

    exercise.done = false;

    exercise.remaining =
        exercise.seconds;

    saveExercises();

    updateDOM();
}

function resetDay() {

    groups.forEach(group => {

        group.exercises.forEach(
            exercise => {

                clearInterval(
                    exercise.interval
                );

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

    saveExercises();

    updateDOM();
}
