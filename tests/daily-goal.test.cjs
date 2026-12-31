const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const test = require("node:test");

class Element {
    constructor() {
        this.children = [];
        this.style = {};
        this.attributes = {};
        this.listeners = {};
        this.value = "";
        this.classList = { add() {}, toggle() {} };
    }
    set innerHTML(value) { this.children = []; }
    appendChild(child) { this.children.push(child); }
    setAttribute(key, value) { this.attributes[key] = value; }
    addEventListener(name, callback) { this.listeners[name] = callback; }
    dispatchEvent(event) { this.listeners[event.type]?.(event); }
    focus() {}
    scrollIntoView() {}
    reportValidity() {
        const value = Number(this.value);
        return Number.isInteger(value) && value > 0;
    }
}

function setup(data = [], date = new Date().toLocaleDateString("pt-BR"), now = 1000) {
    const elements = {};
    const storage = new Map([
        ["exercise_control", JSON.stringify(data)],
        ["exercise_control_date", date]
    ]);
    let tick;
    let expire;
    const clock = { now };
    const context = vm.createContext({
        document: {
            getElementById: id => elements[id] ??= new Element(),
            createElement: () => new Element(),
            addEventListener() {}
        },
        localStorage: {
            getItem: key => storage.get(key) ?? null,
            setItem: (key, value) => storage.set(key, String(value))
        },
        Event: class { constructor(type) { this.type = type; } },
        setInterval: (callback, delay) => { if (delay === 1000) tick = callback; return 1; },
        clearInterval() {},
        setTimeout: callback => { expire = callback; return 2; },
        clearTimeout() {},
        Date: Object.assign(function () { return new Date(); }, { now: () => clock.now }),
        navigator: {}
    });
    const run = code => vm.runInContext(code, context);
    // Carrega os mesmos scripts do index.html, na mesma ordem.
    const root = path.join(__dirname, "..");
    const html = fs.readFileSync(path.join(root, "index.html"), "utf8");
    for (const [, src] of html.matchAll(/<script src="([^"]+)"/g)) {
        run(fs.readFileSync(path.join(root, src), "utf8"));
    }
    return { run, elements, storage, tick: () => tick(), expire: () => expire(), clock };
}

test("cadastro, conclusão, edição e persistência da meta", () => {
    const { run, storage } = setup();
    run('addExercise("Treino", "Agachamento", "repetitions", 15, 4)');
    run("completeRepetitionExercise(0, 0)");
    assert.equal(run('createGoalProgress(1, 4, "Meta").children[0].textContent'), "1/4 • 25%");
    assert.equal(run('createGoalProgress(1, 4, "Meta").children[1].attributes["aria-valuetext"]'), "1 de 4 séries — 25%");
    run("startEditingExercise(0, 0)");
    assert.equal(run("exerciseDailyGoal.value"), 4);
    run('updateExercise("Novo grupo", "Agachamento", "repetitions", 20, 2)');
    assert.equal(run("groups[0].exercises[0].repeats"), 1);
    assert.equal(run("groups[0].exercises[0].dailyGoal"), 2);
    const reloaded = setup(JSON.parse(storage.get("exercise_control")));
    assert.equal(reloaded.run("groups[0].exercises[0].dailyGoal"), 2);
    run("resetDay()");
    assert.equal(run("groups[0].exercises[0].repeats"), 0);
    assert.equal(run("groups[0].exercises[0].dailyGoal"), 2);
});

test("cronômetro e limite de 100%, sem compensação entre exercícios", () => {
    const { run, tick, clock } = setup();
    run('addExercise("Treino", "Prancha", "time", 1, 2)');
    run("playFinishSound = () => {}; startTimer(0, 0)");
    clock.now += 1000;
    tick();
    assert.equal(run("groups[0].exercises[0].repeats"), 1);
    run('addExercise("Treino", "Flexão", "repetitions", 10, 2)');
    run("groups[0].exercises[0].repeats = 5; updateDOM()");
    assert.equal(run("listElement.children[0].children[0].children[1].children[0].textContent"),
        "2/4 • 50%");
    assert.equal(run('createGoalProgress(5, 2, "Meta").children[0].textContent'), "5/2 • 100%");
    assert.equal(run('createGoalProgress(5, 2, "Meta").children[1].value'), 2);
});

