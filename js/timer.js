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

function runTimer(exercise) {

    exercise.running =
        true;

    exercise.paused =
        false;

    exercise.interval =
        setInterval(() => {

            exercise.remaining--;

            if (
                exercise.remaining <= 0
            ) {

                clearInterval(
                    exercise.interval
                );

                exercise.running =
                    false;

                exercise.done =
                    true;

                exercise.remaining =
                    0;

                exercise.repeats++;

                playFinishSound();

                if (
                    navigator.vibrate
                ) {

                    navigator.vibrate([
                        200,
                        100,
                        200
                    ]);
                }
            }

            saveExercises();

            updateDOM();

        }, 1000);

    updateDOM();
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

    if (
        !exercise.running
    ) return;

    clearInterval(
        exercise.interval
    );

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
