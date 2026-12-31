/* Cronômetro dos exercícios por tempo e aviso de término. */

function formatTime(
    seconds
) {

    const min =
        Math.floor(
            seconds / 60
        );

    const sec =
        seconds % 60;

    return `
        ${String(min)
            .padStart(2, '0')}
        :
        ${String(sec)
            .padStart(2, '0')}
    `.replace(/\s/g, '');
}

function playFinishSound() {

    const audioContext =
        new (
            window.AudioContext ||
            window.webkitAudioContext
        )();

    const oscillator =
        audioContext
            .createOscillator();

    const gainNode =
        audioContext
            .createGain();

    oscillator.type =
        "sine";

    oscillator.frequency
        .setValueAtTime(
            880,
            audioContext.currentTime
        );

    oscillator.connect(
        gainNode
    );

    gainNode.connect(
        audioContext.destination
    );

    gainNode.gain
        .setValueAtTime(
            0.15,
            audioContext.currentTime
        );

    oscillator.start();

    oscillator.stop(
        audioContext.currentTime
        + 0.25
    );
}

function finishTimer(exercise) {

    clearInterval(exercise.interval);

    exercise.interval = null;
    exercise.endsAt = null;
    exercise.running = false;
    exercise.done = true;
    exercise.remaining = 0;
    exercise.repeats++;
}

/* O tempo restante vem do horário de término, e não da contagem
   de ticks: o navegador atrasa os ticks com a tela bloqueada. */

function tickTimer(exercise) {

    if (!exercise.running) return;

    exercise.remaining = Math.max(
        0,
        Math.ceil((exercise.endsAt - Date.now()) / 1000)
    );

    if (exercise.remaining > 0) {

        saveExercises();

        updateTimerText(exercise);

        return;
    }

    finishTimer(exercise);

    saveExercises();

    updateDOM();

    playFinishSound();

    if (navigator.vibrate) {

        navigator.vibrate([200, 100, 200]);
    }
}

function runTimer(exercise) {

    exercise.running = true;
    exercise.paused = false;
    exercise.endsAt = Date.now() + exercise.remaining * 1000;

    exercise.interval =
        setInterval(() => tickTimer(exercise), 1000);

    saveExercises();

    updateDOM();
}

function tickRunningTimers() {

    groups.forEach(group =>
        group.exercises.forEach(tickTimer)
    );
}

/* Ao abrir a página, retoma o que estava em execução. */

function restoreTimers() {

    groups.forEach(group => {

        group.exercises.forEach(exercise => {

            /* identificador da página anterior, já sem efeito */
            exercise.interval = null;

            if (!exercise.running) return;

            if (!exercise.endsAt) {

                /* salvo por uma versão anterior, sem horário de término */
                exercise.running = false;
                exercise.paused = true;

            } else if (exercise.endsAt <= Date.now()) {

                finishTimer(exercise);

            } else {

                exercise.remaining =
                    Math.ceil((exercise.endsAt - Date.now()) / 1000);

                exercise.interval =
                    setInterval(() => tickTimer(exercise), 1000);
            }
        });
    });

    saveExercises();
}

function startTimer(
    groupIndex,
    exerciseIndex
) {

    const exercise =
        groups[groupIndex]
            .exercises[
        exerciseIndex
        ];

    if (

        exercise.running ||

        exercise.done

    ) return;

    runTimer(exercise);
}

function pauseTimer(
    groupIndex,
    exerciseIndex
) {

    const exercise =
        groups[groupIndex]
            .exercises[
        exerciseIndex
        ];

    /* atualiza o restante e conclui, se o tempo já acabou */
    tickTimer(exercise);

    if (
        !exercise.running
    ) return;

    clearInterval(
        exercise.interval
    );

    exercise.endsAt = null;

    exercise.running =
        false;

    exercise.paused =
        true;

    saveExercises();

    updateDOM();
}

function resumeTimer(
    groupIndex,
    exerciseIndex
) {

    const exercise =
        groups[groupIndex]
            .exercises[
        exerciseIndex
        ];

    if (
        !exercise.paused
    ) return;

    runTimer(exercise);
}