test("migração dos dois formatos antigos e novo dia preservam a meta", () => {
    const exercise = { name: "Prancha", seconds: 30, remaining: 0, repeats: 3, done: true };
    for (const data of [[exercise], [{ name: "Treino", exercises: [exercise] }]]) {
        const { run } = setup(data);
        assert.equal(run("groups[0].exercises[0].dailyGoal"), 1);
        assert.equal(run("groups[0].exercises[0].repeats"), 3);
    }
    const { run } = setup([{ name: "Treino", exercises: [{ ...exercise, dailyGoal: 4 }] }], "ontem");
    assert.equal(run("groups[0].exercises[0].dailyGoal"), 4);
    assert.equal(run("groups[0].exercises[0].repeats"), 0);
});

test("formulário rejeita metas inválidas e salva meta válida", () => {
    const { run, elements } = setup();
    elements.groupName.value = "Treino";
    elements.exerciseName.value = "Prancha";
    elements.exerciseType.value = "time";
    elements.exerciseValue.value = "30";
    for (const value of ["", "0", "-1", "1.5", "Infinity"]) {
        elements.exerciseDailyGoal.value = value;
        elements.addBtn.listeners.click();
        assert.equal(run("groups.length"), 0);
    }
    elements.exerciseDailyGoal.value = "3";
    elements.addBtn.listeners.click();
    assert.equal(run("groups[0].exercises[0].dailyGoal"), 3);
    assert.equal(elements.exerciseDailyGoal.value, "1");
});

test("reset exige segundo toque, ignora toque duplo e expira", () => {
    const { run, elements, expire, clock } = setup();
    const tap = () => elements.resetBtn.listeners.click();
    const repeats = () => run("groups[0].exercises[0].repeats");
    run('addExercise("Treino", "Flexão", "repetitions", 10, 2); completeRepetitionExercise(0, 0)');
    tap();
    clock.now += 200;
    tap();
    assert.equal(repeats(), 1);
    expire();
    clock.now += 5000;
    tap();
    assert.equal(repeats(), 1);
    clock.now += 1000;
    tap();
    assert.equal(repeats(), 0);
    assert.equal(elements.resetBtn.textContent, "Resetar treino do dia");
});

test("reordena grupos, salva a ordem e preserva a edição aberta", () => {
    const { run, storage } = setup();
    run('["A", "B", "C"].forEach(g => addExercise(g, "Ex " + g, "repetitions", 10, 1))');
    const order = () => run('groups.map(g => g.name).join("")');
    run("startEditingExercise(2, 0); moveGroup(2, -1)");
    assert.equal(order(), "ACB");
    assert.equal(JSON.parse(storage.get("exercise_control"))[1].name, "C");
    run('updateExercise("C", "Editado", "repetitions", 12, 1)');
    assert.equal(run("groups[1].exercises[0].name"), "Editado");
    run("moveGroup(0, -1); moveGroup(2, 1)");
    assert.equal(order(), "ACB");
    run("listElement.children[0].children[0].children[2].children[1].listeners.click()");
    assert.equal(order(), "CAB");
});

test("cadastro: tipo, ajuste por botões, grupos existentes e erro visível", () => {
    const { run, elements } = setup();
    const tap = id => elements[id].listeners.click();
    elements.exerciseDailyGoal.value = "1";
    tap("addBtn");
    assert.equal(elements.formError.textContent, "Dê um nome ao exercício.");
    elements.exerciseName.value = "Agachamento";
    elements.groupName.value = "Pernas";
    tap("typeRepsBtn");
    assert.equal(elements.exerciseValueLabel.textContent, "Repetições");
    tap("valueUpBtn");
    tap("valueUpBtn");
    tap("goalUpBtn");
    tap("addBtn");
    const saved = run("groups[0].exercises[0]");
    assert.deepEqual([saved.type, saved.targetRepetitions, saved.dailyGoal], ["repetitions", 2, 2]);
    assert.equal(elements.groupName.value, "Pernas");
    assert.equal(elements.exerciseType.value, "time");
    tap("valueUpBtn");
    assert.equal(elements.exerciseValue.value, "5");
    elements.groupName.value = "";
    elements.groupChips.children[0].listeners.click();
    assert.equal(elements.groupName.value, "Pernas");
});

test("cronômetro segue o relógio e é retomado ao recarregar", () => {
    const today = new Date().toLocaleDateString("pt-BR");
    const { run, storage, tick, clock } = setup();
    run('addExercise("Core", "Prancha", "time", 45, 3); playFinishSound = () => {}; startTimer(0, 0)');
    clock.now += 20000;
    tick();
    assert.equal(run("groups[0].exercises[0].remaining"), 25);
    const saved = () => JSON.parse(storage.get("exercise_control"));
    const during = setup(saved(), today, clock.now + 5000);
    assert.equal(during.run("groups[0].exercises[0].remaining"), 20);
    assert.equal(during.run("groups[0].exercises[0].running"), true);
    during.run("pauseTimer(0, 0)");
    assert.equal(during.run("groups[0].exercises[0].paused"), true);
    during.clock.now += 60000;
    during.run("resumeTimer(0, 0)");
    assert.equal(during.run("groups[0].exercises[0].remaining"), 20);
    const after = setup(saved(), today, clock.now + 60000);
    assert.equal(after.run("groups[0].exercises[0].done"), true);
    assert.equal(after.run("groups[0].exercises[0].repeats"), 1);
    const old = saved();
    delete old[0].exercises[0].endsAt;
    assert.equal(setup(old, today).run("groups[0].exercises[0].paused"), true);
});

test("o tick troca só o texto do cronômetro, sem refazer a lista", () => {
    const { run, tick, clock } = setup();
    run('addExercise("Core", "Prancha", "time", 45, 3); startTimer(0, 0)');
    const before = run("listElement.children[0]");
    clock.now += 1000;
    tick();
    assert.equal(run("listElement.children[0]"), before);
    assert.equal(run("timerElements.get(groups[0].exercises[0]).textContent"), "00:44");
});

test("virada do dia com o app aberto zera as séries e mantém o que está em execução", () => {
    const { run, storage } = setup();
    run('addExercise("Core", "Prancha", "time", 45, 3); addExercise("Core", "Abdominal", "repetitions", 20, 3)');
    run("groups[0].exercises[0].repeats = 2; completeRepetitionExercise(0, 1); startTimer(0, 0); refreshDay()");
    assert.equal(run("groups[0].exercises[1].repeats"), 1);
    storage.set("exercise_control_date", "ontem");
    run("refreshDay()");
    assert.equal(run('groups[0].exercises.map(e => e.repeats).join()'), "0,0");
    assert.equal(run("groups[0].exercises[1].done"), false);
    assert.equal(run("groups[0].exercises[0].running"), true);
});

test("excluir exige segundo toque, ignora toque duplo e expira", () => {
    const { run, expire, clock } = setup();
    run('["A", "B"].forEach(n => addExercise("Core", n, "repetitions", 10, 1))');
    const tap = index => run(`deleteButtons.get(groups[0].exercises[${index}]).listeners.click()`);
    const names = () => run('groups.flatMap(g => g.exercises.map(e => e.name)).join("")');
    const label = index => run(`deleteButtons.get(groups[0].exercises[${index}]).textContent`);
    tap(0);
    assert.equal(label(0), "Excluir?");
    clock.now += 200;
    tap(0);
    assert.equal(names(), "AB");
    expire();
    assert.equal(label(0), "✕");
    tap(0);
    clock.now += 1000;
    tap(1);
    assert.equal(label(0), "✕");
    assert.equal(names(), "AB");
    clock.now += 1000;
    run("updateDOM()");
    assert.equal(label(1), "Excluir?");
    tap(1);
    assert.equal(names(), "A");
});
